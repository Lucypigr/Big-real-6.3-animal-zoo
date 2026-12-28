import { chromium } from "playwright";
import { demo, tick } from "../src/world.ts";
import assert from "node:assert/strict";
const w = demo();
for (let i = 0; i < 100; i++) tick(w);
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 800, height: 500 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.URL + "/?gl2&lab");
  await page.waitForFunction(() => window.lab?.frames.length > 6);
  await page.tap("#pause");
  await page.evaluate((w) => {
    Object.assign(lab.world(), w);
    lab.v.reset();
  }, w);
  await page.tap("#track");
  await page.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (n) =>
        n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "-mid",
    ),
  );
  await page.waitForTimeout(1250);
  await page.evaluate(() => lab.v.engine.stopRenderLoop());

  for (const mode of [
    "base",
    "aniso1",
    "aniso2",
    "restore",
    "spec",
    "restore",
    "half",
    "restore",
  ]) {
    console.log(
      await page.evaluate(async (mode) => {
        const { engine, scene, cache, cam } = lab.v;
        if (!window.benchTextures) {
          window.benchTextures = scene.textures.map((t) => [
            t,
            t.anisotropicFilteringLevel,
          ]);
          window.benchSpec = scene.materials
            .filter((m) => m.specularColor)
            .map((m) => [m, m.specularColor.clone()]);
        }
        const level = mode === "aniso1" ? 1 : mode === "aniso2" ? 2 : 0;
        for (const [t, n] of benchTextures)
          t.anisotropicFilteringLevel = level || n;
        for (const [m, c] of benchSpec)
          m.specularColor = c.scale(mode === "spec" ? 0 : 1);
        engine.setHardwareScalingLevel(mode === "half" ? 2.9 : 1.45);
        engine.resize();
        const samples = [];
        for (let j = 0; j < 23; j++) {
          cache.invalidate();
          cam.alpha = -1.6;
          const start = performance.now();
          engine.beginFrame();
          lab.v.draw(0, 0);
          engine.endFrame();
          await engine.readPixels(0, 0, 1, 1);
          if (j >= 8) samples.push(performance.now() - start);
        }
        return {
          mode,
          median: samples.sort((a, b) => a - b)[7],
          mean: samples.reduce((a, b) => a + b, 0) / samples.length,
          tri: scene.getActiveIndices() / 3,
        };
      }, mode),
    );
    await page.screenshot({ path: "/tmp/diag" + mode + ".png" });
  }
} finally {
  await browser.close();
}
