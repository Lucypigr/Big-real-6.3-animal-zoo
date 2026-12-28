import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (m) => {
    if (m.type() !== "warning") console.log(m.text().slice(0, 230));
  });
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab");
  console.log(
    "adapter",
    await page.evaluate(async () =>
      Boolean(await navigator.gpu?.requestAdapter()),
    ),
  );
  await page.waitForFunction(() => window.lab?.frames.length >= 8, null, {
    timeout: 90000,
  });
  console.log(await page.evaluate(() => lab.v.engine.name));
  await page.screenshot({ path: "/tmp/gpu.jpg" });
} finally {
  await browser.close();
}
