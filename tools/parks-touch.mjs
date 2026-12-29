import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT || "/tmp/parks2";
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
  await tap("空地新園");
  await tap("營運");
  await tap("多園區");
  await tap("開設分園");
  await tap("蘆灣濕地");
  await tap("撥款 $500");
  assert.equal((await state()).cash, 4300);
  await snap("grant");
  await tap("切換至分園 1 · 蘆灣濕地");
  assert.equal((await state()).cash, 6500);
  await snap("marsh");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.equal((await state()).district.region, 3);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("營運");
  await tap("多園區");
  await tap("霧溪谷本園");
  await tap("切換至霧溪谷本園");
  assert.equal((await state()).cash, 4300);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
