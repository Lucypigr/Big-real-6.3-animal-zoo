import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/refill219";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(80000);
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) =>
    p.getByRole("button", { name, exact: typeof name === "string" }).tap();
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  await tap("暫停");
  await tap("存檔");
  await tap("錦鯉池");
  await tap("營運");
  await tap("入口倉");
  await tap("建入口倉 $120");
  await tap("加強餐食材");
  const open = async () => {
    for (const name of ["營運", "入口倉", "加強餐食材"]) await tap(name);
  };
  const button = /自動補顆粒 3 批/;
  const stop = /停止顆粒自動補貨/;
  await tap(button);
  await tap(stop);
  assert.equal((await state()).depot.pantry.顆粒.refills, undefined);
  await tap(button);
  for (const name of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(name);
  assert.equal((await state()).depot.pantry.顆粒.refills, 3);
  await tap("繼續");
  await p.waitForFunction(() => lab.world().depot.pantry.顆粒.received === 4);
  await tap("暫停");
  await open();
  await tap(/預約顆粒 3 份/);
  await p.getByRole("button", { name: stop }).scrollIntoViewIfNeeded();
  await shot("reserve");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().depot.pantry.顆粒.received === 8);
  await tap("暫停");
  const w = await state();
  assert.equal(w.finance.totals.care, 60);
  assert.equal(w.depot.pantry.顆粒.refills, 1);
  await p.setViewportSize({ width: 844, height: 390 });
  await p.getByRole("button", { name: stop }).scrollIntoViewIfNeeded();
  await shot("arrival");
  await tap(stop);
  assert.equal((await state()).depot.pantry.顆粒.refills, undefined);
  await tap(/釋出顆粒預約/);
  assert.equal(
    (await state()).animals.some((a) => a.pantryMeal),
    false,
  );
  assert.deepEqual(errors, []);
  console.log("PASS", w.time, w.depot.pantry.顆粒);
} finally {
  await browser.close();
}
