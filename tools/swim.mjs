import { chromium } from "playwright";
import { demo, tick, catalog } from "../src/world.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 740, height: 420 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(90000);
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await p.tap("#pause");
  await p.evaluate(() => lab.v.engine.stopRenderLoop());
  for (const [species, profile] of Object.entries(catalog)) {
    if (profile.domain !== "水生") continue;
    const w = demo(species, process.env.YOUNG === "1"),
      a = w.animals[0];
    const frames = [];
    while (a.action !== "進食") {
      if ([2, 5, 8, 11, 14].includes(w.time)) frames.push(structuredClone(w));
      assert.ok(w.time < 100);
      tick(w);
    }
    assert.equal(a.mealSource, 80);
    for (let i = 0; i < 37; i++) {
      if ([1, 7, 14, 18, 24, 32, 36].includes(i))
        frames.push(structuredClone(w));
      tick(w);
    }
    const input = {
      frames,
      length: profile.length,
      face: process.env.FACE === "1",
    };
    const samples = await p.evaluate(async ({ frames, length, face }) => {
      const v = lab.v;
      Object.assign(lab.world(), frames[0]);
      v.reset();
      v.focus(1, 0, face);
      v.cam.alpha = -Math.PI / 2;
      if (!face) {
        v.cam.radius =
          frames[0].animals[0].rearedSince === 0 ? length * 0.65 : 1.15;
        v.cam.beta = 1.15;
      }
      const draw = (rate) => {
        v.engine.beginFrame();
        v.draw(rate, 0);
        v.engine.endFrame();
      };
      const actor = () =>
        v.scene.transformNodes.find(
          (n) => n.name === "actor" && n.metadata.id === 1,
        );
      for (let i = 0; i < 70; i++) {
        draw(0);
        if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
        await new Promise((r) => setTimeout(r, 60));
      }
      const photos = [];
      for (const state of frames) {
        Object.assign(lab.world(), state);
        draw(1);
        const root = actor(),
          mesh = root.getChildMeshes().find((m) => m.skeleton);
        if (root.metadata.lod !== "" || !mesh.material.isReady(mesh))
          throw Error("missing detail");
        const rot = (name) =>
          mesh.skeleton.bones
            .find((b) => b.name === name)
            .getTransformNode()
            .rotationQuaternion.asArray();
        let gap = null;
        if (
          state.animals[0].action === "進食" &&
          state.animals[0].timer >= 10 &&
          state.animals[0].timer <= 25
        ) {
          const feed = v.scene.meshes.find(
            (m) =>
              m.name === "floating feed" &&
              m.isEnabled() &&
              m.metadata.recipient === root.metadata.id,
          );
          const bait = feed.getVerticesData("position");
          const transform = feed.computeWorldMatrix(true);
          let nearest = Infinity;
          for (let j = 0; j < bait.length; j += 3) {
            if (bait[j] > 0) throw Error("pellet behind lip");
            if (bait[j] === 0 && bait[j + 1] === 0 && bait[j + 2] === 0)
              continue;
            const V = root.position.constructor;
            const point = V.TransformCoordinates(
              V.FromArray(bait, j),
              transform,
            );
            nearest = Math.min(nearest, V.Distance(point, feed.position));
          }
          if (nearest > 0.012)
            throw Error("no pellet near the feeding anchor: " + nearest);
          const vertices = mesh.getPositionData(true, true);
          const original = mesh.getVerticesData("position");
          const V = root.position.constructor;
          const world = mesh.computeWorldMatrix(true);
          gap = Infinity;
          for (let j = 0; j < vertices.length; j += 3) {
            if (original[j] < (0.33 * length) / 0.789) continue;
            const point = V.TransformCoordinates(
              V.FromArray(vertices, j),
              world,
            );
            gap = Math.min(gap, V.Distance(point, feed.position));
          }
        }
        photos.push({
          gap,
          height: root.position.y,
          fan: rot("fan"),
          jaw: rot("jaw"),
          fin: rot("pectoral1"),
          photo: v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.94)
            .split(",")[1],
        });
        if (JSON.stringify(state) !== JSON.stringify(lab.world()))
          throw Error("render changed state");
      }
      return photos;
    }, input);
    const travel = (key, part) =>
      Math.max(
        ...part.map(
          (row) =>
            2 *
            Math.acos(
              Math.min(
                1,
                Math.abs(
                  row[key].reduce((s, v, i) => s + v * part[0][key][i], 0),
                ),
              ),
            ),
        ),
      );
    const fan = travel("fan", samples.slice(0, 5)),
      fin = travel("fin", samples.slice(0, 5)),
      // Full excursion across all bite samples, including the first-to-rest
      // comparison. A first sample midway through a bite is not a neutral pose.
      bites = samples.slice(7, -1),
      jaw = Math.max(...bites.map((_, i) => travel("jaw", bites.slice(i))));
    const lift = samples[8].height - samples[0].height;
    const gaps = samples.map((s) => s.gap).filter((n) => n !== null);
    console.log(species, { fan, fin, jaw, lift, gaps });
    for (const [i, data] of samples.entries())
      fs.writeFileSync(
        out + "/" + profile.asset + String(i).padStart(2, "0") + ".jpg",
        Buffer.from(data.photo, "base64"),
      );
    assert.equal(gaps.length, 3);
    assert.ok(
      gaps.every((gap) => gap < 0.015),
      "feed misses mouth",
    );
    assert.ok(fan > 0.1 && fin > 0.1 && jaw > 0.08 && lift > 0.17);
    assert.ok(samples.at(-1).height < samples[8].height - 0.16);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
