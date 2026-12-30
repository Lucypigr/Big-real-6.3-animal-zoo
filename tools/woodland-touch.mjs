import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/woods-stills";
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
  const trees = () =>
    p.evaluate(() =>
      lab.v.scene.meshes
        .filter((m) => m.metadata?.wood)
        .map((m) => [
          m.metadata.cell,
          m.metadata.wood,
          m.sourceMesh?.uniqueId,
          m.scaling.y,
        ])
        .sort((a, b) => a[0] - b[0]),
    );
  await brush("群落", "矩形", 65, 159);
  await tap("濱岸林");
  assert.match(await p.getByRole("alert").first().innerText(), /沒有可種植/);
  assert.deepEqual(await state(), base);
  await tap("混合林");
  await tap("換配置");
  await snap("plan");
  await tap("預覽地景");
  await snap("mixed");
  const samples = await trees();
  assert.equal(samples.length, 16);
  assert.equal(new Set(samples.map((r) => r[2])).size, 2);
  assert.deepEqual(await state(), base);
  await tap("比較原景");
  assert.equal((await trees()).length, 0);
  await tap("查看完工");
  await tap("整區施工 $880");
  const grown = await state();
  assert.equal(grown.land.filter((t) => t.wood === "針葉").length, 9);
  assert.equal(grown.land.filter((t) => t.wood === "闊葉").length, 7);
  assert.equal(base.cash - grown.cash, 880);
  for (const label of ["地景", "撤銷"]) await tap(label);
  assert.deepEqual(await state(), base);
  for (const label of ["地景", "重做"]) await tap(label);
  assert.deepEqual(await state(), grown);
  await brush("移樹", "矩形", 66, 66);
  await tap("整區施工 $10");
  const after = await state();
  assert.equal(after.land[66].wood, undefined);
  await p.setViewportSize({ width: 390, height: 844 });
  for (const label of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(label);
  assert.deepEqual(await state(), after);
  assert.deepEqual(
    await trees(),
    samples.filter((t) => t[0] !== 66),
  );
  await snap("restored");
  assert.deepEqual(errors, []);
  console.log("PASS", after.cash);
} finally {
  await browser.close();
}
