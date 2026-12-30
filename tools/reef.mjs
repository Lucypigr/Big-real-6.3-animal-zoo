import { ichthyosaurs, pelagicModels } from "../src/ichthyosaurs.ts";
import { plesiosaurs, paddleModels } from "../src/plesiosaurs.ts";
import { mosasaurs, scullingModels } from "../src/mosasaurs.ts";
import { cetaceans, cetaceanModels } from "../src/cetaceans.ts";
const pods = process.env.CETACEAN === "1";
const mosas = process.env.MOSA === "1";
const paddles = process.env.PADDLE === "1";
const fossil = pods || mosas || paddles || process.env.FOSSIL === "1";
import { catsharks, catsharkModels } from "../src/catsharks.ts";
import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/reef";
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
  const pool = pods ? cetaceans : mosas ? mosasaurs : paddles ? plesiosaurs : fossil ? ichthyosaurs : catsharks;
  const batch = process.env.FISH ? process.env.FISH.split(",").map(n=>n.trim()) : pool;
  assert.ok(batch.length && new Set(batch).size===batch.length);
  for (const name of batch) assert.ok(pool.includes(name), "未登錄的批次物種 "+name);
  for (const name of batch) {
    const { asset, length } = pods ? cetaceanModels[name] : mosas ? scullingModels[name] : paddles ? paddleModels[name] : fossil
      ? pelagicModels[name]
      : catsharkModels[name];
    await tap("存檔");
    await tap(name + "池");
    await tap("追蹤");
    const world = await p.evaluate(() => lab.world());
    assert.equal(world.animals[0].species, name);
    const samples = [], arrivals = [];
    for (let i = 0; i < (fossil ? 5 : 4); i++) {
      const a = world.animals[0];
      for (
        let n = 0;
        n < 1400 &&
        !(i === 4
          ? a.action === "浮升換氣" && a.timer === 14
          : i === 3
            ? a.action === "進食" && a.timer === 19
            : a.t > [0.13, 0.38, 0.71][i]);
        n++
      )
        tick(world);
      assert.ok(
        i === 4
          ? a.action === "浮升換氣" && a.timer === 14
          : i === 3
            ? a.action === "進食"
            : a.t > 0,
      );
      if ((pods || paddles || mosas) && i >= 3) {
        // Enter the feeding/breathing action before sampling the settled pose.
        arrivals[i] = structuredClone(world);
        for (let j=0; j<4; j++) tick(world);
      }
      samples.push(structuredClone(world));
    }
    const images = await p.evaluate(
      async ({ samples, length, fossil, paddles, mosas, pods, arrivals }) => {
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
        const images = [], strokes = [];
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
          const m = root?.getChildMeshes().find((m) => m.skeleton);
          if (
            root.metadata.lod !== "" ||
            !m?.skeleton.bones.some(
              (b) => b.name === (pods ? "spiracle" : mosas ? "flukeTip" : paddles ? "cervical5" : fossil ? "hypocaudal" : "branchial_1_4"),
            )
          )
            throw Error("wrong swimmer");
          if (
            ![
              m.material.bumpTexture,
              m.material.albedoTexture,
              m.material.metallicTexture,
            ].every((t) => t?.isReady())
          )
            throw Error("PBR failed");
          if (fossil && i === 4 && !(root.position.y > images.initialY + 0.21))
            throw Error("no surfacing");
          v.cam.alpha = Math.PI - root.rotation.y + 1.47;
          v.cam.beta = i === 0 ? 0.53 : fossil && i < 3 ? 0.735 : 1.045;
          if (pods || paddles || mosas) {
            v.cam.alpha = Math.PI - root.rotation.y + [1.47, 1.04, 1.78, 1.26, 1.47][i];
            v.cam.beta = [.44,.81,.68,1.04,.79][i];
          }
          v.cam.radius = length * (pods || paddles || mosas ? 1.17 : 1.31);
          draw();
          if (pods && i<3) {
            const tip = m.skeleton.bones.find(b=>b.name==="fluke1_tip").getTransformNode();
            const local = tip.computeWorldMatrix(true).multiply(root.computeWorldMatrix(true).clone().invert());
            strokes.push(local.getTranslation().y);
            if (i===2 && Math.max(...strokes)-Math.min(...strokes)<length*.012)
              throw Error("immobile flukes "+strokes);
          }
          if (mosas && i<3) {
            const tip = m.skeleton.bones.find(b=>b.name==="flukeTip").getTransformNode();
            const local = tip.computeWorldMatrix(true).multiply(root.computeWorldMatrix(true).clone().invert());
            strokes.push(local.getTranslation().z);
            if (i===2 && Math.max(...strokes)-Math.min(...strokes)<length*.012)
              throw Error("immobile caudal lobe "+strokes);
          }
          if (paddles && i<3) {
            const tip = m.skeleton.bones.find(b=>b.name==="pectoral1_tip").getTransformNode();
            strokes.push(tip.computeWorldMatrix(true).getTranslation().y-root.position.y);
            if (i===2 && Math.max(...strokes)-Math.min(...strokes)<length*.009)
              throw Error("forelimb frozen "+strokes);
          }
          if (i === 0) images.initialY = root.position.y;
          images.push(
            v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.96)
              .split(",")[1],
          );
        }
        return images;
      },
      { samples, length, fossil, paddles, mosas, pods, arrivals },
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
