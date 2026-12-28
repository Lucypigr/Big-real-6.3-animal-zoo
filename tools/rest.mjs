import { chromium } from "playwright";
import { demo, tick } from "../src/world.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 768, height: 432 },
  });
  page.setDefaultTimeout(90000);
  const errors = [],
    results = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length >= 5);
  await page.tap("#pause");
  await page.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.engine.getDeltaTime = () => 100;
  });
  for (const [species, type, start, alpha, beta] of [
    ["異齒龍", "草地", 957, 0.15, 1.38],
    ["灣鱷", "草地", 3911, -1.2, 1.35],
    ["灣鱷", "池塘", 1788, 0.25, 1.05],
    ["錦鯉", "池塘", 667, -1.52, 0.75],
    ["異齒龍", "互動", 328, -1.55, 0.82],
    ["灣鱷", "互動", 402, -1.6, 0.82],
    ["錦鯉", "互動", 298, -1.56, 0.72],
  ]) {
    const w = demo(species),
      a = w.animals[0],
      social = type === "互動",
      fish = species === "錦鯉";
    while (w.time < start) tick(w);
    if (social) assert.equal(a.contact?.since, w.time);
    else {
      assert.equal(a.action, "休息");
      assert.equal(a.timer, 70);
      assert.equal(w.land[a.p].type, type);
    }
    const name = species + type;
    await page.evaluate(
      ({ w, alpha, beta, social, fish }) => {
        const { v } = lab;
        Object.assign(lab.world(), w);
        v.reset();
        v.quality(1);
        v.focus(1);
        v.cam.alpha = alpha;
        v.cam.beta = beta;
        v.cam.radius = fish ? 1.38 : social ? 4.3 : 3.75;
      },
      { w, alpha, beta, social, fish },
    );
    await page.waitForFunction(() => {
      const { v } = lab;
      v.draw(1, 0);
      return v.scene.transformNodes.some(
        (n) =>
          n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "",
      );
    });
    await page.waitForTimeout(500);
    const trace = [];
    const end = social ? 30 : 70;
    for (let i = 0; i <= end; i++) {
      if (i) tick(w);
      if (
        process.env.QUICK &&
        ![0, 5, 10, 14, 21, 28, 30, 35, 56, 65, 70].includes(i)
      )
        continue;
      const { image, ...row } = await page.evaluate(
        ({ w, fish }) => {
          const { v } = lab;
          Object.assign(lab.world(), w);
          v.engine.beginFrame();
          v.draw(1, 0);
          v.engine.endFrame();
          const root = v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === 1,
          );
          const mesh = root.getChildMeshes().find((m) => m.skeleton);
          const V = root.position.constructor;
          const joint = (name) =>
            mesh.skeleton.bones
              .find((b) => b.name === name)
              .getTransformNode()
              .computeWorldMatrix(true)
              .getTranslation();
          const pts = mesh.getPositionData(true),
            world = mesh.getWorldMatrix();
          const base = mesh.getVerticesData("position");
          // glTF uses X along the spine, Y up. Restrict the pad sample
          // to the heel behind the digits and claws to beyond the pad.
          const pad = Array(4).fill(Infinity),
            claws = Array(4).fill(Infinity);
          let min = Infinity,
            max = -Infinity,
            chin = Infinity;
          for (let k = 0; k < pts.length; k += 3) {
            const p = V.TransformCoordinates(V.FromArray(pts, k), world);
            if (!fish && Math.abs(base[k + 2]) > 0.29 && base[k + 1] < 0.015) {
              const front = base[k] > 0;
              const dx = base[k] - (front ? 0.438 : -0.63);
              const foot = (front ? 2 : 0) + (base[k + 2] > 0 ? 1 : 0);
              if (dx < 0.034) pad[foot] = Math.min(pad[foot], p.y);
              if (dx > 0.15) claws[foot] = Math.min(claws[foot], p.y);
            }
            min = Math.min(min, p.y);
            max = Math.max(max, p.y);
            if (base[k] > (fish ? 0.31 : 1.48)) chin = Math.min(chin, p.y);
          }
          const feet = fish
            ? []
            : mesh.skeleton.bones
                .filter((b) => b.name.endsWith("Foot"))
                .map((b) => joint(b.name).y);
          const forward = joint(fish ? "jaw" : "mandible").subtract(
            joint("head"),
          );
          const delta =
            Math.atan2(-forward.z, forward.x) + Math.PI - root.rotation.y;
          const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
          return {
            pad,
            claws,
            min,
            max,
            chin,
            turn,
            feet,
            rootY: root.position.y,
            image: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.94)
              .split(",")[1],
          };
        },
        { w, fish },
      );
      trace.push({ i, ...row, energy: a.energy, peer: a.contact?.peer });
      fs.writeFileSync(
        out + "/" + name + String(i).padStart(2, "0") + ".jpg",
        Buffer.from(image, "base64"),
      );
    }
    assert.deepEqual(await page.evaluate(() => lab.world()), w);
    const peak = (f) => Math.max(...trace.map(f)),
      low = (f) => Math.min(...trace.map(f));
    const result = {
      name,
      start,
      count: trace.length,
      min: low((q) => q.min),
      max: peak((q) => q.max),
      dip: trace[0].chin - low((q) => q.chin),
      drop: trace[0].rootY - low((q) => q.rootY),
      swing: peak((q) => Math.abs(q.turn)),
      ankle:
        type !== "草地"
          ? null
          : peak((q) => Math.max(0, ...q.feet.map((y) => Math.abs(y - 0.052)))),
    };
    if (type === "草地" || (social && species === "異齒龍")) {
      for (const region of ["pad", "claws"]) {
        const bottom = low((q) => Math.min(...q[region])),
          top = peak((q) => Math.max(...q[region]));
        result[region] = [bottom, top];
        console.log(name, region, bottom, top);
        assert(bottom >= 0 && top < 0.001);
      }
    }
    console.log(result);
    if (social) {
      if (species === "異齒龍") assert(result.min >= 0);
      assert.equal(a.memory?.at, start + 9);
      assert.equal(a.memory.count, 1);
      assert(result.swing > (fish ? 0.12 : 0.45));
    } else {
      assert(trace[0].energy < 20);
      assert(trace.every((r, i) => !i || r.energy > trace[i - 1].energy));
      assert.equal(trace.at(-1).energy, 100);
      if (type === "草地") {
        assert(result.min >= 0);
        assert(result.dip > 0.14 && result.drop > 0.035);
        assert(result.ankle < 0.001);
        assert.equal(trace.at(-1).rootY, trace[0].rootY);
      } else if (fish)
        assert(result.min > -1.29 && result.max < 0.047 && result.drop > 0.35);
      else assert(low((q) => q.max) > 0.047 && result.drop > 0.02);
    }
    results.push(result);
    fs.writeFileSync(out + "/" + name + ".json", JSON.stringify(trace));
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(out + "/report.json", JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
