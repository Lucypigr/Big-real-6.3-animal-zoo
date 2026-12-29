import { chromium } from "playwright";
import { demo, catalog, tick, N } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 640, height: 384 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 240));
  });
  p.setDefaultTimeout(80000);
  await p.goto((process.env.URL || "http://localhost:4173") + "/?gl2&lab");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await p.tap("#pause");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  for (const [species, c] of Object.entries(catalog)) {
    if (c.domain === "水生") continue;
    const bird = c.domain === "飛行";
    if (process.env.BIRDS && !bird) continue;
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(c.asset))
      continue;
    const w = demo(species);
    const start = bird ? 167 : c.asset === "river" ? 12 : 41;
    while (w.time < start) tick(w);
    const states = [];
    for (let i = 0; i <= 10; i++) {
      // The beak reaches over the edge. Travel stops short of the tray centre.
      const span = bird ? 3 - c.length * 0.42 : 3;
      const t = start + (i * c.stride) / (span * c.speed);
      while (w.time < Math.floor(t)) tick(w);
      const a = w.animals[0];
      assert.ok(!a.passage && a.path[0] === a.p + (bird ? N : -1) && a.t > 0);
      if (bird) assert.equal(w.land[a.path[0]].type, "食臺");
      states.push({ world: structuredClone(w), fraction: t - w.time });
    }
    const result = await p.evaluate(
      async ({ states, c, bird }) => {
        const v = lab.v;
        Object.assign(lab.world(), states[0].world);
        v.reset();
        v.focus(1);
        v.cam.alpha = bird ? 0.17 : -1.45;
        v.cam.beta = 1.41;
        v.cam.radius = bird ? c.length * 1.08 : 3.85;
        const draw = (f) => {
          v.engine.beginFrame();
          v.draw(0, f);
          v.engine.endFrame();
        };
        const actor = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata.id === 1,
          );
        for (let i = 0; i < 80; i++) {
          draw(0);
          if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
          await new Promise((r) => setTimeout(r, 90));
        }
        if (actor()?.metadata.lod !== "" || !v.scene.isReady())
          throw Error("no rig");
        return states.map(({ world, fraction }) => {
          Object.assign(lab.world(), world);
          draw(fraction);
          const a = actor(),
            bones = a.getChildMeshes().find((m) => m.skeleton).skeleton.bones;
          if (
            bird &&
            a
              .getChildMeshes()
              .find((m) => m.skeleton)
              .morphTargetManager.getTarget(0).influence < 0.99
          )
            throw Error("wings not folded during ground stride");
          const feet = bones
            .filter((b) =>
              bird ? b.name.startsWith("Foot_") : b.name.endsWith("Foot"),
            )
            .map((b) => b.getTransformNode().absolutePosition.asArray());
          if (JSON.stringify(lab.world()) !== JSON.stringify(world))
            throw Error("world changed");
          return {
            along: bird ? a.position.z : -a.position.x,
            height: a.position.y,
            feet,
            image: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.94)
              .split(",")[1],
          };
        });
      },
      { states, c, bird },
    );
    const keys = result.map(({ along, height, feet }) => ({
      along,
      height,
      feet,
    }));
    console.log(c.asset, start, keys.at(-1).along - keys.at(0).along);
    assert.ok(
      Math.abs(keys.at(-1).along - keys.at(0).along - c.stride) < 0.001,
    );
    assert.equal(keys[0].feet.length, bird ? 2 : 4);
    if (bird)
      assert.ok(
        keys.every((k) => Math.abs(k.height) < 0.0001),
        "early rise before feeder",
      );
    const lift = keys[0].feet.map((_, i) => {
      const heights = keys.map((k) => k.feet[i][1] - k.height);
      return Math.max(...heights) - Math.min(...heights);
    });
    console.log("lift", lift);
    assert.ok(lift.every((h) => h > 0.012));
    fs.writeFileSync(out + "/" + c.asset + ".json", JSON.stringify(keys));
    result.forEach(({ image }, i) =>
      fs.writeFileSync(
        out + "/" + c.asset + i + ".jpg",
        Buffer.from(image, "base64"),
      ),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
