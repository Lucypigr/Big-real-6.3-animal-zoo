import { chromium } from "playwright";
import { demo, catalog, tick } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
const flyers = Object.entries(catalog).filter(([, c]) => c.domain === "飛行");
const selected = process.env.ONLY?.split(",");
for (const asset of selected ?? [])
  assert.ok(
    flyers.some(([, c]) => c.asset === asset),
    "未知飛行模型 " + asset,
  );
fs.mkdirSync(out, { recursive: true });
const failures = [];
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
  for (const [s, c] of flyers) {
    if (selected && !selected.includes(c.asset)) continue;
    for (const young of [false, true]) {
      const w = demo(s, young),
        a = w.animals[0];
      while (w.time < 1000 && a.action !== "進食") tick(w);
      assert.equal(a.action, "進食");
      const name = c.asset + (young ? "-young" : "");
      const times = process.env.BASELINE
        ? [17]
        : [0, 10, 15, 17, 20, 24, 28, 31, 35];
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
          v.cam.alpha = 1.17;
          v.cam.beta = 1.15;
          v.cam.radius *= 1.25;
          const result = [];
          for (const w of states) {
            apply(w);
            draw();
            const root = actor(),
              m = root.getChildMeshes().find((o) => o.skeleton);
            const V = root.position.constructor,
              trans = m.getWorldMatrix(),
              pts = m.getPositionData(true, true),
              base = m.getVerticesData("position");
            const tray = v.position(w.animals[0].p);
            const food = v.scene.meshes.find(
              (o) =>
                o.name === "bite" &&
                o.isEnabled() &&
                o.metadata?.recipient === 1,
            );
            let extent = 0;
            let low = 10,
              dist = 10,
              feet = 10,
              at;
            for (let j = 0; j < pts.length; j += 3) {
              const q = V.TransformCoordinates(
                V.FromArray(pts, j),
                trans,
              ).subtract(tray);
              if (base[j] > (0.915 * c.span) / 3.5) {
                if (q.y < low) {
                  low = q.y;
                  at = q.asArray();
                }
                if (food)
                  dist = Math.min(
                    dist,
                    V.Distance(q, food.position.subtract(tray)),
                  );
              }
              if (base[j + 1] < (0.04 * c.span) / 3.5) {
                feet = Math.min(feet, q.y);
                extent = Math.max(extent, Math.abs(q.x), Math.abs(q.z));
              }
            }
            if (JSON.stringify(w) !== JSON.stringify(lab.world()))
              throw Error("world mutation");
            result.push({
              at,
              extent,
              dist,
              feet,
              bottom:
                food &&
                (() => {
                  const pts = food.getVerticesData("position");
                  const matrix = food.computeWorldMatrix(true);
                  let low = Infinity;
                  for (let i = 0; i < pts.length; i += 3)
                    low = Math.min(
                      low,
                      V.TransformCoordinates(V.FromArray(pts, i), matrix).y,
                    );
                  return low - tray.y;
                })(),
              food: food?.position.subtract(tray).asArray(),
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
      if (!process.env.BASELINE)
        try {
          const at = (t) => rows[times.indexOf(t)];
          assert.ok(!at(31).food && !at(35).food);
          assert.deepEqual(at(0).food, at(15).food);
          assert.ok(
            rows.every((r) => !r.food || r.bottom >= 0.0839),
            "餌魚穿入木板",
          );
          assert.ok(at(17).dist < 0.022);
          assert.ok(at(20).dist < 0.012 && at(24).dist < 0.012);
          assert.ok(at(24).food[1] > at(17).food[1] + 0.12);
          assert.ok(rows.every((r) => r.extent < 0.935));
          assert.ok(rows.every((r) => r.feet > 0.083 && r.feet < 0.12));
        } catch (e) {
          failures.push(name + " " + e.message);
        }
    }
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(failures, []);
} finally {
  await b.close();
}
