import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/supply57";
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
  const row = (i) => p.locator('[data-station="' + i + '"]');
  await open();
  await shot("before");
  await tap("批次派送 7 站");
  const full = await state();
  assert.equal(full.cash, before.cash);
  assert.deepEqual(
    [full.keeper.requested, ...full.keeper.backlog],
    [35, 125, 170, 174, 84, 6, 129],
  );
  await shot("seven");
  await row(6).tap();
  assert.ok(!(await state()).keeper.backlog.includes(6));
  await row(6).tap();
  assert.equal((await state()).keeper.backlog.at(-1), 6);
  await tap("返回營運");
  await tap("茶屋調度");
  assert.ok(await p.locator('[data-dispatch="6"]').isDisabled());
  await tap("存檔");
  await tap("存入甲");
  const saved = await state();
  await tap("載入甲");
  assert.deepEqual(await state(), saved);
  await open();
  await tap("繼續");
  await p.waitForFunction(() => lab.world().keeper.job === 35);
  await p.waitForSelector('[data-station="35"].on');
  assert.ok(
    await row(35).evaluate(
      (el) =>
        getComputedStyle(el, "::first-line").color ===
        getComputedStyle(el).color,
    ),
  );
  await shot("working");
  await p.waitForFunction(
    (n) => lab.world().keeper.delivered > n,
    before.keeper.delivered,
  );
  await tap("暫停");
  const after = await state();
  assert.equal(after.keeper.delivered, before.keeper.delivered + 1);
  assert.ok(after.land[35].stock > before.land[35].stock);
  assert.ok(after.keeper.job === 125 || after.keeper.requested === 125);
  await shot("done");
  assert.deepEqual(errors, []);
  console.log(after.time, after.keeper, after.land[35].stock);
} finally {
  await b.close();
}
