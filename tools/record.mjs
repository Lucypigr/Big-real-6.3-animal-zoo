import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 800, height: 500 },
    hasTouch: true,
    recordVideo: { dir: "/tmp/zoo-film", size: { width: 800, height: 500 } },
  });
  page.on("pageerror", (e) => console.error(e.message));
  page.setDefaultTimeout(90000);
  await page.goto("http://localhost:4173/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 4);
  for (const [btn, name] of [
    ["#home", "park"],
    ["#track", "near"],
    ["#dusk", "evening"],
  ]) {
    await page.locator(btn).dispatchEvent("click");
    await page.waitForTimeout(4500);
    await page.screenshot({ path: "docs/" + name + ".jpg" });
    console.log(name, await page.evaluate(() => lab.frames.length));
  }
  await page.close();
  await page.video().saveAs("/tmp/river.webm");
} finally {
  await browser.close();
}
