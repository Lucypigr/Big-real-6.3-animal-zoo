import { audience, notice } from "../src/attention.ts";
import { x, z } from "../src/world.ts";
import { center } from "../src/terrain.ts";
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
    viewport: { width: 832, height: 496 },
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
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(c.asset))
      continue;
    const w = demo(s);
    let best = 0,
      chosen;
    for (let k = 0; k < 2400; k++) {
      tick(w);
      const { watchers } = audience(w);
      for (const a of w.animals) {
        const g = watchers.get(a.id);
        if (!g) continue;
        const q = a.path[0] ?? a.p,
          prev = a.path.length ? a.p : (a.arrivalFrom ?? a.p);
        const yaw =
          q === prev ? 0 : Math.atan2(z(prev) - z(q), x(q) - x(prev)) + Math.PI;
        const pos = (f) => center(f(a.p)) * (1 - a.t) + center(f(q)) * a.t;
        const r = notice(w, a, g, { x: pos(x), z: pos(z), y: 0 }, yaw, 0);
        if (r && Math.abs(r.turn) > best) {
          best = Math.abs(r.turn);
          chosen = {
            w: structuredClone(w),
            id: a.id,
            tile: g.p,
          };
        }
      }
    }
    assert.ok(chosen);
    const { id, tile } = chosen;
    const control = structuredClone(chosen.w);
    control.land[tile].service = 0; // Counterfactual, same pose before acknowledgment.
    const samples = [control, structuredClone(chosen.w)];
    for (let k = 1; k <= 18; k++) {
      tick(chosen.w);
      if (k % 6 === 0) samples.push(structuredClone(chosen.w));
    }
    const shots = await p.evaluate(
      async ({ samples, c, id }) => {
        const v = lab.v;
        const apply = (w) => Object.assign(lab.world(), w);
        apply(samples[0]);
        v.reset();
        v.focus(id, 0, true);
        function draw() {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        }
        const actor = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === id,
          );
        const ready = async () => {
          for (let r = 0; r < 120; r++) {
            draw();
            if (actor()?.metadata.lod === "" && v.scene.isReady()) return;
            await new Promise((resolve) => setTimeout(resolve, 60));
          }
          throw Error("rig not ready");
        };
        await ready();
        const bird = c.domain === "飛行",
          fish = c.domain === "水生";
        v.cam.alpha = Math.PI - actor().rotation.y + (bird ? -2.13 : 1.38);
        if (!fish) v.cam.radius *= bird ? 0.86 : 0.74;
        const result = [];
        for (const w of samples) {
          apply(w);
          if (w === samples[1]) {
            const alpha = v.cam.alpha,
              radius = v.cam.radius;
            v.reset();
            v.focus(id, 0, true);
            v.cam.alpha = alpha;
            v.cam.radius = radius;
          }
          await ready();
          draw();
          const body = actor()
            .getChildMeshes()
            .find((m) => m.skeleton);
          const joint = (name) =>
            body.skeleton.bones
              .find((b) => b.name === name)
              .getTransformNode()
              .computeWorldMatrix(true)
              .getTranslation()
              .asArray();
          const head = joint("head");
          const rot = () =>
            body.skeleton.bones
              .find((b) => b.name === "head")
              .getTransformNode()
              .rotationQuaternion.asArray();
          const rotation = rot();
          const shot = v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.96)
            .split(",")[1];
          draw();
          const drift = Math.hypot(...joint("head").map((n, i) => n - head[i]));
          if (JSON.stringify(w) !== JSON.stringify(lab.world()))
            throw Error("world mutation");
          result.push({
            shot,
            head,
            drift,
            rotation,
            repeat: rot(),
          });
        }
        return result;
      },
      { samples, c, id },
    );
    const angle = (x, y) =>
      2 *
      Math.acos(Math.min(1, Math.abs(x.reduce((v, a, i) => v + a * y[i], 0))));
    const change = angle(shots[0].rotation, shots[1].rotation);
    console.log(
      c.asset,
      samples[1].time,
      id,
      change,
      shots.map((t) => t.drift),
    );
    assert.ok(change > 0.035);
    for (const t of shots) assert.ok(angle(t.rotation, t.repeat) < 0.002);
    shots.forEach(({ shot }, i) =>
      fs.writeFileSync(
        out + "/" + c.asset + i + ".jpg",
        Buffer.from(shot, "base64"),
      ),
    );

    assert.ok(shots.every((s) => s.drift < 0.0001));
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
