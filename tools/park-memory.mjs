// Measure retained resources separately from allocation spikes. Use a
// disposable Chromium process only. GC is never invoked in game code.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--enable-precise-memory-info",
  ],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(90000);
  const cdp = await p.context().newCDPSession(p);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  const report = [];
  for (let cycle = 0; cycle < 4; cycle++)
    for (const [park, count] of [
      ["八景園", 9],
      ["空地新園", 0],
    ]) {
      await tap("存檔");
      await tap(park);
      await p.waitForFunction(
        (n) => lab.world().animals.length === n && lab.v.scene.isReady(),
        count,
      );
      await p.evaluate(async () => {
        lab.frames.length = 0;
        while (lab.frames.length < 6) await new Promise(requestAnimationFrame);
      });
      const raw = await cdp.send("Runtime.getHeapUsage");
      await cdp.send("HeapProfiler.collectGarbage");
      const clean = await cdp.send("Runtime.getHeapUsage");
      const resources = await p.evaluate(() => {
        const { scene: s, engine: e } = lab.v;
        return {
          meshes: s.meshes.length,
          transforms: s.transformNodes.length,
          geometry: s.geometries.length,
          materials: s.materials.length,
          skeletons: s.skeletons.length,
          animation: s.animationGroups.length,
          textures: s.textures.length,
          morphs: s.morphTargetManagers.length,
          wingMaps: s.textures.filter((t) =>
            t.name.startsWith("Morph texture_"),
          ).length,
          targets: e.getLoadedTexturesCache().length,
          shadows: s.lights.flatMap(
            (l) => l.getShadowGenerator()?.getShadowMap()?.renderList ?? [],
          ).length,
        };
      });
      const item = { cycle, park, raw, clean, resources };
      report.push(item);
      console.log(
        cycle,
        park,
        raw.usedSize,
        clean.usedSize,
        clean.backingStorageSize,
        JSON.stringify(resources),
      );
      fs.writeFileSync(
        process.env.FILE || "/tmp/retained50.json",
        JSON.stringify(report, null, 2) + "\n",
      );
    }
  await tap("存檔");
  await tap("黑鳶園");
  const lod = async (level) => {
    await p.waitForFunction(
      (l) =>
        lab.v.scene.isReady() &&
        lab.v.scene.transformNodes.some(
          (n) =>
            n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === l,
        ),
      level,
    );
    const result = await p.evaluate(() => {
      const s = lab.v.scene;
      const active = new Set(
        s.morphTargetManagers.map((m) => "Morph texture_" + m.uniqueId),
      );
      const textures = s.textures.filter((t) =>
        t.name.startsWith("Morph texture_"),
      );
      // Inactive library rigs also own a texture, independent of scene actors.
      return [
        s.morphTargetManagers.length,
        textures.filter((t) => active.has(t.name)).length,
        lab.world().animals.length,
        textures.length,
      ];
    });
    console.log(level, result);
    assert.equal(result[0], result[2]);
    assert.equal(result[1], result[2]);
    return result;
  };
  const rounds = [];
  for (let i = 0; i < 3; i++) {
    await tap("追蹤");
    await tap("特寫");
    const near = await lod("");
    await tap("全園");
    const far = await lod("-far");
    rounds.push({ near, far });
  }
  assert.deepEqual(rounds[2], rounds[1]);
  assert.deepEqual(errors, []);
  for (let i = 4; i < report.length; i++)
    assert.deepEqual(report[i].resources, report[i - 2].resources);
} finally {
  await b.close();
}
