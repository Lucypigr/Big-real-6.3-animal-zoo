import { chromium } from "playwright";
import { demo, catalog, tick, edit } from "../src/world.ts";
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
  for (const s of ["灣鱷", "異齒龍", "普氏野馬"]) {
    const c = catalog[s],
      w = demo(s),
      a = w.animals[0];
    w.open = false;
    w.animals.length = 1;
    assert.equal(edit(w, 81, "升高"), "");
    Object.assign(a, { path: [81, 80], action: "覓食", t: 0 });
    const samples = [];
    for (let t = 0; t < 100 && a.p !== 80; t++) {
      if ((a.p === 82 ? 0 : 1) + a.t >= samples.length / 6)
        samples.push(structuredClone(w));
      tick(w);
    }
    assert.equal(samples.length, 12);
    const shots = await p.evaluate(
      async ({ samples, c, focus }) => {
        const v = lab.v;
        const apply = (w) => Object.assign(lab.world(), w);
        apply(samples[0]);
        v.reset();
        v.focus(focus);
        function draw() {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        }
        const actor = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === focus,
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

        v.cam.alpha = -Math.PI / 2;
        v.cam.beta = 1.29;
        v.cam.radius = 4.5;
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

          const feet = (
            body.skeleton.bones.some((b) => b.name === "fore-1Foot")
              ? ["fore-1Foot", "fore1Foot", "hind-1Foot", "hind1Foot"]
              : [
                  "front_leg_leaf_l",
                  "front_leg_leaf_r",
                  "back_leg_leaf_l",
                  "back_leg_leaf_r",
                ]
          ).map(joint);
          result.push({
            tilt: actor().rotation.z,
            feet,
            shot: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.93)
              .split(",")[1],
          });
        }
        return result;
      },
      { samples, c, focus: 1 },
    );
    for (const [i, { shot }] of shots.entries())
      fs.writeFileSync(
        out + "/" + c.asset + "-" + String(i).padStart(2, "0") + ".jpg",
        Buffer.from(shot, "base64"),
      );
    const gaps = shots.flatMap(({ feet }) =>
      feet.map(
        ([x, y]) =>
          y - 0.52 * Math.max(0, Math.min(1, (2.25 - Math.abs(x + 3)) / 1.5)),
      ),
    );
    console.log(
      s,
      shots.map((r) => r.tilt.toFixed(2)).join(" "),
      Math.min(...gaps),
      Math.max(...gaps),
    );
    fs.writeFileSync(
      out + "/" + c.asset + ".json",
      JSON.stringify(shots.map(({ feet, tilt }) => ({ feet, tilt }))),
    );
    if (!process.env.BASELINE) {
      assert.ok(shots[3].tilt < -0.2 && shots[9].tilt > 0.2);
      // Include swing feet in the penetration check. At least one foot
      // should remain in support at every sampled walking pose.
      const datum = s === "普氏野馬" ? 0.014 : 0.052;
      assert.ok(Math.min(...gaps) >= datum - 0.01);
      for (let k = 0; k < gaps.length; k += 4)
        assert.ok(Math.min(...gaps.slice(k, k + 4)) <= datum + 0.03);
      assert.ok(Math.abs(shots[6].tilt) < 0.04);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
