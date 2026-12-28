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
  page.on("console", (m) => console.log(m.text().slice(0, 160)));
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(
    (process.env.URL || "http://localhost:4173") + "/?lab&gl2&scenery",
  );
  await page.waitForFunction(() => window.lab?.frames.length > 10, null, {
    timeout: 90000,
  });
  const report = () =>
    page.evaluate(() => [
      lab.v.cache?.stats,
      lab.v.engine.getFps(),
      lab.world().time,
      lab.v.scene.getActiveIndices() / 3,
    ]);
  console.log("initial", await report());
  await page.screenshot({ path: "/tmp/reuse.jpg" });
  await page.locator("#pause").dispatchEvent("click");
  const states = await page.evaluate(async () => {
    const { v } = lab;
    const one = async () =>
      Array.from(
        await v.engine.readPixels(
          0,
          0,
          v.engine.getRenderWidth(),
          v.engine.getRenderHeight(),
        ),
      );
    const frame = () =>
      new Promise((r) => v.scene.onAfterRenderObservable.addOnce(() => r()));
    await frame();
    v.cache.invalidate();
    await frame();
    const a = await one();
    for (let i = 0; i < 6; i++) await frame();
    const b = await one();
    return {
      stats: v.cache.stats,
      diff: a.reduce((n, v, i) => n + Number(v !== b[i]), 0),
      size: a.length,
    };
  });
  console.log(states);
  await page.locator("#dusk").dispatchEvent("click");
  await page.waitForTimeout(2200);
  await page.screenshot({ path: "/tmp/reuseDusk.jpg" });
  console.log("dusk", await report());
  assert.ok(states.stats.reuses > 0);
  assert.equal(states.diff, 0);
} finally {
  await browser.close();
}
