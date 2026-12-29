import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/brush-stills";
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
  await tap("空地新園");
  const base = await state();
  const start = async (stroke, a, b, shape = "矩形") => {
    await tap("地景");
    await tap("區域筆刷");
    await tap(stroke);
    await tap(shape);
    await tap("圈選範圍");
    await point(a);
    await point(b);
  };
  await start("抬升", 82, 114);
  await snap("range");
  await tap("預覽地景");
  await snap("hill");
  assert.deepEqual(await state(), base);
  await tap("比較原景");
  await snap("before");
  await tap("查看完工");
  await tap("整區施工 $90");
  const hill = await state();
  assert.equal(base.cash - hill.cash, 90);
  for (const i of [82, 83, 84, 97, 98, 99, 112, 113, 114])
    assert.equal(hill.land[i].h, 1);
  await tap("地景");
  await tap("撤銷");
  assert.deepEqual(await state(), base);
  await tap("地景");
  await tap("重做");
  assert.deepEqual(await state(), hill);
  await start("蓄水", 82, 114);
  await tap("降一階");
  await tap("預覽地景");
  await snap("pond");
  await tap("整區施工 $810");
  const pond = await state();
  assert.equal(pond.land[98].h, 0);
  assert.equal(pond.land[98].type, "池塘");
  await start("植林", 98, 99, "圓形");
  assert.ok((await p.getByRole("alert").count()) > 0);
  assert.equal(await by("預覽地景").count(), 0);
  assert.deepEqual(await state(), pond);
  await tap("重選範圍");
  await point(95);
  await point(96);
  await tap("預覽地景");
  await snap("grove");
  await tap("整區施工 $275");
  const grown = await state();
  assert.equal(grown.land.filter((c) => c.type === "林木").length, 5);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), grown);
  await start("壓低", 115, 130);
  await tap("預覽地景");
  await tap("存檔");
  assert.deepEqual(await state(), grown);
  assert.equal(await by("整區施工 $20").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS 區域筆刷觸控、三維比對、坡地撤銷重做、挖池、占用修正、圓林、存讀與取消預覽",
  );
} finally {
  await browser.close();
}
