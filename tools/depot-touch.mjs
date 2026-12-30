import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/depot102";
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
  const before = await state();
  const open = async () => {
    await tap("營運");
    await tap("補給排程");
  };
  await open();
  await tap("批次派送 7 站");
  const advance = async (n) => {
    const w = await state();
    for (let i = 0; i < n; i++) tick(w);
    await p.evaluate((s) => {
      Object.assign(lab.world(), s);
      lab.v.rebuild();
    }, w);
    return w;
  };
  await tap("返回營運");
  await tap("入口倉");
  await tap("建入口倉 $120");
  await tap("按排程提前訂貨");
  assert.equal((await state()).depot.ahead, true);
  assert.equal((await state()).cash, before.cash - 120);
  await shot("ahead");
  await tap("改為手動訂貨");
  await tap("缺貨快運一次 $18");
  await tap("取消缺貨快運");
  assert.equal((await state()).depot.rescue, undefined);
  await tap("缺貨快運一次 $18");
  assert.equal((await state()).cash, before.cash - 120);
  const waiting = await advance(1488);
  assert.equal(waiting.depot.stock, 0);
  assert.equal(waiting.depot.rescue, true);
  const paid = await advance(1);
  assert.equal(paid.cash, waiting.cash - 18);
  assert.equal(paid.depot.order.express, true);
  assert.equal(paid.depot.rescue, undefined);
  for (const label of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(label);
  assert.deepEqual(await state(), paid);
  await tap("營運");
  await tap("入口倉");
  await shot("paid");
  const arrived = await advance(30);
  assert.equal(arrived.depot.stock, 6);
  assert.equal(arrived.keeper.job, 129);
  const done = await advance(450);
  assert.equal(done.depot.expedited, 1);
  assert.ok(done.depot.used >= 7);
  assert.ok(done.land[129].stock > before.land[129].stock);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("返回營運");
  await tap("入口倉");
  await shot("done");
  assert.deepEqual(errors, []);
  console.log("PASS", done.depot, done.land[129].stock);
} finally {
  await b.close();
}
