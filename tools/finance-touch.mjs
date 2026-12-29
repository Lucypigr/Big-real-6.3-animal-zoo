// All financial actions use normal controls. Advance only the two waiting intervals.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/finance-touch";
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
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const state = () => p.evaluate(() => lab.world());
  const shot = async (name) => {
    assert.ok(
      await p
        .locator("section")
        .evaluate((s) => s.scrollWidth <= s.clientWidth + 1),
      name + " overflow",
    );
    await p.screenshot({ path: out + "/" + name + ".jpg" });
  };
  const advance = async (n) => {
    const w = await state();
    for (let i = 0; i < n; i++) tick(w);
    await p.evaluate((snapshot) => {
      Object.assign(lab.world(), snapshot);
      lab.v.rebuild();
    }, w);
  };
  const account = async () => {
    if (
      !(await p
        .getByRole("button", { name: "帳本與貸款", exact: true })
        .isVisible())
    )
      await tap("營運");
    await tap("帳本與貸款");
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  await account();
  const initial = await state();
  await tap("借款 $1,800");
  await tap("取消借款");
  assert.deepEqual(await state(), initial);
  await tap("借款 $600");
  await shot("terms");
  await tap("確認借入 $600");
  assert.equal((await state()).cash, 6600);
  for (const stage of ["興建第 1 期 · $3500", "興建第 2 期 · $2720"]) {
    await tap("建造");
    await tap("八區藍圖");
    await tap(stage);
  }
  assert.equal((await state()).cash, 380);
  await advance(600);
  const overdue = await state();
  assert.equal(overdue.cash, -64);
  await account();
  await tap("先繳一期");
  await tap("確認還款 $112");
  assert.deepEqual(await state(), overdue);
  await shot("late");
  await tap("緊急周轉 +$600");
  await tap("確認追加");
  const rescue = await state();
  assert.equal(rescue.finance.loan.balance, 1200);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), rescue);
  await tap("營運");
  await tap("聘請補給員");
  await tap("門票設定");
  await tap("門票 $35");
  await tap("返回營運");
  await tap("開園");
  await advance(3600);
  const revived = await state();
  assert.ok(
    revived.finance.loan.balance > 0 &&
      revived.finance.loan.balance < 1200 &&
      revived.cash > revived.finance.loan.balance * 1.02,
  );
  await account();
  await tap("每月帳本");
  await shot("month");
  await tap("切換日帳");
  await tap("上一日");
  assert.match(await p.locator("#finance").innerText(), /已結帳/);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("返回財務");
  await tap("全部結清");
  await p.getByRole("button", { name: /^確認還款/ }).tap();
  const settled = await state();
  assert.equal(settled.finance.loan, undefined);
  assert.equal(
    settled.cash,
    revived.cash - revived.finance.loan.balance * 1.02,
  );
  await shot("paid");
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    overdue.cash,
    rescue.cash,
    revived.cash,
    settled.cash,
    settled.finance.totals.interest,
  );
} finally {
  await b.close();
}
