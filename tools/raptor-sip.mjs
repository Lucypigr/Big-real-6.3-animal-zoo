import { chromium } from "playwright";
import { demo, catalog, tick } from "../src/world.ts";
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
    viewport: { width: 692, height: 394 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 240));
  });
  p.setDefaultTimeout(80000);
  await p.goto((process.env.URL || "http://localhost:4173") + "/?gl2&lab");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await p.tap("#pause");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  for (const [s, c] of Object.entries(catalog)) {
    if (c.domain !== "飛行") continue;
    for (const young of [false, true]) {
      const w = demo(s, young),
        a = w.animals[0];
      while (w.time < 1000 && a.action !== "飲水") tick(w);
      assert.equal(a.action, "飲水");
      const name = c.asset + (young ? "-young" : "");
      const times = [0, 8, 11, 14, 16, 19, 22, 27];
      const states = [];
      for (let i = 0; i <= 35; i++) {
        if (times.includes(i)) states.push(structuredClone(w));
        tick(w);
      }
      const rows = await p.evaluate(
        async ({ states, c }) => {
          const v = lab.v;
          const apply = (w) => Object.assign(lab.world(), w);
          const actor = () =>
            v.scene.transformNodes.find(
              (n) => n.name === "actor" && n.metadata.id === 1,
            );
          function draw() {
            v.engine.beginFrame();
            v.draw(0, 0);
            v.engine.endFrame();
          }
          apply(states[0]);
          v.reset();
          v.focus(1, 0, true);
          for (let i = 0; i < 100; i++) {
            draw();
            if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
            await new Promise((r) => setTimeout(r, 60));
          }
          v.cam.alpha = 0.25;
          v.cam.beta = 1.32;
          v.cam.radius *= 1.25;
          const V = actor().position.constructor;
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
          const water = height("pondSurface");
          const result = [];
          for (const w of states) {
            apply(w);
            draw();
            const root = actor(),
              m = root.getChildMeshes().find((o) => o.skeleton);
            const trans = m.getWorldMatrix(),
              pts = m.getPositionData(true, true),
              base = m.getVerticesData("position");
            const tray = v.position(w.animals[0].p);
            let low = 10,
              at,
              feet = 10,
              extent = 0;
            for (let j = 0; j < pts.length; j += 3) {
              const q = V.TransformCoordinates(
                V.FromArray(pts, j),
                trans,
              ).subtract(tray);
              if (base[j] > (0.915 * c.span) / 3.5 && q.y < low) {
                low = q.y;
                at = q.asArray();
              }
              if (base[j + 1] < (0.04 * c.span) / 3.5) {
                feet = Math.min(feet, q.y);
                extent = Math.max(extent, Math.hypot(q.x, q.z));
              }
            }
            result.push({
              at,
              extent,
              feet,
              immersion: water(V.FromArray(at).add(tray)) - low - tray.y,
              shot: v.engine
                .getRenderingCanvas()
                .toDataURL("image/jpeg", 0.96)
                .split(",")[1],
            });
          }
          return result;
        },
        { states, c },
      );
      rows.forEach(({ shot, ...row }, i) => {
        fs.writeFileSync(
          out + "/" + name + times[i] + ".jpg",
          Buffer.from(shot, "base64"),
        );
        console.log(
          name,
          times[i],
          JSON.stringify(row, (_, x) =>
            typeof x === "number" ? +x.toFixed(4) : x,
          ),
        );
      });
      for (const t of [8, 27]) {
        const row = rows[times.indexOf(t)];
        assert.ok(
          Math.abs(row.feet) < 0.015,
          name + " transition " + t + " " + row.feet,
        );
      }
      for (const t of [14, 16]) {
        const row = rows[times.indexOf(t)];
        assert.ok(
          row.feet > -0.015 && row.feet < 0.015 && row.extent < 1.5,
          name + " feet",
        );
        assert.ok(
          row.immersion >= 0 && row.immersion < 0.035,
          name + " beak " + row.immersion,
        );
      }
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
