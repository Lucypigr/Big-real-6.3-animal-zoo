import { ceratopsians, ceratopsianModels } from "../src/ceratopsians.ts";
import { dromaeosaurs, dromaeosaurModels } from "../src/dromaeosaurs.ts";
import { pterosaurs, pterosaurModels } from "../src/pterosaurs.ts";
import raptors from "../src/raptors.json" with { type: "json" };
import { elephants, isElephant } from "../src/elephants.ts";
import { primates } from "../src/primates.ts";
import { seniorAt } from "../src/growth.ts";
import { catalog } from "../src/world.ts";

import { demo, tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/elder107";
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
  for (const name of process.argv.includes("--crowns")
    ? [...ceratopsians, ...dromaeosaurs]
    : process.argv.includes("--cliff")
      ? pterosaurs
      : process.argv.includes("--raptors")
        ? Object.keys(raptors)
        : [...primates, ...elephants]) {
    if (process.env.SPECIES && !process.env.SPECIES.split(",").includes(name))
      continue;
    const { asset } = catalog[name];
    const world = demo(name);
    await p.evaluate((w) => {
      const s = lab.world();
      for (const k of Object.keys(s)) delete s[k];
      Object.assign(s, w);
      lab.v.reset();
    }, world);
    const a = world.animals[0];
    world.time = seniorAt(a);
    for (let t = 0; t < 600 && !(a.action === "覓食" && a.t > 0.26); t++)
      tick(world);
    assert.ok(a.action === "覓食" && a.t > 0.26, name);
    const samples = [structuredClone(world)];
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 3; j++) tick(world);
      samples.push(structuredClone(world));
    }
    const images = await p.evaluate(
      async ({ samples, big, span }) => {
        const v = lab.v;
        const actor = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata?.id === 1,
          );
        const draw = () => {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        };
        const images = [];
        const first = samples[0],
          adult = structuredClone(first);
        adult.animals[0].adultSince = adult.time;
        v.focus(1);
        let material;
        for (const [i, snapshot] of [adult, ...samples].entries()) {
          Object.assign(lab.world(), snapshot);
          for (let n = 0; n < 120; n++) {
            draw();
            if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
            await new Promise((r) => setTimeout(r, 55));
          }
          const root = actor(),
            mesh = root.getChildMeshes().find((m) => m.skeleton);
          if (
            root.metadata.lod !== "" ||
            ![
              mesh.material.bumpTexture,
              mesh.material.albedoTexture,
              mesh.material.metallicTexture,
            ].every((t) => t?.isReady())
          )
            throw Error("near PBR unavailable");
          if (i === 0) material = mesh.geometry;
          else if (material === mesh.geometry)
            throw Error("age colour missing");
          const head = mesh.skeleton.bones
            .find((b) => b.name === "head")
            .getTransformNode()
            .computeWorldMatrix(true)
            .getTranslation();
          v.cam.setTarget(head);
          v.cam.alpha = Math.PI - root.rotation.y + 0.69;
          v.cam.beta = 1.42;
          v.cam.lowerRadiusLimit = 0.08;
          v.cam.radius = span ? span * 0.253 : big ? 3.52 : 0.326;
          v.engine.beginFrame();
          v.scene.render();
          v.engine.endFrame();
          images.push(
            v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.96)
              .split(",")[1],
          );
        }
        return images;
      },
      {
        samples,
        big: isElephant(name),
        span:
          ceratopsianModels[name]?.length * 1.96 ||
          dromaeosaurModels[name]?.length * 1.33 ||
          raptors[name]?.span ||
          pterosaurModels[name]?.span * 1.24,
      },
    );
    images.forEach((img, i) =>
      fs.writeFileSync(
        out + "/" + asset + i + ".jpg",
        Buffer.from(img, "base64"),
      ),
    );
    console.log(
      name,
      samples.map((s) => [s.time, s.animals[0].action]),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
