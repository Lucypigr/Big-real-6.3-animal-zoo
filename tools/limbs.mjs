// First straight approach of the stride fixture. Retain the player's near
// model and camera constraints, including real 100 ms steering samples.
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
    viewport: { width: 960, height: 540 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(90000);
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length >= 4);
  await page.tap("#pause");
  for (const label of process.env.SWIM
    ? ["水中"]
    : ["灣鱷", "異齒龍", "水中"]) {
    const swim = label === "水中",
      species = swim ? "灣鱷" : label;
    const w = demo(species);
    if (swim) {
      while (w.time < 293) tick(w);
      assert.equal(w.land[w.animals[0].p].type, "池塘");
    } else {
      w.open = false;
      w.animals.length = 1;
      Object.assign(w.animals[0], {
        p: 82,
        path: [81, 96],
        action: "覓食",
        t: 0,
      });
    }
    await page.evaluate((w) => {
      const { v } = lab;
      v.engine.stopRenderLoop();
      v.engine.getDeltaTime = () => 50;
      Object.assign(lab.world(), w);
      v.reset();
      v.quality(1);
      v.focus(1);
      Object.assign(v.cam, {
        alpha: -1.56,
        beta:
          w.time === 293
            ? 0.52
            : w.animals[0].species === "異齒龍"
              ? 1.08
              : 1.29,
        radius:
          w.time === 293
            ? 3.7
            : w.animals[0].species === "異齒龍"
              ? 2.63
              : 2.14,
      });
    }, w);
    await page.waitForFunction(() => {
      const { v } = lab;
      v.engine.beginFrame();
      v.draw(0, 0);
      v.engine.endFrame();
      return v.scene.transformNodes.some(
        (n) =>
          n.name === "actor" &&
          n.metadata.id === 1 &&
          n.metadata.lod === "" &&
          n.getChildMeshes().some((m) => m.skeleton && m.isReady(true)),
      );
    });
    await page.waitForTimeout(450);
    for (let i = 0; i < 48; i++) {
      if (i && !(i % 2)) tick(w);
      const save = !process.env.SAMPLE || [2, 13, 24, 37].includes(i);
      const jpg = await page.evaluate(
        ({ w, i, save }) => {
          const { v } = lab;
          Object.assign(lab.world(), w);
          v.engine.beginFrame();
          v.draw(1, (i % 2) * 0.5);
          v.engine.endFrame();
          if (save)
            return v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.96)
              .split(",")[1];
        },
        { w, i, save },
      );
      if (save)
        fs.writeFileSync(
          out + "/" + label + String(i).padStart(2, "0") + ".jpg",
          Buffer.from(jpg, "base64"),
        );
    }
    assert.deepEqual(await page.evaluate(() => lab.world()), w);
    console.log(species, w.time, w.animals[0].p, w.animals[0].action);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
