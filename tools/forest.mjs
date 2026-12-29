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
  page.setDefaultTimeout(90000);
  await page.goto(process.env.URL + "/?gl2&lab");
  await page.waitForFunction(() => window.lab?.frames.length > 6);
  await page.tap("#pause");
  await page.evaluate((w) => {
    Object.assign(lab.world(), w);
    lab.v.reset();
  }, w);
  await page.tap("#track");
  await page.evaluate(() => {
    lab.v.cam.radius = 6;
    lab.v.cam.beta = 1.31;
  });
  await page.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (n) =>
        n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "-mid",
    ),
  );
  await page.waitForTimeout(1250);
  await page.evaluate(() => lab.v.engine.stopRenderLoop());
  const layout = await page.evaluate(() =>
    lab.v.scene.meshes
      .filter((m) => m.name === "tree" && !m.parent)
      .map((m) => m.position.asArray())
      .sort((a, b) => a[0] - b[0]),
  );
  console.log("positions", JSON.stringify(layout));
  const samples = process.env.SHORT ? 4 : 13;
  for (const [i, alpha] of [-1.6, -0.3, 1.5, 3, null].entries()) {
    const result = await page.evaluate(
      async ({ alpha, samples }) => {
        const { v } = lab,
          { cam, engine, scene } = v;
        if (alpha === null) v.focus();
        else cam.alpha = alpha;
        const times = [];
        let triangles = 0,
          draws = 0;
        for (let j = 0; j < 4 + samples; j++) {
          v.cache?.invalidate();
          const t = performance.now(),
            prev = engine._drawCalls.current;
          engine.beginFrame();
          v.draw(0, 0);
          engine.endFrame();
          await engine.readPixels(0, 0, 1, 1);
          if (j >= 4) times.push(performance.now() - t);
          triangles = scene.getActiveIndices() / 3;
          draws = engine._drawCalls.current - prev;
        }
        const med = times.sort((a, b) => a - b)[Math.floor(samples / 2)];
        return {
          alpha,
          triangles,
          draws,
          med,
          dimensions: [engine.getRenderWidth(), engine.getRenderHeight()],
        };
      },
      { alpha, samples },
    );
    console.log(JSON.stringify(result));
    await page.screenshot({ path: process.env.OUT + i + ".png" });
  }
  assert.deepEqual(await page.evaluate(() => lab.world()), w);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
