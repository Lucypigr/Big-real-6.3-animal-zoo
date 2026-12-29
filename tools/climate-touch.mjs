import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT || "/tmp/sky2";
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
  await tap("營運");
  await tap("實習手冊");
  await tap("回園練習");
  await tap("放大");
  await tap("營運");
  await tap("實習手冊");
  assert.equal((await state()).training.zoom, true);
  await tap("下一課");
  await snap("training");
  await tap("隱藏教學");
  await tap("園區氣象");
  await tap("啟用四季循環");
  assert.ok((await state()).climate);
  await snap("forecast");
  await tap("返回營運");
  await tap("營運");
  await tap("1×");

  await tap("繼續");
  for (const [tick, name] of [
    [305, "sunset"],
    [385, "night"],
    [550, "dawn"],
  ]) {
    await p.waitForFunction((t) => lab.world().time >= t, tick);
    await p.evaluate(() => document.querySelector("#pause").click());
    const actual = (await state()).time;
    console.log(name, actual);
    assert.ok(
      actual >= tick && actual < { sunset: 370, night: 540, dawn: 600 }[name],
    );
    await snap(name);
    if (name !== "dawn") await tap("繼續");
  }
  await tap("營運");
  await tap("園區氣象");
  await tap("停止四季循環");
  assert.equal((await state()).climate, undefined);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
