import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT || "/tmp/storm023";
fs.mkdirSync(out, { recursive: true });
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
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
  await p.goto((process.env.URL || "http://127.0.0.1:4192") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("營運");
  await tap("園區氣象");
  await tap("啟用四季循環");
  await tap("開啟自動預警");
  await tap("風暴演練 30 秒");
  const initial = await state();
  assert.equal(initial.hazards.current.start, initial.time + 100);
  await snap("warning");
  await tap("營運");
  if (await button("園區氣象").isVisible()) await tap("營運");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().hazards.current?.cells.length > 0);
  await tap("暫停");
  const wet = await state();
  assert.ok(wet.hazards.current.cells.length > 0);
  await snap("rain");
  await tap("存檔");
  await tap("存入乙");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入乙");
  assert.deepEqual((await state()).hazards, wet.hazards);
  await tap("營運");
  await tap("園區氣象");
  await snap("impact");
  await tap("部署防護或搶險");
  const dry = await state();
  assert.equal(wet.cash - dry.cash, 90);
  assert.ok(dry.hazards.current.protected);
  assert.equal(dry.hazards.current.cells.length, 0);
  await tap("部署防護或搶險");
  assert.equal((await state()).cash, dry.cash);
  await tap("營運");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().hazards.completed === 1);
  await tap("暫停");
  if (!(await button("園區氣象").isVisible())) await tap("營運");
  await tap("園區氣象");
  await snap("resolved");
  console.log((await state()).hazards);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
