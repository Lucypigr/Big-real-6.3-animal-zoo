// Compare raw color buffers from two actual builds at fixed world and camera states.
import { chromium } from "playwright";
import { demo, tick } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const w = demo();
while (w.time < 100) tick(w);
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const errors = [],
  records = [];
try {
  for (const tag of ["OLD", "NEW"]) {
    const page = await browser.newPage({
      viewport: { width: 800, height: 500 },
      hasTouch: true,
    });
    page.setDefaultTimeout(90000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 200));
    });
    await page.goto(process.env[tag] + "/?lab&gl2");
    await page.waitForFunction(() => window.lab?.frames.length >= 5);
    await page.tap("#pause");
    await page.evaluate((w) => {
      const { v } = lab;
      v.engine.stopRenderLoop();
      v.engine.getDeltaTime = () => 100;
      Object.assign(lab.world(), w);
      v.reset();
      v.focus(1);
      Object.assign(v.cam, { alpha: -1.35, beta: 0.67, radius: 5.3 });
    }, w);
    const poses = [
      ["track", -1.35, 0.67, 5.3],
      ["above", 0.25, 0.15, 5.3],
      ["horizon", -1.35, 1.3, 5.3],
      ["turn", 1.7, 0.75, 5.3],
      ["edge", -1.5, 0.9, 5.3],
      ["sky", 1.6, 1.48, 8],
      ["field", -1.35, 0.67, 46],
      ["near", 0.6, 0.58, 3.4],
      ["rain", 1.23, 0.74, 4.1],
      ["dusk", 2.8, 0.47, 3.1],
      ["shadow", -1.35, 0.67, 5.3],
      ["back", -1.35, 0.67, 5.3],
      ["rebuild", 0.6, 0.4, 4],
      ["portrait", 2, 0.67, 5.3],
      ["wide", -0.25, 0.81, 5.3],
    ];
    for (const [name, alpha, beta, radius] of poses) {
      if (name === "portrait" || name === "wide")
        await page.setViewportSize(
          name === "portrait"
            ? { width: 390, height: 844 }
            : { width: 844, height: 390 },
        );
      await page.evaluate(
        ({ name, alpha, beta, radius }) => {
          const { v } = lab;
          if (name === "rebuild") v.rebuild();
          if (name === "rain") v.weather();
          if (name === "dusk") {
            v.weather();
            v.light();
          }
          if (name === "shadow") {
            v.light();
            v.quality(1);
          }
          if (name === "back") v.quality(0);
          if (name === "edge" || name === "field") v.focus();
          if (name === "near") v.focus(1);
          if (name === "edge") v.cam.target.set(20, 0, 19);
          Object.assign(v.cam, { alpha, beta, radius });
        },
        { name, alpha, beta, radius },
      );
      await page.waitForFunction(() => {
        const { v } = lab;
        v.cache?.invalidate();
        v.engine.beginFrame();
        v.draw(0, 0);
        v.engine.endFrame();
        return (
          v.scene.transformNodes
            .filter((n) => n.name === "actor" && n.metadata.id === 1)
            .every((n) => n.metadata.lod === "" || v.cam.radius >= 4.85) &&
          v.scene.isReady()
        );
      });
      const result = await page.evaluate(async () => {
        const { v } = lab,
          { engine, scene } = v;
        for (let i = 0; i < 4; i++) {
          v.cache?.invalidate();
          engine.beginFrame();
          v.draw(0, 0);
          engine.endFrame();
        }
        const width = engine.getRenderWidth(),
          height = engine.getRenderHeight();
        const data = await engine.readPixels(0, 0, width, height);
        return {
          tri: scene.getActiveIndices() / 3,
          width,
          height,
          hash: Array.from(
            new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
          )
            .map((b) => b.toString(16).padStart(2, "0"))
            .join(""),
          image: engine.getRenderingCanvas().toDataURL().split(",")[1],
        };
      });
      fs.writeFileSync(
        out + "/" + tag + name + ".png",
        Buffer.from(result.image, "base64"),
      );
      delete result.image;
      if (tag === "OLD") records.push({ name, ...result });
      else {
        const prior = records.find((r) => r.name === name);
        Object.assign(prior, {
          after: result.tri,
          equal: result.hash === prior.hash,
        });
        console.log(name, prior.tri, result.tri, prior.equal);
      }
    }
    assert.deepEqual(await page.evaluate(() => lab.world()), w);
    await page.close();
  }
  fs.writeFileSync(out + "/report.json", JSON.stringify(records, null, 2));
  assert.deepEqual(errors, []);
  assert(records.every((r) => r.equal));
  assert(records.some((r) => r.after < r.tri));
} finally {
  await browser.close();
}
