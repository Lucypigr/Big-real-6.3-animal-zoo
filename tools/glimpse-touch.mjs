import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { demo, tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/glimpse99";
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
  await tap("示範園");
  const w = demo();
  while (w.time < 317) tick(w);
  const sight = w.guests.find((g) => g.id === w.land[52].queue[0]).glimpse;
  await page.evaluate((w) => {
    Object.assign(lab.world(), w);
    lab.v.reset();
  }, w);
  await traffic();
  assert.match(await deck.innerText(), /暫無動物可看.*[\s\S]*本站已見 灣鱷 1/);
  await deck.scrollIntoViewIfNeeded();
  await shot("during");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await page.evaluate(() => lab.world()), w);
  await traffic();
  await tap("繼續");
  await page.waitForFunction((t) => lab.world().views > t, w.views);
  await tap("暫停");
  const saved = await page.evaluate(() => lab.world());
  assert.equal(saved.views, w.views + 1);
  assert.deepEqual(saved.land[52].lastView, sight);
  assert.equal(
    saved.guests.some((g) => g.id === 9 && g.glimpse),
    false,
  );
  await deck.scrollIntoViewIfNeeded();
  await shot("after");
  await deck.tap();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(
    () =>
      lab.v.scene.isReady() &&
      document.querySelector("output").textContent.includes("灣鱷 1"),
  );
  await shot("track");
  assert.deepEqual(await page.evaluate(() => lab.world()), saved);
  assert.deepEqual(errors, []);
  console.log("PASS", saved.time, sight);
} finally {
  await b.close();
}
