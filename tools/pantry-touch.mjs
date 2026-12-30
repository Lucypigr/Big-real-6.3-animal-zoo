import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/pantry216";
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
  const journal = async () => {
    for (const name of ["營運", "動物清單", "錦鯉 1", "活動紀錄"])
      await tap(name);
    await p.locator(".meal-order").waitFor();
    assert.ok(
      await p
        .locator("#journal")
        .evaluate(
          (el) =>
            el.clientHeight > 30 &&
            el.parentElement.scrollWidth <= el.parentElement.clientWidth + 1,
        ),
    );
  };
  await tap("營運");
  await tap("入口倉");
  await tap("建入口倉 $120");
  await tap("加強餐食材");
  const cash = (await state()).cash;
  await tap(/訂顆粒四份/);
  await tap(/撤單 顆粒/);
  assert.equal((await state()).cash, cash);
  await tap(/訂顆粒四份/);
  await shot("order");
  const reload = async () => {
    for (const name of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
      await tap(name);
  };
  await reload();
  assert.equal((await state()).depot.pantry.顆粒.remaining, 30);
  await tap("繼續");
  await p.waitForFunction(() => lab.world().depot.pantry.顆粒.received === 4);
  await tap("暫停");
  for (const name of ["營運", "入口倉", "加強餐食材"]) await tap(name);
  await tap(/預約顆粒 3 份/);
  await tap(/釋出顆粒預約 3 份/);
  assert.equal(
    (await state()).animals.some((a) => a.pantryMeal),
    false,
  );
  await tap(/預約顆粒 3 份/);
  const held = await state();
  assert.equal(held.animals.filter((a) => a.pantryMeal).length, 3);
  assert.equal(held.finance.totals.care, 30);
  await shot("reserve");
  await reload();
  await journal();
  await tap(/取消加強餐/);
  await tap(/預約加強餐.*已付/);
  await tap("繼續");
  await p.waitForFunction(() => lab.world().animals[0].mealPlan > 0);
  await tap("暫停");
  await p.setViewportSize({ width: 844, height: 390 });
  await p
    .locator("#journal")
    .getByText(/使用庫存一份/)
    .waitFor();
  const final = await state();
  assert.equal(final.finance.totals.care, 30);
  assert.equal(
    final.depot.pantry.顆粒.issued,
    final.animals.filter((a) => a.mealPlan > 0).length,
  );
  assert.ok(
    await p
      .locator("#journal li")
      .first()
      .evaluate(
        (el) =>
          el.getBoundingClientRect().bottom <=
          el.parentElement.getBoundingClientRect().bottom + 1,
      ),
  );
  await shot("meal");
  console.log(final.time, final.depot.pantry, final.finance.totals.care);
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await browser.close();
}
