// Offline 10 Hz frame sampling of the real fixed tick world. No frame
// synthesis. This camera pass is independent of the real-time benchmarks.
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";
import { pelagic } from "../src/ichthyosaurs.ts";
import { catalog } from "../src/fauna.ts";
import { demo, tick } from "../src/world.ts";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT;
assert.ok(out);
fs.mkdirSync(out, { recursive: true });
let index = 0;
try {
  const page = await browser.newPage({
    viewport: { width: 640, height: 360 },
    hasTouch: true,
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  await page.tap("#pause");
  const rows = process.env.RESUME
    ? JSON.parse(fs.readFileSync(out + "/report.json", "utf8"))
    : [];
  assert.deepEqual(
    rows.map((r) => r.species),
    Object.keys(pelagic).slice(0, rows.length),
  );
  index = rows.length * 5;
  for (const species of Object.keys(pelagic).slice(rows.length)) {
    const w = demo(species),
      a = w.animals[0];
    while (a.action !== "浮升換氣" && w.time < 600) tick(w);
    assert.equal(a.timer, 28);
    const start = w.time,
      alpha = 1.37,
      beta = 0.87,
      radius = Math.max(1.7, catalog[species].length * 1.35);
    await page.evaluate(
      ({ w, alpha, beta, radius }) => {
        const { v } = lab;
        v.engine.stopRenderLoop();
        v.engine.getDeltaTime = () => 100;
        for (const k of Object.keys(lab.world())) delete lab.world()[k];
        Object.assign(lab.world(), w);
        v.reset();
        v.quality(1);
        v.focus(w.animals[0].id);
        Object.assign(v.cam, { alpha, beta, radius });
      },
      { w, alpha, beta, radius },
    );
    await page.waitForFunction(() => {
      const { v } = lab;
      v.engine.beginFrame();
      v.draw(0, 0);
      v.engine.endFrame();
      const root = v.scene.transformNodes.find(
        (n) =>
          n.name === "actor" && n.metadata.id === lab.world().animals[0].id,
      );
      return (
        root?.metadata.lod === "" &&
        root.getChildMeshes().some((m) => m.skeleton && m.isReady(true))
      );
    });
    const row = { species, start, samples: [] };
    for (const frame of [5, 11, 15, 18, 23]) {
      while (w.time < start + frame) tick(w);
      const { image, diameter } = await page.evaluate(
        ({ w, offset }) => {
          const { v } = lab;
          Object.assign(lab.world(), w);
          v.engine.beginFrame();
          v.draw(1, 0);
          v.engine.endFrame();
          const root = v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === w.animals[0].id,
          );
          const x = root.position.x - offset * Math.cos(root.rotation.y);
          const z = root.position.z + offset * Math.sin(root.rotation.y);
          const ring = v.scene.meshes.find(
            (m) =>
              m.name === "sip" &&
              m.isEnabled() &&
              m.visibility > 0.01 &&
              Math.hypot(m.position.x - x, m.position.z - z) < 0.12,
          );
          return {
            image: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.95)
              .split(",")[1],
            diameter: ring?.scaling.x ?? 0,
          };
        },
        {
          w,
          offset: (0.45 - pelagic[species].naris) * catalog[species].length,
        },
      );
      row.samples.push(+diameter.toFixed(4));
      fs.writeFileSync(
        out + "/f" + String(index++).padStart(3, "0") + ".jpg",
        Buffer.from(image, "base64"),
      );
    }
    assert.deepEqual(await page.evaluate(() => lab.world()), w);
    const [pre, a1, a2, a3, post] = row.samples;
    row.pass = pre === 0 && a1 > 0 && a2 > a1 && a3 > a2 && post === 0;
    rows.push(row);
    console.log(row);
    fs.writeFileSync(out + "/report.json", JSON.stringify(rows, null, 2));
  }
  assert.deepEqual(errors, []);
  assert.ok(rows.every((r) => r.pass));
} finally {
  await browser.close();
}
