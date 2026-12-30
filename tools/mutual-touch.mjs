import { edit, tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/mutual109";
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
  await tap("八景園");
  const advance = async (done) => {
    const w = await state();
    for (let i = 0; i < 2600 && !done(w); i++) tick(w);
    assert.ok(done(w), JSON.stringify([w.time, w.depot, w.keeper]));
    await p.evaluate((s) => {
      Object.assign(lab.world(), s);
      lab.v.rebuild();
    }, w);
    return w;
  };
  await tap("營運");
  await tap("入口倉");
  await tap("建入口倉 $120");
  await tap("改為手動訂貨");
  const seed = await advance((w) => w.time === 13498);
  assert.equal(seed.depot.stock, 0);
  assert.equal(edit(seed, 80, "補料"), "");
  await p.evaluate((w) => Object.assign(lab.world(), w), seed);
  await tap("站間調撥");
  await tap("啟用缺貨互助");
  assert.equal((await state()).depot.mutualAid, true);
  await shot("enabled");
  const load = await advance((w) => w.depot.relay?.phase === "送達");
  assert.equal(load.depot.relay.aid, true);
  assert.equal(load.depot.relay.from, 80);
  assert.equal(load.depot.relay.to, 125);
  await tap("返回入口倉");
  await tap("站間調撥");
  assert.match(await p.locator("section").innerText(), /自動支援.*食臺/);
  await shot("loaded");
  await tap("存檔");
  await tap("存入甲");
  const open = async () => {
    for (const name of ["營運", "入口倉", "站間調撥"]) await tap(name);
  };
  await open();
  await tap("退回原站");
  assert.equal((await state()).depot.mutualAid, undefined);
  await advance((w) => !w.depot.relay);
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), load);
  await p.setViewportSize({ width: 844, height: 390 });
  await open();
  await tap("關閉缺貨互助");
  const end = await advance((w) => !w.depot.relay);
  assert.equal(end.depot.moved, 1);
  assert.equal(end.depot.used, 6);
  assert.equal(end.depot.mutualAid, undefined);
  assert.equal(end.land[125].stock, 7);
  await tap("返回入口倉");
  await tap("站間調撥");
  await shot("done");
  await tap("入口補訂 6 箱 · 18 秒");
  const ordered = await state();
  assert.equal(ordered.depot.order.remaining, 180);
  assert.equal(ordered.cash, end.cash);
  assert.match(await p.locator("section").innerText(), /到貨倒數 18 秒/);
  const resumed = await advance((w) => w.depot.used === 7);
  assert.equal(resumed.depot.arrivals, 2);
  assert.equal(resumed.depot.stock, 5);
  assert.equal(
    resumed.finance.totals.supplies,
    end.finance.totals.supplies + 28,
  );
  assert.deepEqual(errors, []);
  console.log("PASS", end.time, end.land[80].stock, end.land[125].stock);
} finally {
  await b.close();
}
