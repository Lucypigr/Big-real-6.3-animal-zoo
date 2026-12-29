import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { demo, tick } from "../src/world.ts";
import { begin } from "../src/family.ts";
const out = process.env.OUT || "/tmp/deck73";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(60000);
  await page.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  const shot = (name) => page.screenshot({ path: out + "/" + name + ".jpg" });
  const traffic = async () => {
    await tap("營運");
    await tap("展區客流");
    await tap("目擊追蹤");
  };
  const deck = page.locator('[data-deck="52"]');
  await tap("暫停");
  await tap("存檔");
  await tap("草原試養園");
  await traffic();
  assert.equal(await deck.isDisabled(), true);
  await tap("互動同框");
  assert.equal(await deck.isDisabled(), true);
  await tap("目擊追蹤");
  const w = demo("普氏野馬");
  assert.equal(begin(w, 1, 2), "");
  while (w.time < 8000 && w.land[52].lastView?.action !== "親子互動") tick(w);
  const sight = w.land[52].lastView;
  assert.equal(sight.action, "親子互動");
  await page.evaluate((w) => {
    Object.assign(lab.world(), w);
    lab.v.reset();
  }, w);
  await page.waitForFunction(() =>
    document.querySelector("[data-deck]")?.innerText.includes("親子互動"),
  );
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await page.evaluate(() => lab.world()), w);
  await traffic();
  assert.equal(await deck.isEnabled(), true);
  assert.match(await deck.innerText(), /最近目擊.*親子互動/);
  await shot("traffic");
  await deck.tap();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(
    (o) =>
      lab.v.companion === o.peer &&
      document.querySelector("output").innerText.includes("守護幼體") &&
      lab.v.scene.isReady(),
    sight,
  );
  await shot("pair");
  assert.deepEqual(await page.evaluate(() => lab.world()), w);
  // A later visitor can see one animal without erasing the last pair.
  const previous = w.land[52].lastView;
  while (w.time < sight.at + 400 && w.land[52].lastView?.peer !== undefined)
    tick(w);
  assert.deepEqual(w.land[52].lastPair, previous);
  assert.equal(w.land[52].lastView.peer, undefined);
  await page.evaluate((w) => {
    Object.assign(lab.world(), w);
    lab.v.reset();
  }, w);
  await page.setViewportSize({ width: 390, height: 844 });
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await page.evaluate(() => lab.world()), w);
  await traffic();
  assert.match(await deck.innerText(), /最近目擊.*巡遊/);
  await tap("互動同框");
  const text = await deck.innerText();
  assert.match(text, /最近互動.*親子互動/);
  assert.ok(text.includes("遊客 " + w.land[52].queue[0] + " · 正看"));
  assert.ok(await deck.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await shot("history");
  await deck.tap();
  await page.waitForFunction(
    (o) => lab.v.companion === o.peer && lab.v.scene.isReady(),
    sight,
  );
  await shot("relocated");
  assert.deepEqual(await page.evaluate(() => lab.world()), w);
  assert.deepEqual(errors, []);
  console.log(w.time, sight);
} finally {
  await b.close();
}
