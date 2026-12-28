import { chromium } from "playwright";
import { demo, tick } from "../src/world.ts";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
  });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length >= 5);
  await page.tap("#pause");
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  const w = demo("異齒龍");
  while (w.time < 336) tick(w);
  const select = async () => {
    await tap("營運");
    await tap("動物清單");
    await tap("異齒龍 1");
  };
  const see = async (s) =>
    page.waitForFunction(
      (s) => document.querySelector("#needs")?.innerText.includes(s),
      s,
    );
  await page.evaluate((w) => {
    Object.assign(lab.world(), w);
    lab.v.reset();
  }, w);
  await select();
  await see("互動中 · 同伴 2");
  await see("尚無持續一秒");
  await tap("存檔");
  await tap("存入甲");
  for (let i = 0; i < 2; i++) {
    if (i) {
      await tap("存檔");
      await tap("載入甲");
      assert.deepEqual(await page.evaluate(() => lab.world()), w);
    }
    await select();
    await see("尚無持續一秒");
    await page.tap("#pause");
    await see("累計 1 次");
    await page.tap("#pause");
    const a = await page.evaluate(() => lab.world().animals[0]);
    assert.deepEqual(a.memory, { at: 337, peer: 2, count: 1 });
    console.log(a.memory);
    if (!i) await page.screenshot({ path: process.env.OUT + ".jpg" });
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
