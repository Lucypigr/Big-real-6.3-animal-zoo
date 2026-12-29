import { chromium } from "playwright";
import { demo, catalog, tick } from "../src/world.ts";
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
    viewport: { width: 832, height: 496 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("GL_INVALID")) {
      errors.push(m.text().slice(0, 240));
      console.log(m.text().slice(0, 400));
    }
  });
  p.setDefaultTimeout(80000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?gl2&lab");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await p.tap("#pause");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  for (const [s, c] of Object.entries(catalog)) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(c.asset))
      continue;
    const w = demo(s);
    w.animals.length = 1;
    if (process.env.SOAR) {
      if (c.domain !== "飛行") continue;
      while (w.time < (c.asset === "haast" ? 59 : 56)) tick(w);
      if (!w.animals[0].passage) throw Error("expected flight");
    }
    const colors = new Set();
    for (const id of process.env.PATTERNS ? [1, 2, 3] : [1]) {
      w.animals[0].id = id;
      const data = await p.evaluate(
        async ({ w, c, soar }) => {
          const v = lab.v;
          Object.assign(lab.world(), w);
          v.reset();
          v.focus(w.animals[0].id, 0, true);
          const bird = c.domain === "飛行",
            fish = c.domain === "水生";

          v.cam.alpha = -2.08;
          if (soar) {
            v.cam.radius = c.span * 1.06;
            v.cam.alpha = -1.31;
            v.cam.beta = 0.52;
          }
          const draw = () => {
            v.engine.beginFrame();
            v.draw(0, 0);
            v.engine.endFrame();
          };
          const actor = () =>
            v.scene.transformNodes.find(
              (m) => m.name === "actor" && m.metadata.id === w.animals[0].id,
            );
          for (let i = 0; i < 100; i++) {
            draw();
            if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
            await new Promise((r) => setTimeout(r, 70));
          }
          draw();
          const node = actor(),
            mesh = node.getChildMeshes().find((m) => m.skeleton),
            mat = mesh.material;
          const snap = () =>
            v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.96)
              .split(",")[1];
          const day = snap();
          const info = {
            pigment: mesh.geometry
              .getVerticesData("color")
              .reduce((sum, x) => sum + x, 0),
            lod: node.metadata.lod,
            ready: mat.isReady(mesh),
            bones: mesh.skeleton.bones.length,
            normal: !!mat.bumpTexture?.isReady(),
            orm: !!mat.metallicTexture?.isReady(),
            albedo: !!mat.albedoTexture?.isReady(),
            probe: !!v.scene.environmentTexture?.isReady(),
            indices: v.scene.getActiveIndices(),
          };
          if (JSON.stringify(lab.world()) !== JSON.stringify(w))
            throw Error("sim changed");
          let depth;
          if (v.lens) {
            v.lens.toggle();
            for (let i = 0; i < 80 && !v.lens.active; i++) {
              draw();
              await new Promise((r) => setTimeout(r, 40));
            }
            draw();
            draw();
            if (!v.lens.active) throw Error("lens inactive");
            depth = snap();
            v.lens.toggle();
            draw();
            if (v.lens.active) throw Error("lens retained");
          }
          return { day, info, depth };
        },
        { w, c },
      );
      console.log(c.asset, JSON.stringify(data.info));
      assert.equal(data.info.lod, "");
      assert.ok(data.info.normal && data.info.orm && data.info.ready);
      assert.ok(data.info.probe);
      assert.ok(data.info.albedo);
      colors.add(data.info.pigment);
      const filename = c.asset + (process.env.PATTERNS ? "-" + id : "");
      if (data.depth)
        fs.writeFileSync(
          out + "/" + filename + "-depth.jpg",
          Buffer.from(data.depth, "base64"),
        );
      fs.writeFileSync(
        out + "/" + filename + ".jpg",
        Buffer.from(data.day, "base64"),
      );
    }
    if (process.env.PATTERNS) assert.equal(colors.size, 3, s);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
