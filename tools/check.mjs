import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const page = await browser.newPage({
  viewport: { width: 800, height: 500 },
  hasTouch: true,
});
page.on("console", (m) => {
  if (m.type() !== "warning") console.log(m.text().slice(0, 250));
});
page.on("pageerror", (e) => console.error(e.message));
await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
await page.waitForFunction(() => window.lab != null, null, { timeout: 60000 });
await page.waitForTimeout(3000);
for (const [btn, name] of [
  ["#home", "park"],
  ["#track", "close"],
  ["#dusk", "dusk"],
]) {
  await page.locator(btn).dispatchEvent("click");
  await page.waitForTimeout(1600);
  await page.screenshot({ path: "/tmp/" + name + ".jpg" });
  console.log(
    await page.evaluate(() => [
      lab.frames.length,
      lab.v.engine.getFps(),
      lab.world().time,
      lab.v.scene.getActiveIndices(),
    ]),
  );
}
await browser.close();
