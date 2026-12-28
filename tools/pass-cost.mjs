// Controlled renderer isolation. No gameplay measurements from this harness.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({
    viewport: { width: 800, height: 500 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 4);
  await page.tap("#pause");
  await page.tap("#track");
  await page.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (n) =>
        n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "-mid",
    ),
  );
  await page.waitForTimeout(2000);
  await page.evaluate(() => lab.v.engine.stopRenderLoop());
  for (const mode of [
    "base",
    "uniform",
    "cpu",
    "restore",
    "trees",
    "water",
    "animals",
    "ground",
    "end",
  ]) {
    console.log(
      mode,
      await page.evaluate(async (mode) => {
        const { engine, scene, cache } = lab.v;
        const actors = scene.meshes.filter((m) => m.skeleton);
        if (mode === "uniform" || mode === "restore")
          for (const m of actors)
            m.skeleton.useTextureToStoreBoneMatrices = mode === "restore";
        if (mode === "cpu" || mode === "restore")
          for (const m of actors)
            m.computeBonesUsingShaders = mode === "restore";
        const omitted = scene.meshes.filter(
          (m) =>
            m.isVisible &&
            {
              trees:
                m.name === "tree" ||
                m.name === "canopy" ||
                m.instances?.length > 30,
              water: m.name === "pondSurface",
              animals: !!m.skeleton,
              ground: ["forest floor", "plot"].includes(m.name),
            }[mode],
        );
        for (const m of omitted) m.isVisible = false;
        const samples = [];
        for (let i = 0; i < 16; i++) {
          cache?.invalidate();
          const start = performance.now();
          engine.beginFrame();
          scene.render();
          engine.endFrame();
          await engine.readPixels(0, 0, 1, 1);
          if (i >= 5) samples.push(performance.now() - start);
        }
        for (const m of omitted) m.isVisible = true;
        return {
          ms: samples.sort((a, b) => a - b)[5],
          tri: scene.getActiveIndices() / 3,
          actors: actors.map((m) => [
            m.skeleton.isUsingTextureForMatrices,
            m.computeBonesUsingShaders,
            m.material.backFaceCulling,
          ]),
        };
      }, mode),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
