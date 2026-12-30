import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/meal115";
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
  await journal();
  await shot("order");
  const cash = (await state()).cash;
  await tap(/預約加強餐.*水草蟲粒/);
  await tap(/取消加強餐/);
  assert.equal((await state()).animals[0].mealPlan, undefined);
  await tap(/預約加強餐/);
  assert.equal((await state()).cash, cash);
  for (const name of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(name);
  assert.equal((await state()).animals[0].mealPlan, -1);
  await tap("繼續");
  await p.waitForFunction(() => lab.world().animals[0].mealPlan > 0);
  await tap("暫停");
  const w = await state();
  console.log(w.time, w.animals[0].journal);
  assert.equal(
    w.animals[0].journal.filter((e) => e.kind === "加強餐").length,
    1,
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await journal();
  assert.match(await p.locator("#journal").innerText(), /照護費 \$10/);
  assert.ok(await p.locator(".meal-order").isDisabled());
  await shot("active");
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await browser.close();
}
