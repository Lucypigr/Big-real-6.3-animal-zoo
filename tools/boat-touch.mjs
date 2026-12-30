import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/boat-stills";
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
    assert.ok(f(w), JSON.stringify(w.boat));
    await p.evaluate((s) => {
      const start = lab.frames.length;
      // The active panel observes the same line object across real ticks.
      const line = lab.world().boat.line;
      s.boat.line = Object.assign(line, s.boat.line);
      Object.assign(lab.world(), s);
      window.waitFrame = start + 3;
    }, w);
    await p.waitForFunction(() => lab.frames.length >= window.waitFrame);
    return w;
  };
  try {
    await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
    await p.waitForFunction(() => window.lab?.frames.length >= 3);
    await tap("暫停");
    await tap("更多");
    await tap("示範園區");
    await tap("示範園");
    await tap("全園");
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
      await tap("園區交通");
      await tap("觀光船");
    };
    await tap("建造");
    await tap("地景");
    await tap("區域筆刷");
    await tap("蓄水");
    await tap("矩形");
    await tap("圈選範圍");
    await point(19);
    await point(21);
    await tap("預覽地景");
    await tap("整區施工 $240");
    assert.equal((await state()).land[19].type, "池塘");
    await menu();
    await tap("自選碼頭");
    await point(21);
    await point(19);
    await tap("候船 H2 · 興建 $360");
    await tap("增建候船廊 $60");
    await point(23);
    assert.equal((await state()).land[23].wingOf, 22);
    await shot("pavilion");
    await tap("船票 $12");
    await tap("開放乘船");
    await shot("menu");
    await advance((w) =>
      w.boat.line.queue.some(
        (r) => w.guests.find((g) => g.id === r.id).walk.x > 1.9,
      ),
    );
    await p.evaluate(async () => {
      const v = lab.v;
      v.cam.target.copyFrom(v.position(22));
      v.cam.radius = 9;
      v.cam.alpha = -1.18;
      v.cam.beta = 1.02;
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    });
    await shot("queue");
    await tap("跟拍觀光船");
    await advance((w) => w.boat.line.elapsed === 4);
    await shot("boarding");
    const sailing = await advance((w) => w.boat.line.elapsed === 34);
    await shot("boat");
    await tap("更多");
    await tap("存檔");
    await tap("存入甲");
    await tap("更多");
    await tap("示範園區");
    await tap("空地新園");
    await tap("更多");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), sailing);
    await menu();
    await tap("船頭觀景");
    await shot("ride");
    await advance((w) => w.boat.income > 0);
    await menu();
    await tap("停航召回");
    await advance((w) => w.boat.line.mode === "停航");
    await tap("檢修船機 $32");
    await tap("拆除碼頭 $10");
    const end = await state();
    assert.equal(end.land[23].wingOf, undefined);
    assert.equal(end.land[21].type, "池塘");
    assert.ok(!end.boat.line && end.boat.repairs === 1);
    assert.deepEqual(errors, []);
    console.log(
      "PASS 觸控選址、定價、搭乘、跟拍、航行重載、收費、召回、檢修及拆除",
    );
  } catch (e) {
    console.log((await p.locator("body").innerText()).slice(-420));
    await p.screenshot({ path: out + "/failure.jpg" });
    throw e;
  }
} finally {
  await b.close();
}
