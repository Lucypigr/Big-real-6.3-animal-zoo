import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/surface-stills";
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
  const pixels = () =>
    p.evaluate(() => {
      const t = lab.v.scene.textures.find((t) => t.name === "ground occlusion");
      const data = t.getContext().getImageData(180, 150, 160, 205).data;
      return data.reduce((h, v) => Math.imul(h ^ v, 16777619), 2166136261);
    });
  const initial = await pixels();
  await brush("地表", "矩形", 65, 159);
  await tap("厚鋪赤土");
  await snap("quote");
  await tap("預覽地景");
  await snap("preview");
  const painted = await pixels();
  assert.notEqual(painted, initial);
  assert.deepEqual(await state(), base);
  await tap("比較原景");
  assert.equal(await pixels(), initial);
  await snap("original");
  await tap("查看完工");
  await tap("整區施工 $350");
  const done = await state();
  assert.equal(done.land.filter((t) => t.surface === "赤土").length, 35);
  assert.equal(await pixels(), painted);
  for (const label of ["地景", "撤銷"]) await tap(label);
  assert.deepEqual(await state(), base);
  assert.equal(await pixels(), initial);
  for (const label of ["地景", "重做"]) await tap(label);
  assert.deepEqual(await state(), done);
  await brush("地表", "矩形", 67, 159);
  await tap("薄鋪苔地");
  await tap("預覽地景");
  await snap("blend");
  await tap("整區施工 $126");
  const after = await state();
  assert.equal(after.land.filter((t) => t.surface === "薄苔地").length, 21);
  assert.equal(after.cash, 5524);
  const mixed = await pixels();
  assert.notEqual(mixed, painted);
  await p.setViewportSize({ width: 390, height: 844 });
  for (const label of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(label);
  assert.deepEqual(await state(), after);
  assert.equal(await pixels(), mixed);
  await snap("loaded");
  await p.setViewportSize({ width: 844, height: 390 });
  await brush("地表", "矩形", 65, 99);
  await tap("厚鋪落葉");
  await tap("整區施工 $150");
  await brush("地表", "矩形", 67, 99);
  await tap("厚鋪砂礫");
  await tap("預覽地景");
  await snap("four");
  await tap("整區施工 $90");
  const four = await state();
  assert.equal(four.cash, 5284);
  assert.equal(
    new Set(four.land.map((c) => c.surface).filter(Boolean)).size,
    4,
  );
  assert.deepEqual(errors, []);
  console.log("PASS", initial, painted, mixed);
} finally {
  await browser.close();
}
