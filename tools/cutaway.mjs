import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 800, height: 500 },
    hasTouch: true,
  });
  page.setDefaultTimeout(90000);
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  await page.tap("#pause");
  await page.evaluate(() => {
    const a = lab.world().animals[0];
    Object.assign(a, { p: 80, t: 0, path: [], action: "休息" });
  });
  await page.tap("#track");
  await page.evaluate(() => {
    const v = lab.v;
    v.cam.alpha = -Math.PI / 2;
    v.cam.radius = 6.1;
    v.cam.beta = 1.25;
    v.weather();
  });
  const sign = () =>
    page.evaluate(
      () =>
        lab.v.scene.meshes.find(
          (m) => m.name === "nameboard" && m.parent.metadata === 50,
        )?.isVisible,
    );
  await page.waitForTimeout(2000);
  assert.equal(await sign(), false);
  await page.screenshot({ path: "/tmp/cutaway.jpg" });
  await page.tap("#home");
  await page.waitForTimeout(1500);
  assert.equal(await sign(), true);
  console.log("PASS cutaway and restore");
} finally {
  await browser.close();
}
