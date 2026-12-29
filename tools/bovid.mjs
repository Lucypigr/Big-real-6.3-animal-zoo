import { bovids } from "../src/bovids.ts";
import { catalog, tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/bovids";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 832, height: 496 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const state = () => p.evaluate(() => lab.world());
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  for (const species of bovids) {
    if (
      process.env.SPECIES &&
      !process.env.SPECIES.split(",").includes(species)
    )
      continue;
    await tap("存檔");
    await tap(species + "園");
    const w = await state();
    assert.equal(w.animals.length, 2);
    assert.ok(w.animals.every((a) => a.species === species));
    await tap("追蹤");
    const a = w.animals[1],
      samples = [];
    for (const [action, offset] of [
      ["飲水", 15],
      ["覓食", 6],
      ["覓食", 6],
      ["進食", 17],
    ]) {
      for (let n = 0; n < 1000 && a.action !== action; n++) tick(w);
      // On a bovid shore approach, retain the first crouching tick so the
      // walk-to-drink blend has elapsed at the capture instant.
      const approach = action === "飲水" ? 9 : 0;
      for (let n = 0; n < approach; n++) tick(w);
      samples.push(structuredClone(w));
      for (let n = approach; n < offset; n++) tick(w);
      assert.equal(a.action, action);
      samples.push(structuredClone(w));
    }
    const images = await p.evaluate(
      async ({ samples, length }) => {
        const v = lab.v,
          out = [];
        const actor = () =>
          v.scene.transformNodes.find(
            (n) =>
              n.name === "actor" && n.metadata.id === samples[0].animals[1].id,
          );
        function draw() {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        }
        v.focus(samples[0].animals[1].id);
        for (const [step, sample] of samples.entries()) {
          Object.assign(lab.world(), sample);
          for (let i = 0; i < 150; i++) {
            draw();
            if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
            await new Promise((r) => setTimeout(r, 50));
          }
          if (actor()?.metadata.lod !== "") throw Error("near rig missing");
          if (step % 2 === 0) continue;
          const mesh = actor()
            .getChildMeshes()
            .find((m) => m.skeleton);
          if (mesh.skeleton.bones.length !== 76) throw Error("wrong skeleton");
          {
            const crown = (id) =>
              v.scene.transformNodes
                .find((n) => n.name === "actor" && n.metadata.id === id)
                ?.getChildMeshes()
                .find((m) => m.skeleton)
                ?.skeleton.bones.find((b) => b.name === "horn_l")
                .getTransformNode()?.scaling.x;
            if (
              Math.abs(actor().scaling.x - length / 2.4) > 0.001 ||
              crown(2) !== 1 ||
              !(Math.abs(crown(1) - 0.92) <= 0.001)
            )
              throw Error(
                "bovid scale or horn state " +
                  [actor().scaling.x, crown(1), crown(2)],
              );
          }
          v.cam.alpha =
            Math.PI - actor().rotation.y + (step === 3 ? 2.11 : 1.18);
          v.cam.beta = 1.33;
          if (
            ![
              mesh.material.albedoTexture,
              mesh.material.bumpTexture,
              mesh.material.metallicTexture,
            ].every((tex) => tex?.isReady())
          )
            throw Error("missing PBR layers");
          v.cam.radius = length * 1.82;
          draw();
          out.push(
            v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.96)
              .split(",")[1],
          );
        }
        return out;
      },
      {
        samples,
        length: catalog[species].length,
      },
    );
    images.forEach((img, i) =>
      fs.writeFileSync(
        out + "/" + catalog[species].asset + i + ".jpg",
        Buffer.from(img, "base64"),
      ),
    );
    console.log(
      species,
      samples.map((w) => w.animals[1].action),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
