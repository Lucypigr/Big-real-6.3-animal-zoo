import { sauropods, sauropodModels } from "../src/sauropods.ts";

import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/sauropod";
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
  p.setDefaultTimeout(28000);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.goto((process.env.URL || "http://127.0.0.1:3887") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  for (const name of sauropods) {
    if (process.env.SPECIES && !process.env.SPECIES.split(",").includes(name))
      continue;
    const { asset, length } = sauropodModels[name];
    await tap("更多");
    await tap("示範園區");
    await tap(name + "園");
    console.log(name,"已載入示範園");
    const world = await p.evaluate(() => lab.world());
    assert.equal(world.animals[0].species, name);
    const samples = [],
      arrivals = [];
    const a = world.animals[0];
    for (const hit of [
      () => a.action === "飲水" && a.timer === 15,
      () => a.t > 0.27,
      () => a.t > 0.64,
      () => a.action === "進食" && a.timer === 26,
      () => a.action === "進食" && a.timer === 12,
      () => world.time > 141 && a.t > 0.62,
    ]) {
      for (let t = 0; t < 900 && !hit(); t++) tick(world);
      assert.ok(hit(), name + " " + a.action);
      // A jump into a new action starts a 2.6 tick crossfade. Supply a real
      // pre-roll from the normal simulation so the old pose is not sampled.
      if ([1, 3, 4, 5].includes(samples.length)) {
        arrivals[samples.length] = structuredClone(world);
        for (let j = 0; j < 4; j++) tick(world);
      }
      samples.push(structuredClone(world));
    }
    const images = await p.evaluate(
      async ({ samples, length, arrivals }) => {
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
          if (arrivals[i]) {
            Object.assign(lab.world(), arrivals[i]);
            draw();
          }
          Object.assign(lab.world(), snapshot);
          for (let j = 0; j < 140; j++) {
            draw();
            if (current()?.metadata.lod === "" && v.scene.isReady()) break;
            await new Promise((r) => setTimeout(r, 55));
          }
          const root = current();
          if (Math.abs(root.scaling.x - length / 11) > 0.0001) throw Error("adult scale mismatch");
          const m = root?.getChildMeshes().find((m) => m.skeleton);
          if (
            root.metadata.lod !== "" ||
            !m?.skeleton.bones.some((b) => b.name === "neck_11")
          )
            throw Error("wrong sauropod");
          if (
            ![
              m.material.bumpTexture,
              m.material.albedoTexture,
              m.material.metallicTexture,
            ].every((t) => t?.isReady())
          )
            throw Error("PBR failed");
          v.cam.alpha =
            Math.PI - root.rotation.y + [1.25, 0.82, 1.38, 1.61, 0.45, 1.09][i];
          v.cam.beta = [1.28, 1.27, 1.34, 1.23, 1.39, 1.24][i];
          v.cam.radius = Math.min(
            13.1,
            length * [1.49, 1.52, 1.37, 1.47, 1.45, 1.46][i],
          );
          draw();
          const head = m.skeleton.bones
            .find((b) => b.name === "neck_11")
            .getTransformNode();
          const h =
            head.computeWorldMatrix(true).getTranslation().y - root.position.y;
          if (i === 0) images.drinkHeight = h;
          if (i === 2 && h < images.drinkHeight + 0.024 * length)
            throw Error("head did not rise");
          if (i === 3 && h > images.drinkHeight + 0.076 * length)
            throw Error("jaw stayed high");
          if (i === 5 && h < images.drinkHeight + 0.121 * length)
            throw Error("no neck lift " + h);
          images.push(
            v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.96)
              .split(",")[1],
          );
        }
        return images;
      },
      { samples, length, arrivals },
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
