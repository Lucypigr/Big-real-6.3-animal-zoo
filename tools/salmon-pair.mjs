import { demo, tick } from "../src/world.ts";
import { begin } from "../src/family.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
import salmonids from "../src/salmonids.json" with { type: "json" };
import { signals } from "../src/nuptial.ts";
const out = process.env.OUT || "/tmp/salmon101";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const state = () => p.evaluate(() => lab.world());
  await tap("暫停");
  const samples = [];
  for (const [species, profile] of Object.entries(salmonids)) {
    if (process.env.MOTION) {
      if (species !== "北極茴魚") continue;
      const before = demo(species, false, true),
        pair = structuredClone(before);
      assert.equal(begin(pair, 1, 2), "");
      samples.push({ before, pair, profile });
      continue;
    }
    await tap("存檔");
    await tap(species + "繁育池");
    const before = await state();
    await tap("營運");
    await tap("繁育與家譜");
    await tap(species + " 1 · 雌 · 成年");
    await tap("與 雄 2 配對");
    assert.ok(
      (await p.locator("#brood").innerText()).includes(signals[species]),
    );
    await p.screenshot({ path: out + "/" + profile.asset + "-panel.jpg" });
    const pair = await state();
    samples.push({ before, pair, profile });
    await tap("取消配對");
    assert.deepEqual(await state(), before);
    await tap("與 雄 2 配對");
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), pair);
    console.log(species, "touch/reload");
  }
  await p.setViewportSize({ width: 800, height: 500 });
  await p.evaluate(() => lab.v.engine.stopRenderLoop());
  for (const sample of samples) {
    const motion = [];
    if (sample.profile.asset === "grayling") {
      const w = structuredClone(sample.pair);
      for (let i = 0; i <= 32; i++) {
        if (i % 4 === 0) motion.push(structuredClone(w));
        tick(w);
      }
    }
    const images = await p.evaluate(
      async ({ before, pair, profile, motion }) => {
        const { v } = lab,
          shots = [];
        Object.assign(lab.world(), before);
        v.reset();
        const draw = () => {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        };
        v.focus(2);
        v.cam.alpha = -1.5;
        v.cam.beta = 1.24;
        v.cam.radius = profile.length * 1.09;
        const actor = () =>
          v.scene.transformNodes.find(
            (m) => m.name === "actor" && m.metadata.id === 2,
          );
        for (let k = 0; k < 60; k++) {
          draw();
          if (
            actor()?.metadata.lod === "" &&
            actor()
              .getChildMeshes()
              .find((m) => m.skeleton)
              ?.isReady(true)
          )
            break;
          await new Promise((r) => setTimeout(r, 80));
        }
        if (actor()?.metadata.lod !== "") throw Error("no close model");
        const surface = () =>
          actor()
            .getChildMeshes()
            .find((m) => m.skeleton).geometry;
        const initial = surface().getVerticesData("color").slice();
        const heights = [];
        for (const w of [before, pair, before, ...motion]) {
          Object.assign(lab.world(), w);
          draw();
          draw();
          const colors = surface().getVerticesData("color");
          if (initial.every((v, i) => colors[i] === v) !== (w === before))
            throw Error("colour mismatch");
          if (motion.includes(w)) {
            const bone = actor()
              .getChildMeshes()
              .find((m) => m.skeleton)
              .skeleton.bones.find((b) => b.name === "dorsal_6");
            heights.push(bone.getTransformNode().scaling.y);
          }
          shots.push(
            v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.96)
              .split(",")[1],
          );
        }
        if (
          motion.length &&
          Math.max(...heights) - Math.min(...heights) < 0.045
        )
          throw Error("motion missing " + heights);
        return shots;
      },
      { ...sample, motion },
    );
    images.forEach((s, i) =>
      fs.writeFileSync(
        out + "/" + sample.profile.asset + "-" + i + ".jpg",
        Buffer.from(s, "base64"),
      ),
    );
    console.log(sample.profile.asset, "rendered");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
