// Compare skinned vertices against rendered triangles, independent of the
// procedural height formulas. Include approach and retreat, not just the sip.
import { chromium } from "playwright";
import { demo, tick, N } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 640, height: 360 },
  });
  const errors = [],
    summary = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 5);
  await page.tap("#pause");
  for (const dir of process.env.ONE ? [N] : [N, 1, -N, -1])
    for (const rise of [1, 0, -1]) {
      const w = demo("異齒龍");
      w.animals.length = 1;
      const a = w.animals[0];
      for (const t of w.land) if (t.type === "池塘") t.type = "草地";
      const water = w.land[a.p + dir];
      water.type = "池塘";
      water.h = rise;
      tick(w);
      assert.equal(a.action, "飲水");
      const frames = [];
      for (let i = 0; i < 30; i++) {
        frames.push(structuredClone(w));
        tick(w);
      }
      await page.evaluate(
        ({ w, dir }) => {
          const { v } = lab;
          v.engine.stopRenderLoop();
          v.engine.getDeltaTime = () => 100;
          Object.assign(lab.world(), w);
          v.reset();
          v.quality(1);
          const origin = v.position(w.animals[0].p);
          const target = v.position(w.animals[0].p + dir);
          const forward = target.subtract(origin);
          forward.y = 0;
          forward.normalize();
          v.cam.target.copyFrom(origin.add(forward.scale(1.73)));
          v.cam.target.y += 0.22 + target.y * 0.72;
          v.cam.alpha = Math.atan2(-forward.x, forward.z) + 0.09;
          v.cam.beta = target.y < 0 ? 1.13 : 1.43;
          v.cam.radius = 1.85;
        },
        { w: frames[0], dir },
      );
      await page.waitForFunction(() => {
        const { v } = lab;
        v.draw(0, 0);
        return v.scene.transformNodes.some(
          (n) =>
            n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "",
        );
      });
      const data = await page.evaluate((frames) => {
        const { v } = lab;
        const root = v.scene.transformNodes.find(
          (n) => n.name === "actor" && n.metadata.id === 1,
        );
        const mesh = root.getChildMeshes().find((m) => m.skeleton);
        const base = mesh.getVerticesData("position"),
          V = root.position.constructor;
        const height = (name) => {
          const surface = v.scene.meshes.find((m) => m.name === name);
          const pts = surface.getVerticesData("position"),
            tri = surface.getIndices(),
            world = surface.computeWorldMatrix(true);
          const vertices = Array.from({ length: pts.length / 3 }, (_, i) =>
            V.TransformCoordinates(V.FromArray(pts, i * 3), world),
          );
          const faces = [];
          for (let i = 0; i < tri.length; i += 3) {
            const a = vertices[tri[i]],
              b = vertices[tri[i + 1]],
              c = vertices[tri[i + 2]];
            const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
            if (Math.abs(d) > 1e-8)
              faces.push({
                a,
                b,
                c,
                d,
                x0: Math.min(a.x, b.x, c.x),
                x1: Math.max(a.x, b.x, c.x),
                z0: Math.min(a.z, b.z, c.z),
                z1: Math.max(a.z, b.z, c.z),
              });
          }
          return (p) => {
            for (const f of faces) {
              if (p.x < f.x0 || p.x > f.x1 || p.z < f.z0 || p.z > f.z1)
                continue;
              const { a, b, c, d } = f;
              const u =
                ((b.z - c.z) * (p.x - c.x) + (c.x - b.x) * (p.z - c.z)) / d;
              const t =
                ((c.z - a.z) * (p.x - c.x) + (a.x - c.x) * (p.z - c.z)) / d;
              if (u >= -1e-7 && t >= -1e-7 && u + t <= 1.0000001)
                return u * a.y + t * b.y + (1 - u - t) * c.y;
            }
            return -Infinity;
          };
        };
        const bank = height("gravel bank"),
          water = height("pondSurface");
        return frames.map((w, i) => {
          Object.assign(lab.world(), w);
          v.engine.beginFrame();
          v.draw(1, 0);
          v.engine.endFrame();
          const points = mesh.getPositionData(true),
            world = mesh.getWorldMatrix();
          let overlap = 0,
            immersion = 0;
          for (let j = 0; j < base.length; j += 3) {
            if (base[j] < 0.88) continue;
            const p = V.TransformCoordinates(V.FromArray(points, j), world);
            overlap = Math.max(overlap, bank(p) - p.y);
            if (base[j] > 1.596)
              immersion = Math.max(immersion, water(p) - p.y);
          }
          return {
            overlap,
            immersion,
            y: root.position.y,
            image: [0, 6, 13, 17, 24, 29].includes(i)
              ? v.engine
                  .getRenderingCanvas()
                  .toDataURL("image/jpeg", 0.94)
                  .split(",")[1]
              : null,
          };
        });
      }, frames);
      const tag = dir + "_" + rise;
      data.forEach(({ image }, i) => {
        if (image)
          fs.writeFileSync(
            out + "/" + tag + "_" + i + ".jpg",
            Buffer.from(image, "base64"),
          );
      });
      const row = {
        dir,
        rise,
        peakOverlap: Math.max(...data.map((f) => f.overlap)),
        penetratingFrames: data.filter((f) => f.overlap > 0.001).length,
        wetFrames: data.filter((f) => f.immersion > 0).length,
        peakImmersion: Math.max(...data.map((f) => f.immersion)),
        bodyLift: Math.max(...data.map((f) => Math.abs(f.y))),
      };
      console.log(JSON.stringify(row));
      summary.push(row);
    }
  fs.writeFileSync(out + "/report.json", JSON.stringify(summary, null, 2));
  assert.deepEqual(errors, []);
  for (const r of summary)
    assert(
      r.peakOverlap < 0.001 &&
        r.wetFrames >= 4 &&
        r.peakImmersion < 0.15 &&
        r.bodyLift < 0.001,
      JSON.stringify(r),
    );
} finally {
  await browser.close();
}
