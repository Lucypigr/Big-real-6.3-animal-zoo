import { primates, primateModels } from "../src/primates.ts";

import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/primate";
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
  p.setDefaultTimeout(150000);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.goto((process.env.URL || "http://127.0.0.1:3887") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  for (const name of primates) {
    if (process.env.SPECIES && !process.env.SPECIES.split(",").includes(name))
      continue;
    const { asset, length } = primateModels[name];
    await tap("存檔");
    await tap(name + "園");
    await tap("追蹤");
    const world = await p.evaluate(() => lab.world());
    assert.equal(world.animals[0].species, name);
    const samples = [],
      arrivals = [];
    const a = world.animals[0];
    for (const hit of [
      () => a.action === "飲水" && a.timer === 15,
      () => a.action === "覓食" && a.t > 0.22,
      () => a.action === "進食" && a.timer === 26,
      () => a.climb?.elapsed === 21,
      () => a.climb?.elapsed === 49,
      () => a.action === "高臺觀望",
      () => a.climb?.down && a.climb.elapsed === a.climb.down + 48,
      () => a.landed !== undefined && world.time >= a.landed + 6,
    ]) {
      for (let t = 0; t < 900 && !hit(); t++) tick(world);
      assert.ok(hit(), name + " " + a.action);
      // A jump into a new action starts a 2.6 tick crossfade. Supply a real
      // pre-roll from the normal simulation so the old pose is not sampled.
      if ([1, 2, 3, 5, 6, 7].includes(samples.length)) {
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
          if (Math.abs(root.scaling.x - 1) > 0.0001)
            throw Error("adult scale mismatch");
          const m = root?.getChildMeshes().find((m) => m.skeleton);
          if (
            root.metadata.lod !== "" ||
            !m?.skeleton.bones.some((b) => b.name === "fore1Digit4")
          )
            throw Error("wrong primate");
          if (
            ![
              m.material.bumpTexture,
              m.material.albedoTexture,
              m.material.metallicTexture,
            ].every((t) => t?.isReady())
          )
            throw Error("PBR failed");
          v.cam.alpha =
            Math.PI -
            root.rotation.y +
            [1.416, 0.901, 1.196, 1.63, 1.359, 1.295, 1.702, 1.236][i];
          v.cam.beta = [1.32, 1.31, 1.29, 1.38, 1.423, 1.257, 1.439, 1.27][i];
          v.cam.radius = [1.41, 1.19, 1.378, 1.309, 1.294, 1.582, 1.625, 2.4][
            i
          ];
          draw();
          const at = (name) =>
            m.skeleton.bones
              .find((b) => b.name === name)
              .getTransformNode()
              .computeWorldMatrix(true)
              .getTranslation();
          const h = at("head").y - root.position.y;
          if (i === 0) images.drink = h;
          if (i === 1 && h < images.drink + 0.06)
            throw Error("head did not rise");
          if ([3, 4, 6].includes(i)) {
            const reach = at("head").y - at("hips").y;
            if (reach < 0.311) throw Error("wrong climbing pose " + reach);
            const contacts = ["fore1", "fore-1", "hind1", "hind-1"].filter(
              (l) => at(l + "Foot").x - root.position.x > 0.255,
            );
            if (contacts.length < 2) throw Error("handhold lost " + contacts);
          }
          if (i === 3) images.grip = root.position.y;
          if (i === 5 && root.position.y - images.grip < 1.72)
            throw Error("failed to ascend");
          if (i === 7 && root.position.y > images.grip - 0.35)
            throw Error("failed to land");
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
