import { elephants, elephantModels } from "../src/elephants.ts";

import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/elephant";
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
  for (const name of elephants) {
    if (process.env.SPECIES && !process.env.SPECIES.split(",").includes(name))
      continue;
    const { asset, length } = elephantModels[name];
    await tap("更多");
    await tap("示範園區");
    await tap(name + "園");
    console.log(name, "已載入示範園");
    const world = await p.evaluate(() => lab.world());
    assert.equal(world.animals[0].species, name);
    const a = world.animals[0],
      samples = [];
    while (a.action !== "飲水" && world.time < 2000) tick(world);
    assert.equal(a.timer, 30);
    for (let i = 0; i < 30; i++) {
      if ([0, 6, 12, 15, 17, 19, 21, 23, 24, 26, 28, 29].includes(i))
        samples.push(structuredClone(world));
      tick(world);
    }
    const data = await p.evaluate(
      async ({ samples, length }) => {
        const v = lab.v,
          id = samples[0].animals[0].id;
        const draw = () => {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        };
        const actor = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata?.id === id,
          );
        v.focus(id);
        Object.assign(lab.world(), samples[0]);
        for (let i = 0; i < 140; i++) {
          draw();
          if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
          await new Promise((r) => setTimeout(r, 60));
        }
        const root = actor(),
          V = root.position.constructor;
        const mesh = root.getChildMeshes().find((m) => m.skeleton);
        if (
          !mesh ||
          root.metadata.lod !== "" ||
          ![
            mesh.material.bumpTexture,
            mesh.material.albedoTexture,
            mesh.material.metallicTexture,
          ].every((t) => t?.isReady())
        )
          throw Error("model not ready");
        const bone = (n) => mesh.skeleton.bones.find((b) => b.name === n);
        const pos = (n) => bone(n).getTransformNode().computeWorldMatrix(true);
        const local = V.TransformCoordinates(
          new V(2.891, 0.089, 0),
          bone("trunk11").getAbsoluteInverseBindMatrix(),
        );
        v.cam.alpha = Math.PI - root.rotation.y + 1.36;
        v.cam.beta = 1.33;
        v.cam.radius = length * 1.42;
        return samples.map((s) => {
          Object.assign(lab.world(), s);
          draw();
          const tip = V.TransformCoordinates(local, pos("trunk11")),
            mouth = pos("mouth").getTranslation();
          return {
            time: s.time,
            height: tip.y - root.position.y,
            gap: V.Distance(tip, mouth),
            image: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.92)
              .split(",")[1],
          };
        });
      },
      { samples, length },
    );
    const points = data.map(({ image, ...row }, i) => {
      fs.writeFileSync(
        out + "/" + asset + "-" + String(i).padStart(2, "0") + ".jpg",
        Buffer.from(image, "base64"),
      );
      return row;
    });
    fs.writeFileSync(out + "/" + asset + ".json", JSON.stringify(points));
    console.log(name, points.map((r) => r.gap.toFixed(2)).join(" "));
    await tap("全園");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
