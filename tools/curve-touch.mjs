import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/curve-stills";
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
  await brush("蓄水", "曲線", 79, 142, 85);
  await tap("改彎度");
  await point(158);
  await tap("3 格寬");
  assert.match(await p.locator("section").innerText(), /缺同高有料食臺/);
  await snap("wide");
  await tap("1 格寬");
  await tap("預覽地景");
  await snap("river");
  assert.deepEqual(await state(), base);
  await tap("整區施工 $1040");
  const river = await state();
  assert.equal(river.land.filter((t) => t.type === "池塘").length, 13);
  await brush("調水位", "矩形", 79, 95);
  await tap("降一階");
  assert.match(await p.getByRole("alert").first().innerText(), /整片/);
  assert.deepEqual(await state(), river);
  await tap("重選範圍");
  await point(79);
  await point(130);
  await tap("降一階");
  await tap("預覽地景");
  await snap("level");
  await tap("整區施工 $1300");
  const lowered = await state();
  assert.equal(
    lowered.land.filter((t) => t.type === "池塘" && t.h === -1).length,
    13,
  );
  for (const name of ["地景", "撤銷"]) await tap(name);
  assert.deepEqual(await state(), river);
  for (const name of ["地景", "重做"]) await tap(name);
  assert.deepEqual(await state(), lowered);
  await brush("退水", "矩形", 85, 85);
  await tap("整區施工 $10");
  assert.equal((await state()).land[85].type, "草地");
  for (const name of ["建造", "路線施工", "曲線", "從入口起線"])
    await tap(name);
  await point(49);
  await point(78);
  await snap("trace");
  assert.ok(await by("預覽路線").isVisible());
  await tap("預覽路線");
  await snap("road");
  await tap("整段施工 $180");
  const end = await state();
  assert.equal(base.cash - end.cash, 2530);
  assert.equal(end.land.filter((t) => t.type === "步道").length, 9);
  await p.setViewportSize({ width: 390, height: 844 });
  for (const name of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(name);
  assert.deepEqual(await state(), end);
  await snap("reload");
  assert.deepEqual(errors, []);
  console.log("PASS", end.cash);
} finally {
  await browser.close();
}
