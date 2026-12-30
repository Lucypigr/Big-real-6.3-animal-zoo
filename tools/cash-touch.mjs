import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.on("dialog", (d) => d.accept());
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(90000);
  const tap = async (name) => {
    console.log(name);
    await p
      .getByRole("button", { name, exact: typeof name === "string" })
      .tap();
  };
  const state = () => p.evaluate(() => lab.world());
  const shot = async (name) => {
    assert.ok(
      await p
        .locator("section")
        .evaluate((s) => s.clientWidth + 1 >= s.scrollWidth),
    );
    await p.screenshot({ path: out + "/" + name + ".jpg", quality: 90 });
  };
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  for (const n of [
    "暫停",
    "存檔",
    "示範園",
    "營運",
    "禮品店營運",
    "興建禮品店 (7,3) $320",
    "招募櫃員 $55",
    "近看門面",
    "營運",
    "環境清潔",
    "啟用清潔計畫",
    "聘清潔員 $80",
    "開啟順路清運",
    "返回營運",
    "帳本與貸款",
  ])
    await tap(n);
  const src = await state();
  const url = /\/forecast\.worker\.js(?:\?.*)?$/;
  await p.route(url, (r) => r.abort());
  await tap("十天現金流");
  await p.getByText(/試算中斷/).waitFor();
  await p.unroute(url);
  await tap("重新試算");
  await p.locator("[data-cash-plan]").first().waitFor();
  assert.deepEqual(await state(), src);
  await shot("compare");
  await tap("補算其他票價組合");
  await p.locator('[data-cash-plan="15"]').waitFor();
  assert.equal(await p.locator("[data-cash-plan]").count(), 16);
  await tap(/^票價 \$35 · 加桶 2 處 · 休店 1 間/);
  await tap("返回比較");
  await tap(/^票價 \$25 · 加桶 2 處 · 休店 1 間/);
  await tap("比較補給員班次");
  await p.locator('[data-cash-plan="18"]').waitFor();
  await tap(/^票價 \$25 · 加桶 2 處 · 休店 1 間 · 補給員早班/);
  await shot("policy");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("採用方案");
  const next = await state();
  assert.equal(next.time, src.time);
  assert.equal(next.shifts.補給員.shift, "早班");
  assert.equal(next.cash, src.cash - 64);
  assert.equal(next.pricing.fee, 25);
  assert.equal(next.land[36].gift.open, false);
  assert.equal(next.cleaning.installed, 2);
  for (const n of ["建造", "撤銷"]) await tap(n);
  assert.deepEqual(await state(), src);
  for (const n of ["建造", "重做"]) await tap(n);
  assert.deepEqual(await state(), next);
  for (const n of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(n);
  assert.deepEqual(await state(), next);
  for (const n of ["營運", "帳本與貸款", "十天現金流", "取消試算"])
    await tap(n);
  assert.deepEqual(await state(), next);
  assert.deepEqual(errors, []);
  console.log("PASS", src.cash, next.cash);
} finally {
  await b.close();
}
