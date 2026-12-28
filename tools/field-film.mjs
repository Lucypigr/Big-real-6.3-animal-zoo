// Offline 20 Hz frame sampling of the real fixed tick world. No frame
// synthesis. This camera pass is independent of the real-time benchmarks.
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";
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
    viewport: { width: 1024, height: 576 },
    hasTouch: true,
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  await page.tap("#pause");
  for (const [species, start, alpha, beta, radius] of [
    ["灣鱷", 44, -0.37, 1.22, 4.12],
    ["異齒龍", 8, 0.12, 1.2, 4.36],
    ["錦鯉", 27, -1.32, 0.63, 1.25],
  ]) {
    if (process.env.SHOT && process.env.SHOT !== species) {
      index += 100;
      continue;
    }
    const w = demo(species);
    while (w.time < start) tick(w);
    await page.evaluate(
      ({ w, alpha, beta, radius }) => {
        const { v } = lab;
        v.engine.stopRenderLoop();
        v.engine.getDeltaTime = () => 50;
        Object.assign(lab.world(), w);
        v.reset();
        v.quality(1);
        v.focus(1);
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
        (n) => n.name === "actor" && n.metadata.id === 1,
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
    const events = new Set();
    for (let j = 0; j < 100; j++) {
      if (j > 0 && j % 2 === 0) tick(w);
      events.add(w.animals[0].action);
      const image = await page.evaluate(
        ({ w, j, alpha, sweep, save }) => {
          const { v } = lab;
          Object.assign(lab.world(), w);
          v.cam.alpha =
            alpha + sweep * (0.5 - 0.5 * Math.cos((j * Math.PI) / 99));
          v.engine.beginFrame();
          v.draw(1, (j % 2) * 0.5);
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
          sweep: species === "異齒龍" ? 1.24 : 0.32,
          save: !process.env.SAMPLE || [0, 35, 69, 99].includes(j),
        },
      );
      if (image)
        fs.writeFileSync(
          out + "/f" + String(index).padStart(4, "0") + ".jpg",
          Buffer.from(image, "base64"),
        );
      index++;
    }
    assert.deepEqual(await page.evaluate(() => lab.world()), w);
    assert.ok(
      events.has("覓食") && events.has(species === "異齒龍" ? "飲水" : "進食"),
    );
    console.log(species, start, w.time, [...events]);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
