import { chromium } from "playwright";
import { demo, tick, catalog } from "../src/world.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 760, height: 428 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto((process.env.URL ?? "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3, null, {
    timeout: 90000,
  });
  await p.tap("#pause");
  await p.evaluate(() => lab.v.engine.stopRenderLoop());
  const report = [];
  for (const [name, times] of [
    ["灣鱷", [835, 847, 859, 865, 871, 877, 883, 889, 895, 901, 907, 913, 919]],
    [
      "異齒龍",
      [719, 731, 743, 755, 767, 779, 791, 803, 815, 827, 839, 851, 863],
    ],
    ["異齒龍", [1364, 1370, 1376, 1382, 1388, 1394, 1400]],
  ]) {
    const w = demo(name),
      frames = [];
    while (w.time < times.at(-1)) {
      tick(w);
      if (times.includes(w.time)) frames.push(structuredClone(w));
    }
    const rows = await p.evaluate(async (frames) => {
      const { v } = lab,
        world = lab.world();
      Object.assign(world, frames[0]);
      v.reset();
      v.focus(1, 2);
      const draw = () => {
        v.engine.beginFrame();
        v.draw(0, 0);
        v.engine.endFrame();
      };
      const actors = () =>
        [1, 2].map((id) =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === id,
          ),
        );
      for (let i = 0; i < 100; i++) {
        draw();
        if (
          actors().every((n) => n?.getChildMeshes().some((m) => m.skeleton)) &&
          v.scene.isReady()
        )
          break;
        await new Promise((r) => setTimeout(r, 85));
      }
      const results = [];
      for (const frame of frames) {
        Object.assign(world, frame);
        const before = JSON.stringify(world);
        draw();
        if (before !== JSON.stringify(world)) throw Error("mutated");
        const V = v.cam.target.constructor;
        // Shared 5 cm vertical columns with overlapping skin heights. A coarse
        // crossing indicator, not an exact triangle intersection test.
        const body = actors().map((root) => {
          const mesh = root.getChildMeshes().find((m) => m.skeleton),
            vertices = mesh.getPositionData(true),
            matrix = mesh.computeWorldMatrix(true);
          const bins = new Map();
          for (let j = 0; j < vertices.length; j += 3) {
            const pt = V.TransformCoordinates(V.FromArray(vertices, j), matrix);
            const key = Math.floor(pt.x * 20) * 4096 + Math.floor(pt.z * 20);
            const range = bins.get(key) ?? [Infinity, -Infinity];
            range[0] = Math.min(range[0], pt.y);
            range[1] = Math.max(range[1], pt.y);
            bins.set(key, range);
          }
          return bins;
        });
        let count = 0;
        for (const [key, [lo, hi]] of body[0]) {
          const other = body[1].get(key);
          if (other && Math.min(hi, other[1]) >= Math.max(lo, other[0]))
            count++;
        }
        results.push({
          tick: world.time,
          count,
          pose: actors().map((a) => [
            a.position.x,
            a.position.z,
            a.rotation.y,
            a.metadata.lod,
          ]),
          jpg: v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.94)
            .split(",")[1],
        });
      }
      return results;
    }, frames);
    for (const r of rows) {
      fs.writeFileSync(
        out + "/" + catalog[name].asset + r.tick + ".jpg",
        Buffer.from(r.jpg, "base64"),
      );
      delete r.jpg;
    }
    report.push({ name, rows });
    console.log(name, rows.map((r) => r.tick + ":" + r.count).join(" "));
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(out + "/report.json", JSON.stringify(report));
} finally {
  await b.close();
}
