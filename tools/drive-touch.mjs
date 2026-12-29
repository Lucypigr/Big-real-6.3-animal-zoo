import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/drive-stills";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(90000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  const ready = () => p.waitForFunction(() => window.lab?.frames.length > 2);
  await ready();
  const by = (name) => p.getByRole("button", { name, exact: true });
  const tap = (name) => by(name).tap();
  const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  const point = async (i) => {
    const [x, y] = await p.evaluate((i) => {
      const { v } = lab,
        a = v.position(i);
      const r = a.constructor.Project(
        a,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [r.x, r.y];
    }, i);
    await p.touchscreen.tap(x, y);
  };
  await tap("暫停");
  await tap("存檔");
  await tap("八景園");
  const pose = () =>
    p.evaluate(() => {
      const { cam } = lab.v;
      return [cam.radius, cam.alpha, cam.beta, ...cam.target.asArray()].map(
        (x) => Math.round(x * 1000),
      );
    });
  for (const cable of [true, false]) {
    const ride = cable ? "纜車" : "接駁";
    const panel = async () => {
      await tap("營運");
      await tap(cable ? "雲谷纜車" : "遊園接駁");
    };
    const line = (w) => (cable ? w.cable.line : w.transport.line);
    await panel();
    await tap(cable ? "自選塔位" : "點選兩站");
    await point(22);
    await point(187);
    await tap(cable ? "確認架設 $651" : "確認建線 $444");
    await tap(cable ? "啟動纜車" : "發車");
    if (!cable) await p.emulateMedia({ reducedMotion: "reduce" });
    const old = await pose();
    await tap(ride + "駕駛");
    if (!cable) {
      assert.equal(await by("定鏡").getAttribute("aria-pressed"), "true");
      await tap("車外");
    }
    await tap("手動接管");
    assert.ok(line(await state()).driver);
    await tap("繼續");
    // Touch hit testing can outlast the entire boarding window on SwiftShader.
    // Pause through the real clock button on the first observed ready frame.
    await p.waitForFunction((cable) => {
      const w = lab.world(),
        l = cable ? w.cable.line : w.transport.line;
      if (!l.queue[0].length || l.wait > 1) return false;
      document.querySelector("#pause").click();
      return true;
    }, cable);
    await tap("半速");
    await tap("本班放行");
    assert.equal(line(await state()).driver.permit, true);
    await tap("繼續");
    await p.waitForFunction((cable) => {
      const w = lab.world(),
        l = cable ? w.cable.line : w.transport.line;
      if (cable ? l.elapsed < 18 : l.at < 16) return false;
      document.querySelector("#pause").click();
      return true;
    }, cable);
    const trip = await state(),
      l = line(trip);
    assert.ok((cable ? l.riders.flat() : l.onboard).length);
    assert.equal(l.driver.slow, true);
    await snap(ride + "-outside");
    await tap("望 B");
    await snap(ride + "-window");
    assert.ok((await pose())[0] < 1000);
    if (cable) {
      await tap("換艙");
      await tap("望 A");
      await snap("red");
    }
    await tap("回調度");
    assert.deepEqual(await pose(), old);
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), trip);
    await panel();
    await tap(ride + "駕駛");
    if (!cable)
      assert.equal(await by("定鏡").getAttribute("aria-pressed"), "true");
    await tap("常速");
    await tap("交還自動");
    assert.equal(line(await state()).driver, undefined);
    await tap("繼續");
    await p.waitForFunction((cable) => {
      const w = lab.world();
      if (!(cable ? w.cable : w.transport).completed) return false;
      document.querySelector("#pause").click();
      return true;
    }, cable);
    await tap("安全停駛");
    const done = await state();
    assert.ok((cable ? done.cable : done.transport).income > 0);
    await tap("全園");
    assert.equal(await p.locator("#drive").count(), 0);
    if (cable) {
      await tap("存檔");
      await tap("八景園");
    }
    console.log(
      "PASS",
      ride,
      "手動接管、半速放行、實際乘客、車窗、鏡頭恢復、車中讀檔、交還自動、到站扣款、安全停駛",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
