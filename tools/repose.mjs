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
    const w = demo(s),
      a = w.animals[0];
    while (w.time < 6000 && a.action !== "休息") tick(w);
    assert.equal(a.action, "休息");
    const start = w.time;
    const samples = [];
    for (let k = 0; k <= 70; k++) {
      if (k) tick(w);
      if ([0, 6, 20, 64, 70].includes(k)) samples.push(structuredClone(w));
    }
    const shots = await p.evaluate(
      async ({ samples, c }) => {
        const v = lab.v;
        const apply = (w) => Object.assign(lab.world(), w);
        apply(samples[0]);
        v.reset();
        v.focus(1, 0, true);
        function draw() {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        }
        const actor = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === 1,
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
          const lids = actor()
            .getChildMeshes()
            .find((m) => m.name === "eyelids");
          const head = joint("head");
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
            closed: !!lids?.isEnabled(),
            foot: bird ? joint("Foot_L") : null,
          });
        }
        return result;
      },
      { samples, c },
    );
    console.log(
      c.asset,
      start,
      shots.map((x) => +x.closed).join(""),
      shots.map((x) => x.drift.toFixed(5)).join(","),
    );
    shots.forEach(({ shot }, i) =>
      fs.writeFileSync(
        out + "/" + c.asset + i + ".jpg",
        Buffer.from(shot, "base64"),
      ),
    );
    assert.equal(shots[2].closed, c.domain !== "水生");
    assert.ok(shots.every((s) => s.drift < 0.0001));
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
