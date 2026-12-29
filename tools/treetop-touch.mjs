import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
import { inUse } from "../src/flight.ts";
const out = process.env.OUT || "/tmp/treetop-stills";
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

  await add("地景", "池塘 $80", 83);
  await add("照護", "食臺 $90", 81);
  await add("照護", "獅尾獼猴 $584", 66);
  const open = async () => {
    await tap("建造");
    await tap("樹棲攀爬架");
  };
  for (const n of [82, 112]) {
    await open();
    await tap("搭建攀爬架 $120");
    await point(n);
    await tap("確認搭建攀爬架");
  }
  const start = await state();
  await open();
  await tap("樹冠棧道");
  await tap("起點 H6");
  await tap("終點 H8 · $100");
  assert.deepEqual(await state(), start);
  await tap("確認搭建棧道");
  assert.equal((await state()).cash, start.cash - 100);
  const details = async () => {
    await open();
    await tap("樹冠棧道");
    await tap("H6 ↔ H8");
  };
  const change = async (op, fee = "") => {
    await details();
    await tap(op + "棧道" + fee);
    await tap("確認" + op + "棧道");
  };
  await advance((a) => a.climb?.cross?.ticks === 33);
  await snap("mid");
  await details();
  for (const label of ["停用棧道", "拆除棧道 $10"])
    assert.ok(await by(label).isDisabled());
  await tap("觀察棧道");
  const readyToRepair = await advance(
    (a, w) =>
      w.treetop.lines[0].uses === 1 &&
      [82, 97, 112].every((p) => !inUse(a, p) && !a.path.includes(p)),
  );
  await change("停用");
  assert.equal((await state()).treetop.lines[0].open, false);
  await snap("closed");
  await change("維護", " $30");
  const fixed = await state();
  assert.equal(fixed.treetop.lines[0].serviced, 1);
  assert.equal(fixed.cash, readyToRepair.cash - 30);
  await change("啟用");
  assert.ok((await state()).treetop.lines[0].open);
  await change("拆除", " $10");
  const end = await state();
  assert.equal(end.treetop.lines.length, 0);
  assert.equal(end.cash, fixed.cash - 10);
  assert.equal(Object.keys(end.canopy.sites).length, 2);
  await tap("建造");
  await tap("撤銷");
  assert.ok((await state()).treetop.lines[0].open);
  assert.deepEqual(errors, []);
  console.log("PASS 自建棧道、動物在途鎖定、停用維護、重啟、拆除和撤銷");
} finally {
  await browser.close();
}
