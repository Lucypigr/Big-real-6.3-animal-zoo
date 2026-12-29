import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/ui39";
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
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("二疊紀園");
  const before = await state();
  await tap("營運");
  await tap("繁育與家譜");
  await tap("異齒龍 1 · 雌 · 成年");
  await tap("與 雄 2 配對");
  await tap("棲地評估");
  const paired = await state();
  assert.match(await p.locator(".habitat-grid").innerText(), /9 步 · 1 臺/);
  await shot("before");
  await tap("分流選址");
  await shot("plan");
  await tap("取消選址");
  assert.deepEqual(await state(), paired);
  await tap("分流選址");
  await tap("建食臺 $90");
  const built = await state();
  assert.equal(before.cash - built.cash, 90);
  assert.ok(built.animals[0].brood);
  assert.match(await p.locator(".habitat-grid").innerText(), /5 步 · 2 臺/);
  assert.doesNotMatch(await p.locator("#advice").innerText(), /分流/);
  await shot("after");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), built);
  assert.deepEqual(errors, []);
  console.log("分流施工及讀檔通過", built.cash);
} finally {
  await b.close();
}
