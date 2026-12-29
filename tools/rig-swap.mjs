import { chromium } from "playwright";
import assert from "node:assert/strict";
import { demo, tick, catalog } from "../src/world.ts";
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
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 4);
  await page.tap("#pause");
  await page.evaluate(() => lab.v.engine.stopRenderLoop());
  for (const species of [
    "灣鱷",
    "異齒龍",
    ...Object.keys(catalog).filter((s) => catalog[s].domain === "水生"),
  ]) {
    const w = demo(species);
    w.open = false;
    w.animals.length = 1;
    const a = w.animals[0],
      fish = catalog[species].domain === "水生";
    if (!fish)
      Object.assign(a, { p: 82, path: [81, 96], action: "覓食", t: 0 });
    const frames = [];
    while (fish ? a.action !== "進食" : a.p !== 81) {
      if (!fish || w.time <= 1) frames.push(structuredClone(w));
      tick(w);
      assert.ok(w.time < 200);
    }
    for (let i = 0; i < 6; i++) {
      frames.push(structuredClone(w));
      tick(w);
    }
    const result = await page.evaluate(
      async ({ frames, fish }) => {
        const { v } = lab;
        Object.assign(lab.world(), frames[0]);
        v.reset();
        v.focus(1);
        const root = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === 1,
          );
        const lod = async (radius, level) => {
          v.cam.radius = radius;
          for (let i = 0; i < 60; i++) {
            v.draw(0, 0);
            if (root()?.metadata.lod === level) return;
            await new Promise((resolve) => setTimeout(resolve, 50));
          }
          throw Error("LOD unavailable " + level + " at " + v.cam.radius);
        };
        const near = fish ? 1.32 : 4.1,
          mid = fish ? 2.2 : 6;
        await lod(mid, "-mid");
        await lod(near, "");
        for (const state of frames) {
          Object.assign(lab.world(), state);
          v.draw(1, 0);
        }
        const capture = () =>
          root()
            .getChildMeshes()
            .find((m) => m.skeleton)
            .skeleton.bones.map((b) => {
              const matrix = b.getTransformNode().computeWorldMatrix(true);
              const point = matrix.getTranslation();
              if (
                b.name.startsWith("dorsal_") ||
                b.name.startsWith("operculum")
              ) {
                const V = point.constructor;
                // A stationary pivot alone cannot detect a dropped fin animation.
                return V.TransformCoordinates(new V(0, 0.05, 0), matrix);
              }
              return point;
            });
        const initial = capture(),
          baseline = JSON.stringify(lab.world());
        const shifts = [];
        for (const [radius, level] of [
          ...(fish ? [[5, "-far"]] : []),
          [mid, "-mid"],
          [near, ""],
        ]) {
          await lod(radius, level);
          const pts = capture();
          shifts.push(
            Math.max(
              ...pts.map((p, i) => p.subtract(initial[i]).length() * 1000),
            ),
          );
        }
        return {
          bones: initial.length,
          shifts,
          unchanged: JSON.stringify(lab.world()) === baseline,
        };
      },
      { frames, fish },
    );
    console.log(species, result);
    assert.equal(result.bones, fish ? 20 : 18);
    assert.ok(result.unchanged);
    assert.ok(result.shifts.every((d) => d < 0.1));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
