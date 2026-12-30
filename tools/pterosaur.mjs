import { pterosaurs, pterosaurModels } from "../src/pterosaurs.ts";
import { flightProgress } from "../src/flight.ts";
import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/cliff";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 832, height: 496 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message.slice(0, 125));
  });
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.goto((process.env.URL || "http://127.0.0.1:3887") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  for (const name of pterosaurs) {
    if (process.env.SPECIES && !process.env.SPECIES.split(",").includes(name)) continue;
    const { asset, length, span } = pterosaurModels[name];
    await tap("存檔");
    await tap(name + "園");
    await tap("追蹤");
    const world = await p.evaluate(() => lab.world());
    assert.equal(world.animals[0].species, name);
    const samples = [];
    const a = world.animals[0];
    for (const progress of [0, 0.23, 0.39, 0.6, 0.79, 1]) {
      const hit = () =>
        progress === 0
          ? a.action === "飲水" && a.timer === 16
          : progress === 1
            ? a.action === "進食" && a.timer === 18
            : a.passage && flightProgress(a, a.t) >= progress;
      for (let t = 0; t < 1400 && !hit(); t++) tick(world);
      assert.ok(hit(), name + progress);
      samples.push(structuredClone(world));
    }
    const images = await p.evaluate(
      async ({ samples, length, span }) => {
        const v = lab.v;
        const current = () =>
          v.scene.transformNodes.find(
            (n) =>
              n.name === "actor" && n.metadata?.id === samples[0].animals[0].id,
          );
        function draw() {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        }
        v.focus(samples[0].animals[0].id);
        const images = [];
        for (const [i, snapshot] of samples.entries()) {
          Object.assign(lab.world(), snapshot);
          for (let j = 0; j < 140; j++) {
            draw();
            if (current()?.metadata.lod === "" && v.scene.isReady()) break;
            await new Promise((r) => setTimeout(r, 55));
          }
          const root = current();
          const m = root?.getChildMeshes().find((m) => m.skeleton);
          if (
            root.metadata.lod !== "" ||
            !m?.skeleton.bones.some((b) => b.name === "manus_R")
          )
            throw Error("wrong flyer");
          if (
            ![
              m.material.bumpTexture,
              m.material.albedoTexture,
              m.material.metallicTexture,
            ].every((t) => t?.isReady())
          )
            throw Error("PBR failed");
          const flying = i > 0 && i < 5;
          v.cam.alpha = Math.PI - root.rotation.y + 1.24;
          v.cam.beta = flying ? 0.68 : 1.32;
          v.cam.radius = flying ? span * 1.7 : length * 1.76;
          draw();
          const coords = m.getPositionData(true, true);
          let min = Infinity,
            max = -Infinity;
          for (let j = 2; j < coords.length; j += 3) {
            min = Math.min(min, coords[j]);
            max = Math.max(max, coords[j]);
          }
          if (
            (i === 3 && max - min < 0.84 * span) ||
            (i === 0 && max - min > 0.54 * span)
          )
            throw Error("wing width " + (max - min) + " at " + i);
          images.push(
            v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.96)
              .split(",")[1],
          );
        }
        return images;
      },
      { samples, length, span },
    );
    images.forEach((img, i) =>
      fs.writeFileSync(
        out + "/" + asset + i + ".jpg",
        Buffer.from(img, "base64"),
      ),
    );
    console.log(
      name,
      samples.map((w) => [w.time, w.animals[0].action]),
    );
    await tap("全園");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
