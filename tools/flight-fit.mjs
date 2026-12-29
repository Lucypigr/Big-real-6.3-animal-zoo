import { chromium } from "playwright";
import { demo, tick } from "../src/world.ts";
import profiles from "../src/raptors.json" with { type: "json" };
import assert from "node:assert/strict";
import fs from "node:fs";
const wide = process.env.WIDE === "1";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({
    viewport: wide ? { width: 844, height: 390 } : { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [],
    rows = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(90000);
  await page.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  await page.tap("#pause");
  await page.evaluate(() => {
    const { v } = lab;
    v.engine.stopRenderLoop();
    window.draw = () => {
      v.engine.beginFrame();
      v.draw(0, 0);
      v.engine.endFrame();
      return v.scene.transformNodes.find(
        (n) => n.name === "actor" && n.metadata.id === 1,
      );
    };
  });
  for (const [name, profile] of Object.entries(profiles)) {
    const w = demo(name);
    while (w.time < 32) tick(w);
    await page.evaluate((w) => {
      Object.assign(lab.world(), w);
      lab.v.reset();
      lab.v.focus(1);
    }, w);
    await page.waitForFunction(
      () => draw().metadata.lod === "" && lab.v.scene.isReady(),
    );
    const end = 32 + 3 * (profile.speed === 0.25 ? 20 : 18);
    const frames = [];
    for (let i = 0; i <= 12; i++) {
      while (w.time < Math.round(32 + ((end - 32) * i) / 12)) tick(w);
      frames.push(structuredClone(w));
    }
    for (const angle of ["side", "front", "diagonal"]) {
      for (const [i, frame] of frames.entries()) {
        const { image, ...row } = await page.evaluate(
          ({ w, i, angle }) => {
            const { v } = lab;
            Object.assign(lab.world(), w);
            if (i === 0) {
              v.reset();
              v.focus(1);
              draw();
              v.focus(1);
            }
            const root = draw();
            v.cam.alpha =
              Math.PI -
              root.rotation.y +
              { side: 1.27, front: 0, diagonal: Math.PI * 0.75 }[angle];
            const n = draw(),
              m = n.getChildMeshes().find((x) => x.skeleton);
            const xyz = m.getPositionData(true, true);
            const mat = m
              .computeWorldMatrix(true)
              .multiply(v.scene.getTransformMatrix()).m;
            let l = Infinity,
              r = -Infinity,
              b = Infinity,
              t = -Infinity;
            for (let j = 0; j < xyz.length; j += 3) {
              const x = xyz[j],
                y = xyz[j + 1],
                z = xyz[j + 2];
              const u = (k) =>
                x * mat[k] + y * mat[k + 4] + z * mat[k + 8] + mat[k + 12];
              const d = u(3),
                px = u(0) / d,
                py = u(1) / d;
              l = Math.min(l, px);
              r = Math.max(r, px);
              b = Math.min(b, py);
              t = Math.max(t, py);
            }
            return {
              radius: v.cam.radius,
              l,
              r,
              b,
              t,
              width: (r - l) / 2,
              height: (t - b) / 2,
              image: [2, 4, 7, 10].includes(i)
                ? v.engine
                    .getRenderingCanvas()
                    .toDataURL("image/jpeg", 0.94)
                    .split(",")[1]
                : null,
            };
          },
          { w: frame, i, angle },
        );
        if (image)
          fs.writeFileSync(
            out + "/" + profile.asset + "-" + angle + "-" + i + ".jpg",
            Buffer.from(image, "base64"),
          );
        rows.push({ name, angle, i, ...row });
      }
      const group = rows.slice(-13);
      console.log(
        name,
        angle,
        Math.max(...group.map((r) => Math.max(-r.l, r.r, -r.b, r.t))),
        group.map((r) => Math.round(r.width * 100)),
      );
    }
  }
  fs.writeFileSync(out + "/report.json", JSON.stringify(rows, null, 2));
  assert.deepEqual(errors, []);
  for (const row of rows) {
    if (wide)
      assert.ok(row.height > 0.08 && row.width > 0.05, JSON.stringify(row));
    else if (row.angle === "side" && row.i >= 2 && row.i <= 10)
      assert.ok(row.width >= 0.4, JSON.stringify(row));
  }
  assert.ok(rows.every((r) => Math.max(-r.l, r.r, -r.b, r.t) < 1));
} finally {
  await b.close();
}
