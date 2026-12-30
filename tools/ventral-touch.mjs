import { catsharks, reefModels } from "../src/catsharks.ts";
import { skates } from "../src/skates.ts";
import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/ventral222";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 640, height: 360 },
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
  await p.goto((process.env.URL || "http://127.0.0.1:4835") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  for (const name of [skates[0], ...catsharks, ...skates.slice(1)]) {
    if (process.env.SPECIES && !process.env.SPECIES.split(",").includes(name))
      continue;
    const { asset } = reefModels[name];
    console.log(name);
    await tap("存檔");
    await tap(name + "池");
    await tap("營運");
    await tap("動物清單");
    await tap(name + " 1");
    await tap("腹側觀察");
    const w = await p.evaluate(() => lab.world()),
      a = w.animals[0];
    assert.equal(a.species, name);
    for (let n = 0; n < 2400 && a.mealSource === undefined; n++) tick(w);
    assert.equal(a.action, "進食");
    const samples = [];
    for (let i = 0; i <= 30; i++) {
      if ([0, 8, 12, 16, 22, 26, 30].includes(i))
        samples.push(structuredClone(w));
      tick(w);
    }
    const frames = await p.evaluate(async (samples) => {
      const v = lab.v,
        id = samples[0].animals[0].id;
      const actor = () =>
        v.scene.transformNodes.find(
          (n) => n.name === "actor" && n.metadata?.id === id,
        );
      function draw() {
        v.engine.beginFrame();
        v.draw(0, 0);
        v.engine.endFrame();
      }
      Object.assign(lab.world(), samples[0]);
      for (let i = 0; i < 150; i++) {
        draw();
        if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
        await new Promise((r) => setTimeout(r, 50));
      }
      const frames = [];
      for (const s of samples) {
        Object.assign(lab.world(), s);
        draw();
        const t = 35 - s.animals[0].timer;
        const ration = v.scene.meshes.find(
          (m) => m.name === "floating feed" && m.metadata?.recipient === id,
        );
        const mesh = actor()
          .getChildMeshes()
          .find((m) => m.skeleton);
        const jaw = mesh.skeleton.bones
          .find((b) => b.name === "dentary")
          .getTransformNode();
        const frame = {
          t,
          lod: actor().metadata.lod,
          beta: v.cam.beta,
          enabled: ration.isEnabled(),
          gap: ration.position.subtract(v.cam.target).length(),
          q: jaw.rotationQuaternion.asArray(),
        };
        if ([8, 12, 16, 22, 26].includes(t))
          frame.img = v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.94)
            .split(",")[1];
        frames.push(frame);
      }
      return frames;
    }, samples);
    for (const f of frames)
      if (f.img) {
        fs.writeFileSync(
          out + "/" + asset + "-" + f.t + ".jpg",
          Buffer.from(f.img, "base64"),
        );
        delete f.img;
      }
    fs.writeFileSync(out + "/" + asset + ".json", JSON.stringify(frames));
    console.log(frames.map((f) => [f.t, f.gap.toFixed(4), f.beta]));
    assert.ok(frames[2].q.some((v, i) => Math.abs(v - frames[3].q[i]) > 0.01));
    for (const f of frames) {
      assert.equal(f.lod, "");
      assert.ok(f.beta > 2);
      if ([12, 16, 22].includes(f.t)) assert.ok(f.enabled && f.gap < 0.0001);
      if (f.t === 30) assert.equal(f.enabled, false);
    }
    await tap("全身");
    assert.ok(
      await p.evaluate(
        () =>
          lab.v.cam.upperBetaLimit < 1.5 && lab.v.cam.upperRadiusLimit === 76,
      ),
    );
    await tap("全園");
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await browser.close();
}
