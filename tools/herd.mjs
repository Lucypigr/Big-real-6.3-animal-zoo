import { cervids } from "../src/equids.ts";
const deer = process.env.DEER === "1";
import { foxes } from "../src/foxes.ts";
const fox = process.env.FOX === "1";
import { fossilNames, isPermian } from "../src/permian.ts";
const ancient = process.env.PERMIAN === "1";
import { catalog, tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out =
  process.env.OUT ||
  (fox ? "/tmp/fox116" : ancient ? "/tmp/permian114" : "/tmp/herd112");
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
  for (const species of deer
    ? cervids
    : fox
      ? foxes
      : ancient
        ? fossilNames
        : ["平原斑馬", "格氏斑馬", "山斑馬"]) {
    await tap("存檔");
    await tap(species + "園");
    const w = await state();
    assert.equal(w.animals.length, 2);
    assert.ok(w.animals.every((a) => a.species === species));
    await tap("追蹤");
    const a = w.animals[deer ? 1 : 0],
      samples = [];
    for (const [action, offset] of deer && process.env.SHORE === "1"
      ? [
          ["飲水", 15],
          ["覓食", 6],
        ]
      : ancient
        ? [
            ["飲水", 15],
            ["覓食", 12],
            ["覓食", 9],
            ["進食", 11],
          ]
        : [
            ["飲水", 15],
            ["覓食", 6],
            ["覓食", 6],
            ["進食", 17],
          ]) {
      for (let n = 0; n < 1000 && a.action !== action; n++) tick(w);
      // On a fox or deer shore approach, retain the first crouching tick so the
      // walk-to-drink blend has elapsed at the capture instant.
      const approach = (fox || deer) && action === "飲水" ? 9 : 0;
      for (let n = 0; n < approach; n++) tick(w);
      samples.push(structuredClone(w));
      for (let n = approach; n < offset; n++) tick(w);
      assert.equal(a.action, action);
      samples.push(structuredClone(w));
    }
    const images = await p.evaluate(
      async ({ samples, ancient, length, fox, deer }) => {
        const v = lab.v,
          out = [];
        const actor = () =>
          v.scene.transformNodes.find(
            (n) =>
              n.name === "actor" &&
              n.metadata.id === samples[0].animals[deer ? 1 : 0].id,
          );
        function draw() {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        }
        v.focus(samples[0].animals[deer ? 1 : 0].id);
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
          if (
            mesh.skeleton.bones.length !==
            (deer ? 66 : fox ? 53 : ancient ? 19 : 56)
          )
            throw Error("wrong skeleton");
          if (deer) {
            const crown = (id) =>
              v.scene.transformNodes
                .find((n) => n.name === "actor" && n.metadata.id === id)
                ?.getChildMeshes()
                .find((m) => m.skeleton)
                ?.skeleton.bones.find((b) => b.name === "antler_l")
                .getTransformNode()?.scaling.x;
            if (
              Math.abs(actor().scaling.x - length / 2.4) > 0.001 ||
              crown(2) !== 1 ||
              !(crown(1) < 0.002)
            )
              throw Error(
                "deer scale or antler state " +
                  [actor().scaling.x, crown(1), crown(2)],
              );
          }
          v.cam.alpha =
            Math.PI - actor().rotation.y + (deer && step === 3 ? 2.11 : 1.42);
          v.cam.beta = 1.33;
          if (ancient) {
            const neck = mesh.skeleton.bones.find((b) => b.name === "cervical");
            if (
              !neck?.getTransformNode() ||
              Math.abs(actor().scaling.x - length / 4) > 0.001
            )
              throw Error("rig or scale");
          }
          if (
            fox &&
            (Math.abs(actor().scaling.x - length / 3.65) > 0.001 ||
              !mesh.skeleton.bones.some((b) => b.name === "ear_tip_l"))
          )
            throw Error("wrong fox adapter");
          v.cam.radius = deer
            ? length * 1.65
            : fox
              ? length * 1.36
              : ancient
                ? length * 1.14
                : 3.8;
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
        deer,
        fox,
        ancient: isPermian(species),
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
      samples.map((w) => w.animals[deer ? 1 : 0].action),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
