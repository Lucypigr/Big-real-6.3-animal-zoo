import { soil } from "../src/terrain.ts";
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
    viewport: { width: 640, height: 382 },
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
  for (const s of process.env.EXTENDED
    ? ["非洲草原象", "長毛象", "亞洲黑熊", "洞熊", "馬扎爾龍", "阿馬加龍"]
    : ["亞洲象", "棕熊", "歐羅巴龍", "臺灣獼猴"]) {
    const c = catalog[s],
      w = demo(s),
      a = w.animals[0];
    w.open = false;
    w.animals.length = 1;
    if (w.land[80].type === "食臺") assert.equal(edit(w, 80, "拆除"), "");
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
        v.cam.radius = Math.max(3, Math.min(9, c.length * 1.34));
        const result = [];
        for (const w of samples) {
          apply(w);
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

          const feet = [
            "fore-1Foot",
            "fore1Foot",
            "hind-1Foot",
            "hind1Foot",
          ].map(joint);
          const xyz = body.getPositionData(true, true),
            m = body.getWorldMatrix().m;
          // Use skinned pad vertices only. The lowest part of a silhouette
          // can instead be a trunk, the tail tip, or an overlapping leg.
          const bones = new Map(
            body.skeleton.bones.map((b) => [b.getIndex(), b.name]),
          );
          const ids = body.getVerticesData("matricesIndices");
          const names = ["fore-1Foot", "fore1Foot", "hind-1Foot", "hind1Foot"];
          const bins = feet.map(() => new Map());
          for (let i = 0; i < xyz.length; i += 3) {
            const j = names.indexOf(bones.get(ids[(i / 3) * 4]));
            if (j < 0) continue;
            const at = (k) =>
              m[k] * xyz[i] +
              m[k + 4] * xyz[i + 1] +
              m[k + 8] * xyz[i + 2] +
              m[k + 12];
            const x = at(0),
              y = at(1),
              z = at(2);
            const key = Math.round(x * 200) + ":" + Math.round(z * 30);
            const prior = bins[j].get(key);
            if (!prior || prior[1] > y) bins[j].set(key, [x, y, z]);
          }
          const soles = bins.map((b) => [...b.values()]);
          result.push({
            tilt: actor().rotation.z,
            feet,
            soles,
            shot: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.9)
              .split(",")[1],
          });
        }
        return result;
      },
      { samples, c, focus: 1 },
    );
    const rows = shots.map(({ shot, feet, soles, tilt }, i) => {
      fs.writeFileSync(
        out + "/" + c.asset + "-" + i + ".jpg",
        Buffer.from(shot, "base64"),
      );
      const gaps = soles.map((points) =>
        Math.round(
          1000 * Math.min(...points.map(([x, y, z]) => y - soil(w.land, x, z))),
        ),
      );
      assert.ok(gaps.every(Number.isFinite));
      return { gaps, tilt, feet };
    });
    console.log(s, rows.map((r) => Math.min(...r.gaps)).join(" "));
    fs.writeFileSync(out + "/" + c.asset + ".json", JSON.stringify(rows));
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
