import { chromium } from "playwright";
import { tick } from "../src/world.ts";
import estates from "../src/estate.json" with { type: "json" };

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
    viewport: { width: 832, height: 496 },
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
  const w = structuredClone(estates[0]),
    start = w.time;
  const heights = [];
  for (const [t, weather] of [
    [0, "day"],
    [7],
    [16],
    [44],
    [60],
    [83],
    [99],
    [116],
    [116, "dusk"],
    [116, "rain"],
    [116, "restore"],
  ]) {
    while (w.time < start + t) tick(w);
    const a = w.animals.find((b) => b.species === "灣鱷");
    const shot = await p.evaluate(
      async ({ w, id, weather }) => {
        const v = lab.v;
        Object.assign(lab.world(), w);
        if (weather === "day") {
          v.reset();
          v.focus(id);
          Object.assign(v.cam, { alpha: 1.52, beta: 1.01, radius: 4.25 });
        }
        if (weather === "dusk" || weather === "restore") v.light();
        if (weather === "rain" || weather === "restore") v.weather();
        const actor = () =>
          v.scene.transformNodes.find(
            (m) => m.name === "actor" && m.metadata.id === id,
          );
        let ready = 0;
        for (let j = 0; j < 80; j++) {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
          if (actor()?.metadata.lod === "" && v.scene.isReady()) ready++;
          else ready = 0;
          if (ready === 2) break;
          await new Promise((r) => setTimeout(r, 50));
        }
        if (ready < 2) throw Error("pond not ready");
        const m = v.scene.getMeshByName("pondSurface").material;
        if (
          !m.reflectionTexture?.isReady() ||
          m.reflectionTexture !== v.scene.environmentTexture
        )
          throw Error("probe");
        if (JSON.stringify(w) !== JSON.stringify(lab.world()))
          throw Error("world mutated");
        return {
          y: actor().position.y,
          glint: m.reflectionFresnelParameters.leftColor.asArray(),
          photo: v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.94)
            .split(",")[1],
        };
      },
      { w, id: a.id, weather },
    );
    console.log(t, a.action, shot.y, shot.glint);
    heights.push(shot.y);
    fs.writeFileSync(
      out +
        "/" +
        (weather && t === 116 ? weather : String(t).padStart(3, "0")) +
        ".jpg",
      Buffer.from(shot.photo, "base64"),
    );
    if (weather === "restore") assert.deepEqual(shot.glint, [0.21, 0.26, 0.3]);
    if (weather === "dusk") assert.deepEqual(shot.glint, [0.26, 0.14, 0.075]);
    if (weather === "rain")
      assert.deepEqual(shot.glint, [0.26 * 0.62, 0.14 * 0.62, 0.075 * 0.62]);
    if (t === 16) assert.equal(a.action, "飲水");
    if (t === 116) assert.equal(a.action, "進食");
  }
  assert.ok(Math.min(...heights) < -0.2 && heights[7] >= 0);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
