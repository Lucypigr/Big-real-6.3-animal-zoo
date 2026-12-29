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
  const w = valley(true);
  for (let i = 1; i <= 613; i++) {
    tick(w);
    if (i < 603) continue;
    const result = await p.evaluate(
      async ({ w, old }) => {
        const v = lab.v;
        Object.assign(lab.world(), w);
        if (w.time === 603) {
          v.reset();
          v.focus();
          const t = v.position(82);
          t.z += 1.5;
          t.y = 1;
          v.cam.target.copyFrom(t);
          v.cam.alpha = -1.95;
          v.cam.beta = 1.08;
          v.cam.radius = 4.7;
        }
        const draw = (f) => {
          v.engine.beginFrame();
          v.draw(1, f);
          v.engine.endFrame();
        };
        if (w.time === 603) {
          for (let j = 0; j < 48; j++) {
            draw(0);
            if (j >= 4 && v.scene.isReady()) break;
            await new Promise((r) => setTimeout(r, 80));
          }
        }
        const position = (id) =>
          v.scene.transformNodes.find(
            (t) => t.name === "actor" && t.metadata.id === id,
          ).position;
        if (!old) {
          draw(0.5);
          for (const g of w.guests) {
            const t = position(g.id),
              s = g.walk;
            if (
              Math.hypot(t.x - (s.px + s.x) / 2, t.z - (s.pz + s.z) / 2) > 0.001
            )
              throw Error("interpolation " + g.id);
          }
        }
        draw(old ? 0 : 1);
        const a = position(14),
          b = position(24);
        if (JSON.stringify(w) !== JSON.stringify(lab.world()))
          throw Error("mutated");
        return {
          gap: Math.hypot(a.x - b.x, a.z - b.z),
          image: v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.95)
            .split(",")[1],
        };
      },
      { w, old: !!process.env.LEGACY },
    );
    console.log(w.time, result.gap);
    fs.writeFileSync(
      out + "/" + i + ".jpg",
      Buffer.from(result.image, "base64"),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
