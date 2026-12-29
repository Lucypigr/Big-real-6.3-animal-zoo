import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
import { inUse } from "../src/flight.ts";
const out = process.env.OUT || "/tmp/canopy-stills";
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
    try {
      await by(name).tap({ timeout: 90000 });
    } catch (e) {
      await snap("error");
      throw e;
    }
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
  const add = async (tab, name, tile) => {
    await tap(tab);
    await tap(name);
    await point(tile);
  };

  await add("地景", "池塘 $80", 97);
  await add("照護", "食臺 $90", 111);
  await add("照護", "獅尾獼猴 $584", 96);
  const base = await state();
  assert.equal(base.animals[0].species, "獅尾獼猴");
  const open = async () => {
    await tap("建造");
    await tap("樹棲攀爬架");
  };
  const change = async (op, label = op) => {
    await open();
    await tap(label);
    await tap("確認" + op + "攀爬架");
  };
  await open();
  await tap("搭建攀爬架 $120");
  await point(97);
  assert.equal(await p.getByRole("alert").count(), 1);
  await tap("重新選址");
  await point(112);
  assert.deepEqual(await state(), base);
  await tap("確認搭建攀爬架");
  const built = await state();
  assert.equal(built.cash, base.cash - 120);
  assert.ok(built.canopy.sites[112].open);
  const advance = async (f) => {
    const w = await state();
    for (let n = 0; n < 1500 && !f(w.animals[0], w); n++) tick(w);
    assert.ok(f(w.animals[0], w));
    await p.evaluate((s) => {
      Object.assign(lab.world(), s);
      window.frameReady = lab.frames.length + 4;
    }, w);
    await p.waitForFunction(
      () =>
        lab.frames.length >= window.frameReady &&
        !lab.v.modelStatus().missing.length &&
        !lab.v.modelStatus().failed.length,
    );
    return w;
  };
  await advance((a) => a.climb?.elapsed === 48);
  await snap("climb");
  await open();
  assert.ok(await by("停用").isDisabled());
  assert.ok(await by("拆除 $10").isDisabled());
  await tap("觀察 H8");
  await advance((a) => a.action === "高臺觀望");
  await snap("deck");
  const used = await advance(
    (a, w) => w.canopy.sites[112].uses === 1 && !inUse(a, 112),
  );
  await change("停用");
  assert.equal((await state()).canopy.sites[112].open, false);
  await change("維護", "維護 $25");
  const fixed = await state();
  assert.equal(fixed.canopy.sites[112].serviced, 1);
  assert.equal(fixed.cash, used.cash - 25);
  await change("啟用");
  await change("拆除", "拆除 $10");
  const end = await state();
  assert.ok(!end.canopy.sites[112]);
  assert.equal(end.cash, fixed.cash - 10);
  await tap("建造");
  await tap("撤銷");
  assert.ok((await state()).canopy.sites[112].open);
  assert.deepEqual(errors, []);
  console.log("PASS 搭設、攀爬鎖定、登頂、停用、維護、再啟用、拆除與撤銷");
} finally {
  await browser.close();
}
