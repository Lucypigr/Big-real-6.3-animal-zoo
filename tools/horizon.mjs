import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/horizon";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await p.tap("#pause");
  await p.evaluate(() => {
    const { v } = lab;
    v.atDeck(lab.world().land.findIndex((c) => c.type === "觀景臺"));
    v.cam.alpha = -1.97;
    v.cam.beta = 1.86;
  });
  await p.waitForFunction(
    () => lab.v.scene.isReady() && !lab.v.scope.automatic,
  );
  const saved = await p.evaluate(() => lab.world());
  const lighting = () =>
    p.evaluate(() => {
      const scene = lab.v.scene;
      return {
        fog: scene.fogColor.asArray(),
        clear: scene.clearColor.asArray(),
        sun: scene.getLightByName("sun").direction.asArray(),
      };
    });
  const initial = await lighting();
  const shots = [];
  for (const name of ["day", "dusk", "rain", "overcast", "restore"]) {
    const data = await p.evaluate(async (name) => {
      const { v } = lab;
      if (name === "dusk" || name === "overcast") v.light();
      if (name === "rain" || name === "restore") v.weather();
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
      const canvas = v.engine.getRenderingCanvas();
      const probe = document.createElement("canvas");
      probe.width = canvas.width;
      probe.height = canvas.height;
      // Capture synchronously after a real render, before WebGL clears its buffer.
      return await new Promise((resolve) =>
        v.scene.onAfterRenderObservable.addOnce(() => {
          const ctx = probe.getContext("2d");
          ctx.drawImage(canvas, 0, 0);
          const rgb = Array.from(
            ctx.getImageData(
              Math.floor(probe.width / 2),
              Math.round(0.08 * probe.height),
              1,
              1,
            ).data,
          );
          resolve({
            rgb,
            picture: probe.toDataURL("image/jpeg", 0.94).split(",")[1],
          });
        }),
      );
    }, name);
    fs.writeFileSync(
      out + "/" + name + ".jpg",
      Buffer.from(data.picture, "base64"),
    );
    console.log(name, data.rgb);
    shots.push(data.rgb);
  }
  assert.deepEqual(await p.evaluate(() => lab.world()), saved);
  assert.deepEqual(errors, []);
  assert.deepEqual(shots[0], shots[4]);
  assert.deepEqual(await lighting(), initial);
  assert.equal(new Set(shots.map((c) => c.join())).size, 4);
} finally {
  await browser.close();
}
