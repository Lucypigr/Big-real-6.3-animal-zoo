import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/shrub-stills";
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
  const tap = async (name) => {
    console.log(name);
    await by(name).tap();
  };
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
  await tap("空地新園");
  const base = await state();
  const brush = async (tool, shape, ...cells) => {
    for (const name of ["地景", "區域筆刷", tool, shape, "圈選範圍"])
      await tap(name);
    for (const i of cells) await point(i);
  };
  const plants = () =>
    p.evaluate(
      () => lab.v.scene.getMeshByName("marsh")?.getTotalVertices() ?? 0,
    );
  const original = await plants();
  await brush("灌叢", "矩形", 65, 159);
  await tap("白花灌木");
  await snap("quote");
  await tap("預覽地景");
  const count = await plants();
  assert.ok(count > original);
  assert.deepEqual(await state(), base);
  await snap("preview");
  await tap("比較原景");
  assert.equal(await plants(), original);
  await tap("查看完工");
  await tap("整區施工 $910");
  const done = await state();
  assert.equal(done.land.filter((c) => c.bush === "白花灌木").length, 35);
  assert.equal(await plants(), count);
  for (const n of ["地景", "撤銷"]) await tap(n);
  assert.deepEqual(await state(), base);
  for (const n of ["地景", "重做"]) await tap(n);
  assert.deepEqual(await state(), done);
  await brush("灌叢", "矩形", 67, 159);
  await tap("金葉灌木");
  await tap("整區施工 $462");
  await brush("灌叢", "矩形", 65, 99);
  await tap("山蕨");
  await tap("預覽地景");
  await snap("mix");
  for (let n = 0; n < 5; n++) await tap("放大");
  await snap("close");
  for (let n = 0; n < 5; n++) await tap("縮小");
  await tap("整區施工 $225");
  await brush("群落", "矩形", 65, 159);
  await tap("換配置");
  await tap("預覽地景");
  await snap("trees");
  await tap("整區施工 $880");
  await brush("灌叢", "矩形", 66, 66);
  await tap("移除灌叢");
  await tap("整區施工 $4");
  const after = await state();
  assert.equal(after.cash, 3519);
  assert.equal(after.land[66].bush, undefined);
  assert.equal(after.land[66].type, "林木");
  const mesh = await plants();
  await p.setViewportSize({ width: 390, height: 844 });
  for (const label of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(label);
  assert.deepEqual(await state(), after);
  assert.equal(await plants(), mesh);
  await snap("loaded");
  assert.deepEqual(errors, []);
  console.log("PASS", count, mesh, after.cash);
} finally {
  await browser.close();
}
