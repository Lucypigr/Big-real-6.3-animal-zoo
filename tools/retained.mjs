import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--enable-precise-memory-info",
  ],
});
try {
  const page = await b.newPage({
    viewport: { width: 800, height: 500 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  const cdp = await page.context().newCDPSession(page);
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 6);
  await page.tap("#pause");
  const sample = async (label) => {
    const before = await cdp.send("Runtime.getHeapUsage");
    await cdp.send("HeapProfiler.collectGarbage");
    const after = await cdp.send("Runtime.getHeapUsage");
    const scene = await page.evaluate(() => {
      const { scene: s, engine: e } = lab.v;
      const casters = s.lights.flatMap(
        (l) => l.getShadowGenerator()?.getShadowMap()?.renderList || [],
      );
      return {
        meshes: s.meshes.length,
        geometries: s.geometries.length,
        instances: s.meshes.filter((m) => m.getClassName() === "InstancedMesh")
          .length,
        materials: s.materials.length,
        tex: s.textures.length,
        gpuTextures: e.getLoadedTexturesCache().length,
        groups: s.animationGroups.length,
        skeletons: s.skeletons.length,
        nodes: s.transformNodes.length,
        casters: casters.length,
        stale: casters.filter((m) => m.isDisposed()).length,
        observers: s.onBeforeRenderObservable.observers.length,
      };
    });
    console.log(
      JSON.stringify({
        label,
        before: before.usedSize,
        after: after.usedSize,
        buffers: after.backingStorageSize,
        ...scene,
      }),
    );
    return scene;
  };
  await sample("start");
  const tap = async (n) =>
    page.getByRole("button", { name: n, exact: true }).tap();
  for (let i = 0; i < 2; i++) {
    for (const label of ["錦鯉池", "二疊紀園", "示範園"]) {
      await tap("存檔");
      await tap(label);
      await tap("追蹤");
      await page.waitForFunction(() =>
        lab.v.scene.transformNodes.some(
          (n) =>
            n.name === "actor" &&
            n.metadata.id === 1 &&
            n.metadata.lod !== "-far",
        ),
      );
      await tap("全園");
    }
    await sample("cycle" + i);
  }
  const runs = [];
  for (let i = 0; i < 4; i++) {
    await page.evaluate(async () => {
      const { v } = lab;
      for (let j = 0; j < 6; j++) {
        v.rebuild();
        v.focus(1);
        v.draw(0, 0);
        v.focus();
        v.draw(0, 0);
      }
    });
    await page.waitForTimeout(800);
    runs.push(await sample("rebuild" + (i + 1) * 6));
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(runs.at(-1), runs[0]);
  assert.equal(runs.at(-1).stale, 0);
} finally {
  await b.close();
}
