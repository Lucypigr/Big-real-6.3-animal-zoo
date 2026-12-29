import { chromium } from "playwright";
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
  const world = estates[0];
  const photos = await p.evaluate(
    async ({ w, only }) => {
      const v = lab.v;
      Object.assign(lab.world(), w);
      v.reset();
      v.focus();
      const draw = () => {
        v.engine.beginFrame();
        v.draw(0, 0);
        v.engine.endFrame();
      };
      const shots = [];
      for (const [name, id, h, r, a, beta] of [
        ["koi", 48, 0.48, 8.4, 0.75, 1.11],
        ["sail", 93, 0.56, 8, 0.32, 1.19],
        ["coast", 132, 0.46, 8.7, 2.9, 1.15],
        ["river", 176, 0.58, 8.8, 3.5, 1.1],
        ["park", 112, 0, 47, -1.57, 0.65],
      ]) {
        if (only && name !== only) continue;
        const t = v.position(id);
        t.y += h;
        v.cam.target.copyFrom(t);
        v.cam.alpha = a;
        v.cam.beta = beta;
        v.cam.radius = r;
        for (let j = 0; j < 60; j++) {
          draw();
          if (j >= 4 && v.scene.isReady()) break;
          await new Promise((resolve) => setTimeout(resolve, 80));
        }
        if (!v.scene.isReady()) throw Error(name + " materials");
        draw();
        const grass = v.scene.getMeshByName("meadow");
        const visible = grass.subMeshes[0].indexCount;
        if (grass.isPickable || (name === "park" ? visible !== 0 : !visible))
          throw Error(name + " meadow range " + visible);
        shots.push([
          name,
          v.scene.getActiveIndices(),
          v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.95)
            .split(",")[1],
          visible / 3,
        ]);
      }
      if (JSON.stringify(w) !== JSON.stringify(lab.world()))
        throw Error("world mutated");
      return shots;
    },
    { w: world, only: process.env.ONLY },
  );
  for (const [name, indices, image, blades] of photos) {
    fs.writeFileSync(out + "/" + name + ".jpg", Buffer.from(image, "base64"));
    console.log(name, indices, blades);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
