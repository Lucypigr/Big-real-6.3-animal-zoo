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
  for (const alpha of [-1.6, 1.5]) {
    console.log(
      await page.evaluate((alpha) => {
        const { v } = lab;
        v.cam.alpha = alpha;
        v.cache.invalidate();
        v.draw(1, 0);
        const meshes = v.scene.getActiveMeshes();
        const list = [];
        for (let i = 0; i < meshes.length; i++) {
          const m = meshes.data[i];
          if (m.getTotalIndices() < 600 || m.sourceMesh) continue;
          list.push([
            m.name,
            m.material?.name,
            m.getTotalIndices() / 3,
            m.subMeshes.length,
            m.getBoundingInfo().boundingSphere.radiusWorld.toFixed(1),
          ]);
        }
        return list.sort((a, b) => b[2] - a[2]).slice(0, 16);
      }, alpha),
    );
  }
} finally {
  await browser.close();
}
