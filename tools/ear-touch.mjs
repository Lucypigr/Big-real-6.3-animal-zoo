import { elephants, elephantModels } from "../src/elephants.ts";

import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/ears258";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 700, height: 416 },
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
  const tap = async (name) => {
    console.log(name);
    await p.getByRole("button", { name, exact: true }).tap();
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3887") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await p.evaluate(() => {
    lab.v.quality(0);
  });
  for (const name of elephants) {
    if (process.env.SPECIES && !process.env.SPECIES.split(",").includes(name))
      continue;
    const { asset, length } = elephantModels[name];
    await tap("存檔");
    await tap(name + "園");

    for (const label of [
      "營運",
      "園區氣象",
      "啟用四季循環",
      "返回營運",
      "動物清單",
      name + " 1",
    ]) {
      if (label === "返回營運")
        await p.evaluate(() =>
          Object.assign(lab.world().climate, { region: 4, seed: 4 }),
        );
      await tap(label);
    }
    await p.waitForFunction(() =>
      document.querySelector("#needs")?.textContent.includes("扇耳"),
    );
    await p.screenshot({ path: out + "/" + asset + "-panel.jpg" });
    await tap("頭部特寫");
    await tap("全園");
    const w = await p.evaluate(() => lab.world());
    const samples = [];
    for (let i = 1; i <= 15; i++) {
      tick(w);
      if (i % 2) samples.push(structuredClone(w));
    }
    const data = await p.evaluate(
      async ({ samples, length }) => {
        const v = lab.v,
          world = lab.world();
        const root = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata?.id === 1,
          );
        const draw = () => {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        };
        v.focus(1);
        for (let i = 0; i < 140; i++) {
          if (root()?.metadata.lod === "" && v.scene.isReady()) break;
          await new Promise((r) => setTimeout(r, 65));
        }
        if (root()?.metadata.lod !== "") throw Error("missing near");
        const m = root()
          .getChildMeshes()
          .find((m) => m.skeleton);
        const joints = m.skeleton.bones.filter(
          (b) => /^ear_[12]_[lr]$/.test(b.name) || b.name === "trunk11",
        );
        if (joints.length !== 5) throw Error("ear joints");
        const pose = () =>
          Object.fromEntries(
            joints.map((b) => [
              b.name,
              b.getTransformNode().rotationQuaternion.asArray().slice(),
            ]),
          );
        const frames = [];
        for (const s of samples) {
          Object.assign(world, s);
          v.cam.alpha = Math.PI - root().rotation.y + 1.31;
          v.cam.beta = 1.31;
          v.cam.radius = length * 1.36;
          world.climate.seed = 1;
          draw();
          draw();
          const cool = pose();
          world.climate.seed = 4;
          draw();
          const hot = pose();
          draw();
          frames.push({
            cool,
            hot,
            repeat: pose(),
            image: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.94)
              .split(",")[1],
          });
        }
        return frames;
      },
      { samples, length },
    );
    const diff = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
    for (const [i, d] of data.entries()) {
      fs.writeFileSync(
        out + "/" + asset + i + ".jpg",
        Buffer.from(d.image, "base64"),
      );
      assert.ok(diff(d.hot.trunk11, d.cool.trunk11) < 1e-5);
      for (const k in d.hot)
        assert.ok(diff(d.hot[k], d.repeat[k]) < 1e-5, "paused " + k);
    }
    const delta = Object.keys(data[0].hot)
      .filter((k) => k !== "trunk11")
      .map((k) => Math.max(...data.map((d) => diff(d.hot[k], d.cool[k]))));
    console.log(name, delta);
    assert.ok(delta.every((n) => n > 0.001));
    await tap("全園");
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await browser.close();
}
