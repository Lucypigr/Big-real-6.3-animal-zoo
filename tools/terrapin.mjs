import { terrapins, terrapinModels } from "../src/terrapins.ts";

import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/marsh";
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
  for (const name of terrapins) {
    if (process.env.SPECIES && !process.env.SPECIES.split(",").includes(name)) continue;
    const { asset, length } = terrapinModels[name];
    await tap("存檔");
    await tap(name + "園");
    await tap("追蹤");
    const world = await p.evaluate(() => lab.world());
    assert.equal(world.animals[0].species, name);
    const samples = [];
    const a = world.animals[0];
    const wet = (tile) => world.land[tile]?.type === "池塘";
    for (const hit of [
      () => a.t > 0.17,
      () => a.action === "進食" && a.timer === 18,
      () => a.action === "飲水" && a.timer === 15,
      () => wet(a.p) && wet(a.path[0]) && a.t > 0.27,
      () => wet(a.p) && wet(a.path[0]) && a.t > 0.61,
      () => !wet(a.p) && a.t > 0.14,
    ]) {
      for (let t = 0; t < 900 && !hit(); t++) tick(world);
      assert.ok(hit(), name + " " + a.action);
      samples.push(structuredClone(world));
    }
    const images = await p.evaluate(
      async ({ samples, length }) => {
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
            !m?.skeleton.bones.some((b) => b.name === "fore1Outer")
          )
            throw Error("wrong shell");
          if (
            ![
              m.material.bumpTexture,
              m.material.albedoTexture,
              m.material.metallicTexture,
            ].every((t) => t?.isReady())
          )
            throw Error("PBR failed");
          v.cam.alpha =
            Math.PI - root.rotation.y + [1.14, 0.92, 1.28, 0.54, 1.12, 0.87][i];
          v.cam.beta = [1.18, 0.86, 1.07, 0.38, 0.52, 0.77][i];
          v.cam.radius = length * [1.46, 1.68, 1.51, 1.68, 1.81, 1.55][i];
          draw();
          if (i === 0) images.start = root.position.y;
          if (i === 4 && root.position.y > images.start - length * 0.13)
            throw Error("no immersion");
          images.push(
            v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.96)
              .split(",")[1],
          );
        }
        return images;
      },
      { samples, length },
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
