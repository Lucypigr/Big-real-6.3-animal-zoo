// Replay complete fixed ticks through the game's own camera, skin and habitat.
import { chromium } from "playwright";
import { demo, tick } from "../src/world.ts";
import fish from "../src/salmonids.json" with { type: "json" };
import fs from "node:fs";
import assert from "node:assert/strict";
const profiles =
  process.env.ONLY === "takhi"
    ? { 普氏野馬: { asset: "takhi" } }
    : process.env.ALL_PONDS
      ? { ...fish, 錦鯉: { asset: "koi" } }
      : fish;
const out = process.env.OUT || "/tmp/swim66";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 800, height: 460 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(90000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await p.tap("#pause");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  for (const [name, profile] of Object.entries(profiles)) {
    if (
      process.env.ONLY &&
      !process.env.ONLY.split(",").includes(profile.asset)
    )
      continue;
    const dir = out + "/" + profile.asset;
    fs.mkdirSync(dir, { recursive: true });
    const w = demo(name),
      actions = new Set();
    const begin = w.land.reduce(
      (s, c) => s + (c.type === "食臺" ? c.stock : 0),
      0,
    );
    // For a batch review keep the game clock and all resource transactions,
    // but render only entry, approach, rise, bite, release and departure.
    const sampled = !!process.env.KEYFRAMES;
    let feeding = -1;
    const samples = [];
    for (let frame = 0; frame < 106; frame++) {
      const a = w.animals[0];
      actions.add(a.action);
      if (a.action === "進食" && feeding < 0) feeding = frame;
      if (
        sampled &&
        ![0, 1, 5, 14, 26].includes(frame) &&
        (feeding < 0 ||
          ![0, 4, 9, 14, 19, 24, 29, 34, 38].includes(frame - feeding))
      ) {
        tick(w);
        continue;
      }
      samples.push({ frame, action: a.action, timer: a.timer });
      const jpeg = await p.evaluate(
        async ({ w, sampled }) => {
          const { v } = lab;
          Object.assign(lab.world(), w);
          if (!w.time) {
            v.reset();
            v.focus(w.animals[0].id, 0, sampled);
            v.cam.alpha = -Math.PI / 2;
            const horse = w.animals[0].species === "普氏野馬";
            if (horse) v.cam.alpha = -1.04;
            v.cam.beta = horse ? 1.37 : 1.05;
            if (!sampled) v.cam.radius = horse ? 4.32 : 0.78;
            else v.cam.alpha = -2.08;
          }
          const render = () => {
            v.engine.beginFrame();
            v.draw(0, 0);
            v.engine.endFrame();
          };
          render();
          if (!w.time) {
            const selected = () =>
              v.scene.transformNodes.find(
                (n) => n.name === "actor" && n.metadata.id === w.animals[0].id,
              );
            for (let i = 0; i < 100; i++) {
              if (selected()?.metadata.lod === "" && v.scene.isReady()) break;
              await new Promise((r) => setTimeout(r, 60));
              render();
            }
            const m = selected()
              .getChildMeshes()
              .find((m) => m.skeleton);
            if (
              selected().metadata.lod !== "" ||
              !m.material.bumpTexture?.isReady() ||
              !m.material.metallicTexture?.isReady() ||
              !m.material.albedoTexture?.isReady()
            )
              throw Error("PBR not ready");
            render();
          }
          return v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.95)
            .split(",")[1];
        },
        { w, sampled },
      );
      fs.writeFileSync(
        dir + "/" + String(frame).padStart(3, "0") + ".jpg",
        Buffer.from(jpeg, "base64"),
      );
      tick(w);
    }
    assert.ok(actions.has("進食") && actions.has("覓食"));
    assert.ok(
      w.land.reduce((s, c) => s + (c.type === "食臺" ? c.stock : 0), 0) < begin,
    );
    if (sampled) {
      assert.ok(samples.some((x) => x.action === "進食" && x.timer < 10));
      fs.writeFileSync(
        dir + "/frames.json",
        JSON.stringify(samples, null, 2) + "\n",
      );
    }
    console.log(name, [...actions]);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
