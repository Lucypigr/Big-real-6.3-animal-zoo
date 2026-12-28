import { chromium } from "playwright";
import { demo, tick } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const steps = Number(process.env.SUBSTEPS || 1);
const species = process.env.SAIL ? "異齒龍" : "灣鱷";
assert.ok([1, 2, 3].includes(steps));
fs.mkdirSync(process.env.OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 800, height: 500 },
    hasTouch: true,
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 4);
  await page.tap("#pause");
  const w = demo(species);
  w.open = false;
  w.animals.length = 1;
  const a = w.animals[0];
  Object.assign(a, { p: 82, path: [81, 96], action: "覓食", t: 0 });
  const frames = [];
  for (let i = 0; i <= 112; i++) {
    frames.push({ time: w.time, animal: structuredClone(a) });
    tick(w);
  }
  await page.evaluate(
    (w) => {
      const { v } = lab;
      Object.assign(lab.world(), w);
      v.reset();
      v.focus(1);
      v.cam.radius = 4.25;
      v.cam.beta = 0.95;
      v.cam.alpha = -1.05;
    },
    Object.assign(demo(species), { animals: [frames[0].animal], open: false }),
  );
  await page.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (n) => n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "",
    ),
  );
  await page.waitForTimeout(1600);
  await page.evaluate((steps) => {
    const { v } = lab;
    v.engine.stopRenderLoop();
    v.engine.getDeltaTime = () => 100 / steps;
    v.reset();
    v.focus(1);
    v.cam.radius = 4.25;
    v.cam.beta = 0.95;
    v.cam.alpha = -1.05;
    v.draw(0, 0);
  }, steps);
  const samples = [];
  for (const { time, animal } of frames)
    for (let j = 0; j < steps; j++) {
      const fraction = j / steps;
      const result = await page.evaluate(
        ({ time, animal, fraction, film }) => {
          const { v } = lab;
          const w = lab.world();
          w.time = time;
          w.animals[0] = animal;
          v.draw(1, fraction);
          const root = v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === 1,
          );
          const mesh = root.getChildMeshes().find((m) => m.skeleton);
          const pts = {};
          for (const bone of mesh.skeleton.bones) {
            const node = bone.getTransformNode();
            if (!node) continue;
            pts[bone.name] = node
              .computeWorldMatrix(true)
              .getTranslation()
              .asArray();
          }
          let pausedDrift = 0;
          if (!fraction && [41, 74].includes(time)) {
            for (let n = 0; n < 3; n++) v.draw(0, 0);
            for (const bone of mesh.skeleton.bones) {
              const p = bone
                .getTransformNode()
                .computeWorldMatrix(true)
                .getTranslation()
                .asArray();
              pausedDrift = Math.max(
                pausedDrift,
                Math.hypot(...p.map((x, i) => x - pts[bone.name][i])),
              );
            }
          }
          return {
            image: film
              ? v.engine
                  .getRenderingCanvas()
                  .toDataURL("image/jpeg", 0.94)
                  .split(",")[1]
              : undefined,
            pausedDrift,
            p: root.position.asArray(),
            yaw: root.rotation.y,
            pts,
            act: animal.action,
            t: animal.t,
            cell: animal.p,
          };
        },
        { time, animal, fraction, film: !!process.env.FILM },
      );
      if (result.image) {
        fs.writeFileSync(
          process.env.OUT +
            "/frame" +
            String(samples.length).padStart(4, "0") +
            ".jpg",
          Buffer.from(result.image, "base64"),
        );
        delete result.image;
      }
      samples.push(result);
      if (j) continue;
      if (
        [
          0, 4, 14, 34, 36, 38, 40, 42, 45, 50, 70, 73, 75, 83, 95, 110,
        ].includes(time)
      ) {
        await page.screenshot({
          path: process.env.OUT + "/s" + String(time).padStart(3, "0") + ".jpg",
        });
      }
    }
  fs.writeFileSync(process.env.OUT + "/samples.json", JSON.stringify(samples));
  console.log(
    Object.keys(samples[0].pts),
    samples[14].pts.head,
    samples[14].p,
    samples[14].yaw,
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
