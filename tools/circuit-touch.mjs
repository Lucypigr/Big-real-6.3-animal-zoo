import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/cart-stills";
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
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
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
  await tap("巡迴補給 $180");
  const active = await state();
  assert.equal(active.cash, before.cash - 180);
  assert.equal(active.keeper.cart.load, 0);
  await tap("批次派送 7 站");
  await shot("active");
  await tap("返回營運");
  await tap("跟拍補給員");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().keeper.cart.trips > 0);
  await tap("暫停");
  await shot("ride");
  await tap("存檔");
  await tap("存入甲");
  const saved = await state();
  await tap("載入甲");
  assert.deepEqual(await state(), saved);
  await tap("繼續");
  await p.waitForFunction(() => lab.world().keeper.cart.drops >= 2);
  await tap("暫停");
  await open();
  const two = await state();
  assert.equal(two.keeper.cart.trips, 1);
  assert.ok(two.keeper.cart.load <= 8);
  await shot("two");
  await tap("結束巡迴");
  assert.ok((await state()).keeper.cart.returning);
  await tap("繼續");
  await p.waitForFunction(() => !lab.world().keeper.cart);
  await tap("暫停");
  await shot("returned");
  assert.deepEqual(errors, []);
  console.log(saved.keeper, two.keeper, (await state()).keeper);
} finally {
  await b.close();
}
