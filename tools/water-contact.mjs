import { installSurfaceProbe } from "./surface-probe.mjs";
import { demo, catalog, tick } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/water-contact";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 700, height: 416 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(installSurfaceProbe);
  await page.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 4, null, {
    timeout: 90000,
  });
  await page.tap("#pause");
  await page.evaluate(() => lab.v.engine.stopRenderLoop());
  const report = {};
  for (const [s, c] of Object.entries(catalog)) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(c.asset))
      continue;
    const fish = c.domain === "水生",
      w = demo(s, !!process.env.YOUNG),
      a = w.animals[0];
    while (w.time < 1000 && a.action !== (fish ? "進食" : "飲水")) tick(w);
    assert.ok(w.time < 1000);
    const frames = [];
    w.animals.length = 1;
    for (let i = 0; i <= (fish ? 35 : 30); i++) {
      if ([0, 8, 11, 13, 14, 15, 16, 17, 18, 20, 23, 27, 30, 35].includes(i))
        frames.push({ i, w: structuredClone(w) });
      tick(w);
    }
    const result = await page.evaluate(
      async ({ frames, fish }) => {
        const { v } = lab;
        Object.assign(lab.world(), frames[0].w);
        v.reset();
        v.focus(1, 0, true);
        const draw = () => {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        };
        const actor = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === 1,
          );
        for (let i = 0; i < 100; i++) {
          draw();
          if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
          await new Promise((r) => setTimeout(r, 50));
        }
        const V = actor().position.constructor;
        const surface = window.surfaceProbe(v, V, "pondSurface");
        v.cam.beta = fish ? 0.65 : 1.1;
        const samples = [],
          shots = [];
        for (const { i, w } of frames) {
          Object.assign(lab.world(), w);
          draw();
          if (JSON.stringify(w) !== JSON.stringify(lab.world()))
            throw Error("render mutation");
          const mesh = v.scene.meshes.find(
            (m) => m.name === "sip" && m.isEnabled(),
          );
          if (mesh) {
            const pts = mesh.getVerticesData("position"),
              matrix = mesh.computeWorldMatrix(true);
            let max = 0,
              min = 1;
            for (let j = 0; j < pts.length; j += 3) {
              const vertex = V.TransformCoordinates(
                V.FromArray(pts, j),
                matrix,
              );
              const h = vertex.y - surface(vertex);
              min = Math.min(min, h);
              max = Math.max(max, h);
            }
            samples.push({
              i,
              min,
              max,
              opacity: mesh.visibility,
              width: mesh.scaling.x,
            });
          }
          if ([8, 15, 18, 27].includes(i))
            shots.push(
              v.engine
                .getRenderingCanvas()
                .toDataURL("image/jpeg", 0.94)
                .split(",")[1],
            );
        }
        return { samples, shots };
      },
      { frames, fish },
    );
    result.shots.forEach((shot, i) =>
      fs.writeFileSync(
        out + "/" + c.asset + i + ".jpg",
        Buffer.from(shot, "base64"),
      ),
    );
    report[s] = result.samples;
    console.log(
      s,
      result.samples.map((r) => r.i).join(","),
      Math.max(...result.samples.map((r) => r.max)),
    );
  }
  fs.writeFileSync(out + "/report.json", JSON.stringify(report, null, 2));
  assert.deepEqual(errors, []);
  for (const [s, rows] of Object.entries(report)) {
    assert.ok(rows.length > 0, s + " missing contact");
    assert.ok(
      rows.every((r) => r.min > 0.004 && r.max < 0.006 && r.i > 0 && r.i < 30),
      s + " surface drift",
    );
  }
} finally {
  await browser.close();
}
