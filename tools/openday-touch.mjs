import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/open025";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const errors = [];
p.on("dialog", (d) => d.accept());
p.on("pageerror", (e) => {
  console.log(e.message);
  errors.push(e.message);
});
p.setDefaultTimeout(60000);
const button = (name) => p.getByRole("button", { name, exact: true });
const tap = async (name) => {
  await button(name).tap();
  console.log(name);
};
const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
const state = () => p.evaluate(() => lab.world());
const done = () =>
  p.waitForFunction(() => lab.world().institute?.current?.due === undefined);
try {
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("八景園");
  await tap("營運");
  await tap("團體與驛站");
  await tap("開放分組入園");
  await tap("園區開放日");
  const before = await state();
  await tap("上限 120 人 · $90");
  assert.equal((await state()).cash, before.cash - 90);
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(
    () =>
      lab.world().openDay.accepted > 0 && lab.world().openDay.unavailable > 0,
  );
  await tap("暫停");
  await snap("day");
  const mid = await state();
  console.log(mid.openDay);
  assert.equal(mid.tickets - before.tickets, mid.openDay.sales);
  await tap("提前結束活動");
  await snap("stop");
  const after = await state();
  assert.equal(after.openDay.cancelled, mid.time);
  assert.deepEqual(after.guests, mid.guests);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
