import { chromium } from "playwright";
import { valley } from "../src/reserve.ts";
import { tick } from "../src/world.ts";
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
  const world = valley();
  for (let i = 0; i < 480; i++) tick(world);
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
        ["tea", 21, 1.56, 5.45, -2.1, 1.39],
        ["deck", 66, 1, 6.5, 0.6, 1.26],
        ["walk", 97, 1, 4, -1.29, 1.34],
        ["field", 99, 0.2, 3.1, -1.3, 1.36],
        ["park", 112, 0, 43, -1.26, 0.8],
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
        shots.push([
          name,
          v.scene.getActiveIndices(),
          v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.95)
            .split(",")[1],
        ]);
      }
      if (JSON.stringify(w) !== JSON.stringify(lab.world()))
        throw Error("world mutated");
      return shots;
    },
    { w: world, only: process.env.ONLY },
  );
  for (const [name, indices, image] of photos) {
    fs.writeFileSync(out + "/" + name + ".jpg", Buffer.from(image, "base64"));
    console.log(name, indices);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
