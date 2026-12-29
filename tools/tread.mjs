import { chromium } from "playwright";
import { demo, catalog, tick } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/grass42";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 760, height: 428 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3, null, {
    timeout: 90000,
  });
  await p.tap("#pause");
  await p.evaluate(() => lab.v.engine.stopRenderLoop());
  for (const [name, c] of Object.entries(catalog)) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(c.asset))
      continue;
    const w = demo(name);
    w.animals.length = 1;
    w.open = false;
    const frames = [];
    const fish = c.domain === "水生",
      bird = c.domain === "飛行";
    const times = fish
      ? [1, 22, 45]
      : bird
        ? [1, 15, 32, 44, 58, 72, 87, 91, 98]
        : c.asset === "river"
          ? [1, 7, 14, 21, 28, 35, 42, 49, 56]
          : [1, 15, 32, 38, 44, 50, 56, 62, 68];
    for (let i = 1; i <= times.at(-1); i++) {
      tick(w);
      if (times.includes(i)) frames.push(structuredClone(w));
    }
    const data = await p.evaluate(
      async ({ frames, fish, bird }) => {
        const v = lab.v,
          world = lab.world();
        Object.assign(world, frames[0]);
        v.reset();
        v.focus(1);
        const grass = v.scene.getMeshByName("meadow");
        const original = grass.getVerticesData("position").slice();
        v.cam.radius = fish ? 1.15 : bird ? 1.94 : 3.46;
        v.cam.beta = fish ? 0.94 : 1.41;
        v.cam.alpha = -1.77;
        const draw = () => {
          v.engine.beginFrame();
          v.draw(1, 0);
          v.engine.endFrame();
        };
        const node = () =>
          v.scene.transformNodes.find(
            (m) => m.name === "actor" && m.metadata.id === 1,
          );
        for (let i = 0; i < 100; i++) {
          draw();
          if (node()?.metadata.lod === "" && v.scene.isReady()) break;
          await new Promise((r) => setTimeout(r, 70));
        }
        const rows = [];
        for (const w of frames) {
          Object.assign(world, w);
          const before = JSON.stringify(world);
          draw();
          if (before !== JSON.stringify(world))
            throw Error("render changed state");
          const pos = grass.getVerticesData("position");
          let reduced = 0,
            max = 0;
          for (let i = 0; i < pos.length; i += 15) {
            if (
              pos[i + 1] !== original[i + 1] ||
              pos[i + 4] !== original[i + 4]
            )
              throw Error("detached root");
            const delta = original[i + 13] - pos[i + 13];
            if (delta > 0.001) reduced++;
            max = Math.max(max, delta);
          }
          if (bird) {
            const skeleton = node()
              .getChildMeshes()
              .find((m) => m.skeleton).skeleton;
            const anchor = skeleton.bones
              .find((b) => b.name === "wing_1_L")
              .getTransformNode()
              .computeWorldMatrix(true)
              .getTranslation();
            const vector = anchor.constructor;
            const point = vector.Project(
              anchor,
              node().getWorldMatrix().constructor.Identity(),
              v.scene.getTransformMatrix(),
              v.cam.viewport.toGlobal(
                v.engine.getRenderWidth(),
                v.engine.getRenderHeight(),
              ),
            );
            if (
              point.y < 0 ||
              point.y > v.engine.getRenderHeight() ||
              point.x < 0 ||
              point.x > v.engine.getRenderWidth()
            )
              throw Error("shoulder off screen at " + w.time);
          }
          rows.push({
            time: w.time,
            action: w.animals[0].action,
            reduced,
            max,
            image: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.95)
              .split(",")[1],
          });
        }
        const gl = v.engine.getRenderingCanvas().getContext("webgl2");
        const buffer = grass
          .getVertexBuffer("position")
          .getBuffer().underlyingResource;
        const read = new Float32Array(original.length);
        gl.bindBuffer(gl.COPY_READ_BUFFER, buffer);
        gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, read);
        gl.bindBuffer(gl.COPY_READ_BUFFER, null);
        if (read.some((n, i) => n !== grass.getVerticesData("position")[i]))
          throw Error("GPU differs from live positions");
        return rows;
      },
      { frames, bird, fish },
    );
    for (const r of data) {
      fs.writeFileSync(
        out + "/" + c.asset + "-" + String(r.time).padStart(3, "0") + ".jpg",
        Buffer.from(r.image, "base64"),
      );
      delete r.image;
    }
    console.log(
      c.asset,
      data.map((r) => r.reduced).join(","),
      Math.max(...data.map((r) => r.max)),
    );
    fs.writeFileSync(out + "/" + c.asset + ".json", JSON.stringify(data));
    if (bird)
      assert.ok(
        data.some((r) => r.reduced === 0),
        name,
      );
    if (fish) assert.ok(data.every((r) => !r.reduced));
    else
      assert.ok(
        data.some((r) => r.reduced),
        name,
      );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
