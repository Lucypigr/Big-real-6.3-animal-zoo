import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/ride-stills";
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
  const baseline = await state();
  const panel = async () => {
    await tap("營運");
    await tap("遊園接駁");
  };
  await panel();
  await tap("點選兩站");
  await point(22);
  await point(187);
  await snap("plan");
  await tap("確認建線 $444");
  assert.equal((await state()).cash, baseline.cash - 444);
  await tap("發車");
  await snap("dispatch");
  await tap("跟拍接駁車");
  await snap("stop");
  await tap("繼續");
  await p.waitForFunction(() => {
    const l = lab.world().transport.line;
    if (!l.onboard.length || l.at < 10 || l.at > 45) return false;
    // Pause at the observed frame before Chromium's touch hit testing
    // can consume the remainder of the ride on a software renderer.
    document.querySelector("#pause").click();
    return true;
  });
  const riding = await state();
  assert.ok(riding.transport.line.onboard.length > 0);
  await snap("seat");
  const pos = () =>
    p.evaluate(() => lab.v.scene.getMeshByName("shuttle-car").position.z);
  const z = await pos();
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), riding);
  await panel();
  await tap("跟拍接駁車");
  await tap("繼續");
  await p.waitForFunction(() => {
    if (!lab.world().transport.completed) return false;
    document.querySelector("#pause").click();
    return true;
  });
  assert.ok((await state()).transport.income >= 4);
  assert.ok(Math.abs((await pos()) - z) > 1);
  await snap("arrive");
  await panel();
  await tap("停駛");
  await tap("保養 $38");
  await tap("車資 $8");
  await tap("停站 0.6 秒");
  assert.equal((await state()).transport.services, 1);
  assert.equal((await state()).transport.line.fare, 8);
  assert.equal((await state()).transport.line.dwell, 6);
  await tap("拆除路線");
  assert.ok(!(await state()).transport.line);
  await tap("建議最長路線");
  await tap("確認建線 $444");
  assert.equal((await state()).transport.line.track.length, 12);
  assert.deepEqual(errors, []);
  console.log(
    "PASS 觸控選站、建線、發車、載客跟拍、存讀、到站收費、停駛保養、調價、拆線及重建",
  );
} finally {
  await browser.close();
}
