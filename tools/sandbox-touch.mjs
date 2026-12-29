import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT || "/tmp/sandbox-touch";
fs.mkdirSync(out, { recursive: true });
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
p.on("dialog", (d) => d.accept());
p.setDefaultTimeout(90000);
const button = (name) => p.getByRole("button", { name, exact: true });
const tap = async (name) => {
  await button(name).tap();
  console.log(name);
};
const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
const state = () => p.evaluate(() => lab.world());
try {
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("新遊戲");
  await p.getByLabel("地圖種子").fill("268");
  await tap("建立新園");
  const original = await state();
  assert.equal(original.expedition.mode, "生涯");
  await tap("存檔");
  await tap("新遊戲");
  await tap("沙盒");
  await tap("雨冠盆地");
  await tap("無限資金");
  await tap("成果試用");
  await p.getByLabel("地圖種子").fill("27");
  await tap("建立新園");
  assert.equal((await state()).cash, 1006000);
  await tap("福利保護");
  await tap("節育");
  await tap("快速研究");
  await tap("返回營運");
  await tap("合約與捐款");
  await tap("出口捐款箱");
  await tap("設置 $55 · 邀請捐 $3");
  await tap("返回合約");
  await tap("返回營運");
  await tap("旅程目標");
  await tap("✓ 成果試用");
  const funded = await state();
  assert.equal(funded.cash, 1006000);
  assert.equal(funded.expedition.backing.paid, 55);
  assert.deepEqual(funded.expedition.rules, [
    "無限資金",
    "福利保護",
    "節育",
    "快速研究",
  ]);
  await snap("funded");
  await tap("✓ 無限資金");
  const stored = await state();
  assert.equal(stored.cash, 6000);
  await snap("off");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("切換前");
  assert.deepEqual(await state(), stored);
  // A sandbox loaded from a normal park creates a new return point; the earlier one remains in backup.
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("存檔");
  await tap("沙盒前備份");
  assert.deepEqual(await state(), original);
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), stored);
  await tap("存檔");
  await tap("回到沙盒前");
  assert.deepEqual(await state(), original);
  await tap("營運");
  await tap("旅程目標");
  await snap("return");
  assert.deepEqual(errors, []);
  console.log("PASS", funded.expedition, stored.cash, original.expedition.mode);
} catch (e) {
  await snap("error");
  throw e;
} finally {
  await b.close();
}
