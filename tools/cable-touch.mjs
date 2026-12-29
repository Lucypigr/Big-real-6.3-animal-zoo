import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/cable-stills";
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
    await tap("雲谷纜車");
  };
  await panel();
  await tap("自選塔位");
  await point(22);
  await point(187);
  await snap("plan");
  await tap("確認架設 $651");
  assert.equal((await state()).cash, baseline.cash - 651);
  await tap("啟動纜車");
  await snap("dispatch");
  await tap("跟拍青艙");
  await snap("stop");
  await tap("繼續");
  await p.waitForFunction(() => {
    const l = lab.world().cable.line;
    if (!l.riders[l.side].length || l.elapsed < 14 || l.elapsed > 35)
      return false;
    // Pause at the observed frame before Chromium's touch hit testing
    // can consume the remainder of the ride on a software renderer.
    document.querySelector("#pause").click();
    return true;
  });
  const riding = await state();
  assert.ok(riding.cable.line.riders.flat().length > 0);
  await snap("seat");
  const pos = () =>
    p.evaluate(() => lab.v.scene.getMeshByName("cable-jade").position.z);
  const z = await pos();
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), riding);
  await panel();
  await tap("跟拍青艙");
  await tap("繼續");
  await p.waitForFunction(() => {
    if (!lab.world().cable.completed) return false;
    document.querySelector("#pause").click();
    return true;
  });
  assert.ok((await state()).cable.income >= 6);
  assert.ok(Math.abs((await pos()) - z) > 1);
  await snap("arrive");
  await panel();
  await tap("停航");
  if ((await state()).cable.line.mode === "折返") {
    await tap("繼續");
    await p.waitForFunction(() => lab.world().cable.line.mode === "停駛");
    await tap("暫停");
  }
  await tap("檢修鋼索 $58");
  await tap("纜車票 $10");
  await tap("集客 1.6 秒");
  assert.equal((await state()).cable.services, 1);
  assert.equal((await state()).cable.line.fare, 10);
  assert.equal((await state()).cable.line.dwell, 16);
  await tap("拆除纜線");
  assert.ok(!(await state()).cable.line);
  await tap("最遠雙站");
  assert.ok(await by("確認架設 $651").isVisible());
  assert.deepEqual(errors, []);
  console.log(
    "PASS 雲谷纜車觸控建線、營運、跟拍、載客存讀、到站收費、檢修調價、拆線和選站",
  );
} finally {
  await browser.close();
}
