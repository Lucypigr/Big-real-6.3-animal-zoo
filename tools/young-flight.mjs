import { chromium } from "playwright";
import { demo, tick, catalog } from "../src/world.ts";
import { flightProgress } from "../src/flight.ts";
import fs from "node:fs";
import assert from "node:assert/strict";

const out = process.env.OUT || "/tmp/young-flight";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 680, height: 380 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(70000);
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  await page.tap("#pause");
  await page.evaluate(() => lab.v.engine.stopRenderLoop());
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  const rows = [];
  for (const name of Object.keys(catalog).filter(
    (k) => catalog[k].domain === "飛行",
  )) {
    await tap("存檔");
    await tap("示範園含幼體");
    await tap(name + "園");
    await tap("追蹤");
    await page.waitForFunction((name) => {
      const v = lab.v;
      v.engine.beginFrame();
      v.draw(0, 0);
      v.engine.endFrame();
      return (
        lab.world().animals[0].species === name &&
        v.scene.isReady() &&
        v.scene.transformNodes.some(
          (m) =>
            m.name === "actor" && m.metadata.id === 1 && m.metadata.lod === "",
        )
      );
    }, name);
    const w = demo(name, true),
      a = w.animals[0];
    assert.equal(
      await page.evaluate(() => lab.world().animals[0].rearedSince),
      0,
    );
    while (!a.passage && w.time < 200) tick(w);
    assert.ok(a.passage);
    const samples = [];
    do {
      const phase = flightProgress(a, a.t);
      if (phase >= 0.48 && phase <= 0.71) {
        const snap = await page.evaluate((w) => {
          Object.assign(lab.world(), w);
          const v = lab.v;
          v.cam.alpha = -1.04;
          v.cam.beta = 1.21;
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
          const root = v.scene.transformNodes.find(
            (m) => m.name === "actor" && m.metadata.id === 1,
          );
          const mesh = root.getChildMeshes().find((m) => m.skeleton);
          const tips = ["L", "R"].map(
            (s) =>
              mesh.skeleton.bones
                .find((b) => b.name === "wing_tip_" + s)
                .getTransformNode().absolutePosition.y - root.position.y,
          );
          const mat = mesh
            .computeWorldMatrix(true)
            .multiply(v.scene.getTransformMatrix()).m;
          const xyz = mesh.getPositionData(true, true);
          let edge = 0;
          for (let i = 0; i < xyz.length; i += 3) {
            const at = (k) =>
              xyz[i] * mat[k] +
              xyz[i + 1] * mat[k + 4] +
              xyz[i + 2] * mat[k + 8] +
              mat[k + 12];
            if (!(at(3) > 0)) throw Error("behind camera");
            edge = Math.max(
              edge,
              Math.abs(at(0) / at(3)),
              Math.abs(at(1) / at(3)),
            );
          }
          return {
            tips,
            edge,
            jpg: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.92)
              .split(",")[1],
          };
        }, w);
        assert.ok(
          snap.tips.every(Number.isFinite) && snap.edge < 1,
          name + " " + phase + " " + snap.edge,
        );
        fs.writeFileSync(
          out + "/" + name + "-" + w.time + ".jpg",
          Buffer.from(snap.jpg, "base64"),
        );
        samples.push({ time: w.time, phase, tips: snap.tips, edge: snap.edge });
      }
      tick(w);
    } while (a.passage);
    const heights = samples
      .filter((s) => s.phase > 0.52 && s.phase < 0.68)
      .map((s) => s.tips[0]);
    assert.ok(heights.length >= 7);
    const range = Math.max(...heights) - Math.min(...heights);
    console.log(name, range);
    rows.push({ name, range, samples });
    fs.writeFileSync(out + "/flight.json", JSON.stringify(rows, null, 2));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
