import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT || "/tmp/travel2";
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
  await p.getByLabel("地圖種子").fill("2026");
  await snap("intro");
  await tap("建立新園");
  assert.equal((await state()).expedition.seed, 2026);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("建造");
  await tap("八區藍圖");
  await tap("興建第 1 期 · $3500");
  await tap("營運");
  await tap("聘請補給員");
  await tap("開園");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().expedition.result === "過關");
  await tap("暫停");
  await tap("旅程目標");
  await snap("win");
  const result = (await state()).expedition;
  await tap("前往下一站");
  assert.deepEqual((await state()).expedition.history, [result.score]);
  await tap("存檔");
  await tap("存入乙");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入乙");
  assert.deepEqual((await state()).expedition.history, [result.score]);
  await tap("存檔");
  await tap("新遊戲");
  await tap("挑戰");
  await tap("原棲地來信");
  await tap("建立新園");
  assert.equal((await state()).expedition.stage, 2);
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().expedition.result === "逾時");
  await tap("暫停");
  await tap("重試本園");
  assert.equal((await state()).time, 0);
  await tap("存檔");
  await tap("新遊戲");
  await tap("沙盒");
  await tap("浮島山地");
  await tap("創作資金");
  await tap("節育");
  await p.getByLabel("地圖種子").fill("12");
  await tap("建立新園");
  assert.equal((await state()).cash, 1000000);
  await tap("全園");
  await p.waitForFunction(() => lab.v.scene.isReady());
  await snap("islands");
  assert.deepEqual(errors, []);
  console.log("PASS", result);
} catch (e) {
  await snap("error");
  throw e;
} finally {
  await b.close();
}
