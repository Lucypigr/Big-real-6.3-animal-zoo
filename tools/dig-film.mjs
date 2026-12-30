// Offline 10 Hz frame sampling of the real fixed tick world. No frame
// synthesis. This camera pass is independent of the real-time benchmarks.
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";
import { tick } from "../src/world.ts";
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
  for (const [species, start, alpha, beta, radius] of [
    ["基龍", 90, 1.3, 1.21, 3.35],
    ["普通魚龍", 163, 1.37, 0.76, 2.1],
    ["喙嘴翼龍", 416, 1.28, 1.22, 2.16],
  ]) {
    if (process.env.AIR && species !== "普通魚龍") continue;
    const w = JSON.parse(
      fs.readFileSync(process.env.BIRTH + "/" + species + ".json"),
    );
    const a = w.animals.at(-1);
    assert.equal(a.species, species);
    assert.ok(w.institute.digs.at(-1).found);
    for (let step = 0; step < start; step++) tick(w);
    await page.evaluate(
      ({ w, alpha, beta, radius }) => {
        const { v } = lab;
        v.engine.stopRenderLoop();
        v.engine.getDeltaTime = () => 100;
        for (const k of Object.keys(lab.world())) delete lab.world()[k];
        Object.assign(lab.world(), w);
        v.reset();
        v.quality(1);
        v.focus(w.animals.at(-1).id);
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
        (n) => n.name === "actor" && n.metadata.id === lab.world().animals.at(-1).id,
      );
      return (
        root?.metadata.lod === "" &&
        root.getChildMeshes().some((m) => m.skeleton && m.isReady(true))
      );
    });
    await page.evaluate(() => {
      const { v } = lab;
      for (let i = 0; i < 5; i++) {
        v.engine.beginFrame();
        v.draw(0, 0);
        v.engine.endFrame();
      }
    });
    const events = new Set(), rings = [];
    for (let j = 0; j < 60; j++) {
      if (j > 0) tick(w);
      events.add(a.passage ? "飛行" : a.action);
      const image = await page.evaluate(
        ({ w, j, alpha, sweep, save }) => {
          const { v } = lab;
          Object.assign(lab.world(), w);
          v.cam.alpha =
            alpha + sweep * (0.5 - 0.5 * Math.cos((j * Math.PI) / 59));
          v.engine.beginFrame();
          v.draw(1, 0);
          v.engine.endFrame();
          if (!save) return;
          return v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.96)
            .split(",")[1];
        },
        {
          w,
          j,
          alpha,
          sweep: 0.12,
          save: !process.env.SAMPLE || [0, 20, 40, 59].includes(j),
        },
      );
      if (process.env.AIR && j >= 34 && j <= 50) {
        const diameters = await page.evaluate(() => {
          const id = lab.world().animals.at(-1).id;
          const actor = lab.v.scene.transformNodes.find(n => n.name === "actor" && n.metadata.id === id);
          // Other animals in this habitat surface on independent schedules.
          return lab.v.scene.meshes.filter(m => m.name === "sip" && m.isEnabled() &&
            m.visibility > .01 && m.position.subtract(actor.position).length() < 1)
            .map(m => m.scaling.x);
        });
        if (diameters.length) rings.push([j, ...diameters]);
      }
      if (image)
        fs.writeFileSync(
          out + "/f" + String(index).padStart(4, "0") + ".jpg",
          Buffer.from(image, "base64"),
        );
      index++;
    }
    assert.deepEqual(await page.evaluate(() => lab.world()), w);
    assert.ok(
      events.has(
        species === "喙嘴翼龍"
          ? "飛行"
          : species === "基龍"
            ? "進食"
            : "浮升換氣",
      ),
    );
    if (process.env.AIR) {
      console.log("water contact", rings);
      assert.ok(rings.length >= 5 && rings.every(([j]) => j > 36 && j < 48));
      assert.ok(rings.at(-1)[1] > rings[0][1]);
    }
    console.log(species, start, w.time, [...events]);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
