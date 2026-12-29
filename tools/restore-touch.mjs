import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT || "/tmp/recovery024";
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
  const url = (process.env.URL || "http://127.0.0.1:4196") + "/?lab&gl2";
  const key = "biosphere.1.自動";
  const path = await import("node:fs/promises");
  const source = JSON.parse(await path.readFile("src/estate.json", "utf8"))[0];
  await p.addInitScript(
    ({ source, key }) => {
      localStorage.setItem(key, "損壞的自動檔");
      localStorage.setItem(
        key + ".bak",
        JSON.stringify({ date: "2026-12-25", world: source }),
      );
    },
    { source, key },
  );
  await p.goto(url);
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  const restored = await state();
  assert.equal(restored.animals.length, source.animals.length);
  assert.ok(restored.time >= source.time);
  assert.equal(
    await p.evaluate((key) => localStorage.getItem(key), key),
    "損壞的自動檔",
  );
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("自動備份");
  assert.equal((await state()).time, source.time);
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), restored);
  assert.deepEqual(errors, []);
  console.log("自動復原、備份、輪替與甲槽通過", source.time, restored.time);
} finally {
  await b.close();
}
