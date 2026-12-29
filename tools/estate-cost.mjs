// Full WebGL2 passes at identical paused simulation times. Not hardware FPS.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  await p.goto(
    (process.env.URL || "http://localhost:4173") + "/?lab&gl2&fullrender",
  );
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  for (const button of ["暫停", "存檔", "八景園", "全園"]) await tap(button);
  const snapshot = await p.evaluate(() => lab.world());
  const reports = [];
  for (const [name, id] of [
    ["park", 0],
    ["koi", 1],
    ["sail", 32],
  ]) {
    if (id) await p.evaluate((id) => lab.v.focus(id), id);
    await p.waitForFunction(
      (id) =>
        lab.v.scene.isReady() &&
        (!id ||
          lab.v.scene.transformNodes.some(
            (m) =>
              m.name === "actor" &&
              m.metadata.id === id &&
              m.metadata.lod === "",
          )),
      id,
    );
    const report = await p.evaluate(async () => {
      const { scene, engine, cam } = lab.v;
      lab.frames.length = 0;
      let draws = 0,
        initial = 0;
      const start = scene.onBeforeRenderObservable.add(() => {
        initial = engine._drawCalls.current;
      });
      const end = scene.onAfterRenderObservable.add(() => {
        draws = engine._drawCalls.current - initial;
      });
      while (lab.frames.length < 18) await new Promise(requestAnimationFrame);
      const times = lab.frames.slice(5, 18).sort((a, b) => a - b);
      scene.onBeforeRenderObservable.remove(start);
      scene.onAfterRenderObservable.remove(end);
      const groups = {};
      const meshes = scene.getActiveMeshes();
      for (let i = 0; i < meshes.length; i++) {
        const m = meshes.data[i];
        const name = m.skeleton
          ? "animal"
          : m.name.startsWith("visitor-")
            ? "visitor"
            : m.name;
        groups[name] =
          (groups[name] ?? 0) +
          (m.subMeshes?.reduce((n, s) => n + s.indexCount, 0) ??
            m.getTotalIndices()) /
            3;
      }
      return {
        tick: lab.world().time,
        size: [engine.getRenderWidth(), engine.getRenderHeight()],
        radius: cam.radius,
        draws,
        tri: scene.getActiveIndices() / 3,
        ms: times[6],
        times,
        active: meshes.length,
        groups: Object.entries(groups)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 16),
      };
    });
    reports.push({ name, ...report });
    console.log(name, JSON.stringify(report));
    await p.screenshot({ path: out + "/" + name + ".png" });
    assert.deepEqual(await p.evaluate(() => lab.world()), snapshot);
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    out + "/report.json",
    JSON.stringify(reports, null, 2) + "\n",
  );
} finally {
  await b.close();
}
