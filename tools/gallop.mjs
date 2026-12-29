import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick, fresh } from "../src/world.ts";
import { boundaryPark } from "../src/partition.ts";
const out = process.env.OUT || "/tmp/gallop";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 640, height: 380 },
    hasTouch: true,
  });
  p.setDefaultTimeout(120000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await p.tap("#pause");
  const park = boundaryPark(fresh(), process.env.SPECIES || "獵豹").world;
  while (park.time < 26) tick(park);
  await p.evaluate((w) => {
    Object.assign(lab.world(), w);
    lab.v.reset();
    lab.v.focus(1);
    const cam = lab.v.cam;
    cam.radius = 3.35;
    cam.alpha = -1.45;
    cam.beta = 1.34;
  }, park);
  await p.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (n) =>
        n.name === "actor" &&
        n.metadata?.id === 1 &&
        n.metadata.lod === "" &&
        n.getChildMeshes().some((m) => m.skeleton),
    ),
  );
  await p.evaluate(() => {
    const { v } = lab;
    v.engine.stopRenderLoop();
    v.engine.getDeltaTime = () => 50;
    v.reset();
    v.focus(1);
    v.cam.alpha = -1.45;
    v.cam.beta = 1.34;
    v.cam.radius = 3.35;
    v.draw(0, 0);
  });
  const rows = [];
  while (park.time < 51) {
    for (const fraction of [0, 0.5]) {
      const { jpg, ...row } = await p.evaluate(
        ({ w, fraction }) => {
          const { v } = lab;
          Object.assign(lab.world(), w);
          v.draw(1, fraction);
          const root = v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === 1,
          );
          const mesh = root.getChildMeshes().find((m) => m.skeleton);
          const point = (name) =>
            mesh.skeleton.bones
              .find((b) => b.name === name)
              .getTransformNode()
              .computeWorldMatrix(true)
              .getTranslation()
              .asArray();
          const paws = ["front", "back"].flatMap((leg) =>
            ["l", "r"].map((side) => point(leg + "_leg_tip_" + side)),
          );
          return {
            time: w.time + fraction,
            action: w.animals[0].action,
            root: root.position.asArray(),
            phase: v.motion().find((a) => a.id === 1)?.phase,
            paws,
            hips: point("hips"),
            jpg: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.94)
              .split(",")[1],
          };
        },
        { w: park, fraction },
      );
      fs.writeFileSync(
        out + "/frame" + String(rows.length).padStart(3, "0") + ".jpg",
        Buffer.from(jpg, "base64"),
      );
      rows.push(row);
    }
    tick(park);
  }
  fs.writeFileSync(out + "/tracks.json", JSON.stringify(rows));
  assert.deepEqual(errors, []);
  console.log("PASS", rows.length);
} finally {
  await browser.close();
}
