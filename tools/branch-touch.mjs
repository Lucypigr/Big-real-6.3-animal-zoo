import { tick, edit } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/branch112";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const state = () => p.evaluate(() => lab.world());
  const tap = (name) => (
    console.log(name),
    p.getByRole("button", { name, exact: true }).tap()
  );
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  const advance = async (done) => {
    const w = await state();
    for (let i = 0; i < 1200 && !done(w); i++) tick(w);
    assert.ok(done(w));
    await p.evaluate((s) => {
      Object.assign(lab.world(), s);
      lab.v.rebuild();
    }, w);
    return w;
  };
  await tap("錦鯉池");
  const seed = await state();
  assert.equal(edit(seed, 80, "補料"), "");
  await p.evaluate((w) => Object.assign(lab.world(), w), seed);
  const open = async () => {
    await tap("營運");
    await tap("入口倉");
  };
  await open();
  await tap("建入口倉 $120");
  await tap("站間調撥");
  await tap("管理分倉");
  await tap("食臺 10,8 · 建分倉 $60");
  assert.equal((await state()).cash, seed.cash - 180);
  await tap("送入分倉");
  await tap("食臺 6,6 · 20 份");
  await tap("食臺 10,8 分倉 · 0 / 20 份");
  await tap("派員調撥五份");
  const load = await advance((w) => w.depot.relay?.phase === "送達");
  assert.equal(load.land[80].stock, 14);
  await tap("存檔");
  await tap("存入甲");
  await open();
  await tap("站間調撥");
  await tap("退回原站");
  const back = await advance((w) => !w.depot.relay);
  assert.equal(back.land[80].stock, load.land[80].stock + 5);
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), load);
  const stocked = await advance(
    (w) => !w.depot.relay && w.keeper.p === 7 && !w.keeper.t,
  );
  assert.equal(stocked.depot.branches[114].received, 5);
  await open();
  await tap("站間調撥");
  await tap("分倉出貨");
  await shot("stocked");
  await tap("食臺 10,8 分倉 · 5 / 20 份");
  await tap("食臺 10,8 · 7 份");
  await tap("派員調撥五份");
  const end = await advance((w) => !w.depot.relay);
  assert.equal(end.land[114].stock, 11);
  assert.equal(end.depot.branches[114].issued, 5);
  assert.equal(end.depot.used, 0);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("返回入口倉");
  await tap("站間調撥");
  await tap("管理分倉");
  await tap("食臺 10,8 分倉 · 0 / 20 份 · 撤除");
  assert.equal((await state()).depot.branches, undefined);
  assert.equal(await p.locator("section").evaluate((el) => el.scrollTop), 0);
  await shot("done");
  assert.deepEqual(errors, []);
  console.log("PASS", load.time, stocked.time, end.time);
} finally {
  await b.close();
}
