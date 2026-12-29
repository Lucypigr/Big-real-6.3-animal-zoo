import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/balloon-stills";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  const tap = async (name) => {
    console.log(String(name));
    await p
      .getByRole("button", { name, exact: typeof name === "string" })
      .tap();
  };
  const state = () => p.evaluate(() => lab.world());
  const shot = async (name) => {
    assert.ok(
      await p
        .locator("section")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await p.screenshot({ path: out + "/" + name + ".jpg" });
  };
  // Run normal simulation ticks outside the renderer to skip waiting on SwiftShader.
  const advance = async (f) => {
    const w = await state();
    for (let n = 0; n < 2400 && !f(w); n++) tick(w);
    assert.ok(f(w), JSON.stringify(w.balloon));
    await p.evaluate((s) => {
      const start = lab.frames.length;
      // The active panel observes the same line object across real ticks.
      const line = lab.world().balloon.line;
      s.balloon.line = Object.assign(line, s.balloon.line);
      Object.assign(lab.world(), s);
      window.waitFrame = start + 3;
    }, w);
    await p.waitForFunction(() => lab.frames.length >= window.waitFrame);
    return w;
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("示範園");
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
  const menu = async () => {
    await tap("營運");
    await tap("繫留氣球");
  };
  await menu();
  await tap("自選繫留坪");
  await point(21);
  await tap("候乘點 H2 · 興建 $360");
  await tap("氣球票 $8");
  await tap("開放升空");
  await shot("menu");
  await tap("跟拍氣球");
  await advance((w) => w.balloon.line.elapsed === 4);
  await shot("boarding");
  const flight = await advance((w) => w.balloon.line.elapsed === 47);
  await shot("balloon");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), flight);
  await menu();
  await tap("俯瞰園區");
  await shot("ride");
  await advance((w) => w.balloon.income > 0);
  await menu();
  await tap("停航召回");
  await advance((w) => w.balloon.line.mode === "停航");
  await tap("檢修絞盤 $44");
  await tap("拆除繫留坪 $10");
  const end = await state();
  assert.equal(end.land[21].type, "草地");
  assert.ok(!end.balloon.line && end.balloon.repairs === 1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS 觸控選址、定價、搭乘、跟拍、在空重載、收費、召回、檢修及拆除",
  );
} finally {
  await b.close();
}
