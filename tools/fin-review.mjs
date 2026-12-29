import { isPercid } from "../src/school.ts";
// Capture the same player-facing poses from real simulation ticks across the family.
import { chromium } from "playwright";
import { demo, catalog, tick } from "../src/world.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT;
const compare = process.env.COMPARE === "1";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({
    viewport: { width: 780, height: 430 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(
    (process.env.URL || "http://127.0.0.1:3000") +
      "/?lab&gl2" +
      (process.env.FULL ? "&fullrender" : ""),
  );
  await page.waitForFunction(() => window.lab?.frames.length > 3, null, {
    timeout: 90000,
  });
  await page.tap("#pause");
  await page.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  for (const [s, c] of Object.entries(catalog)) {
    if (c.domain !== "水生") continue;
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(c.asset))
      continue;
    for (const young of compare ? [false] : [false, true]) {
      const w = demo(s, young),
        a = w.animals[0];
      const states = [];
      do {
        if (
          [0, 1, 8, 22].includes(w.time) ||
          (a.action === "進食" && [35, 21].includes(a.timer))
        )
          states.push(structuredClone(w));
        tick(w);
      } while (states.length < 6 && w.time < 130);
      assert.equal(states.length, 6);
      const frames = await page.evaluate(
        async ({ states, c, young, compare }) => {
          const { v } = lab;
          Object.assign(lab.world(), states[0]);
          v.reset();
          v.focus(1);
          const actor = () =>
            v.scene.transformNodes.find(
              (n) => n.name === "actor" && n.metadata.id === 1,
            );
          const draw = () => {
            v.engine.beginFrame();
            v.draw(0, 0);
            v.engine.endFrame();
          };
          v.cam.beta = 1.04;
          v.cam.radius = c.length * (young ? 0.48 : 0.91);
          for (let i = 0; i < 150; i++) {
            draw();
            if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
            await new Promise((r) => setTimeout(r, 55));
          }
          if (actor()?.metadata.lod !== "" || !v.scene.isReady())
            throw Error("missing near model");
          const result = [];
          for (const [step, w] of states.entries()) {
            Object.assign(lab.world(), w);
            draw();
            // Establish the change of clip before sampling the blended pose.
            if (step === 1 || step === 4) continue;
            const subject = actor();
            v.cam.alpha = Math.PI - subject.rotation.y + 1.42;
            draw();
            if (compare && !step) {
              const canvas = v.engine.getRenderingCanvas();
              const gl = canvas.getContext("webgl2");
              const snaps = [];
              for (const mode of [0, 1]) {
                v.quality(mode);
                draw();
                snaps.push({
                  width: canvas.width,
                  aa: gl.getContextAttributes().antialias,
                  shot: canvas.toDataURL("image/png").split(",")[1],
                });
              }
              return snaps;
            }
            const mesh = subject.getChildMeshes().find((m) => m.skeleton);
            const fins = mesh.skeleton.bones.filter((b) =>
              b.name.startsWith("dorsal_"),
            );
            const fin = fins
              .find((b) => b.name === "dorsal_3")
              ?.getTransformNode();
            const rear = mesh.skeleton.bones.filter((b) =>
              b.name.startsWith("soft_"),
            );
            const hinge = rear
              .find((b) => b.name === "soft_3")
              ?.getTransformNode();
            result.push({
              rays: rear.length,
              rearScale: hinge?.scaling.y,
              rearAngle: hinge?.rotationQuaternion.asArray(),
              bones: fins.length,
              scale: fin?.scaling.y,
              angle: fin?.rotationQuaternion.asArray(),
              shot: v.engine
                .getRenderingCanvas()
                .toDataURL("image/jpeg", 0.95)
                .split(",")[1],
            });
          }
          return result;
        },
        { states, c, young, compare },
      );
      if (compare) {
        assert.ok(frames[0].width < frames[1].width);
        frames.forEach(({ shot, width, aa }, i) => {
          console.log(c.asset, i, width, aa);
          fs.writeFileSync(
            out + "/" + c.asset + i + ".png",
            Buffer.from(shot, "base64"),
          );
        });
        continue;
      }
      for (const f of frames) {
        assert.equal(f.bones, 7, s);
        assert.equal(f.rays, isPercid(s) ? 7 : 0, s);
        if (isPercid(s)) {
          assert.ok(
            young
              ? f.rearScale < 0.95 && f.rearScale > f.scale
              : Math.abs(f.rearScale - 1) < 0.001,
            s,
          );
          assert.notDeepEqual(f.angle, f.rearAngle, s);
        }
        assert.ok(
          young ? f.scale < 0.95 : Math.abs(f.scale - 1) < 0.001,
          s + " juvenile dorsal height",
        );
      }
      assert.notDeepEqual(frames[0].angle, frames[2].angle, s + " active fin");
      assert.notDeepEqual(frames[2].angle, frames[3].angle, s + " feeding fin");
      if (isPercid(s))
        assert.notDeepEqual(
          frames[2].rearAngle,
          frames[3].rearAngle,
          s + " soft fin",
        );
      const key = c.asset + (young ? "-young" : "");
      frames.forEach(({ shot }, i) =>
        fs.writeFileSync(
          out + "/" + key + i + ".jpg",
          Buffer.from(shot, "base64"),
        ),
      );
      console.log(
        key,
        frames.map((f) => [f.bones, f.scale, f.angle?.[0]]),
      );
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
