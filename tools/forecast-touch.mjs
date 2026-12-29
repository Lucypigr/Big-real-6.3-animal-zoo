import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(45000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const state = () => p.evaluate(() => lab.world());
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  const initial = await state();
  await tap("營運");
  await tap("門票設定");
  const url = /\/forecast\.worker\.js(?:\?v=[a-f0-9]+)?$/;
  await p.route(url, (r) => r.abort());
  await tap("試算 60 秒收支");
  await p.getByText(/試算未完成/).waitFor();
  assert.equal(await p.locator("[data-forecast]:disabled").count(), 4);
  await p.unroute(url);
  await tap("重新試算");
  await p.waitForSelector("[data-forecast]:enabled");
  assert.equal(await p.locator("[data-forecast]:enabled").count(), 4);
  assert.deepEqual(await state(), initial);
  await tap("重新試算");
  await tap("返回票價");
  await p.waitForSelector("#pricing");
  assert.equal(await p.locator("[data-forecast]").count(), 0);
  assert.deepEqual(await state(), initial);
  await tap("試算 60 秒收支");
  await p.waitForSelector("[data-forecast]:enabled");
  await p.locator('[data-forecast="55"]').tap();
  initial.pricing.fee = 55;
  assert.deepEqual(await state(), initial);
  assert.deepEqual(errors, []);
  console.log("844×390 試算中斷、重試、返回與套用通過");
} finally {
  await browser.close();
}
