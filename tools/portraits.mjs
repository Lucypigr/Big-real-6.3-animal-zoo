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
    if (m.type() === "error") errors.push(m.text().slice(0, 240));
  });
  p.setDefaultTimeout(80000);
  await p.goto((process.env.URL || "http://localhost:4173") + "/?gl2&lab");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await p.tap("#pause");
  await p.evaluate(
    (q) => {
      lab.v.engine.stopRenderLoop();
      lab.v.quality(q);
    },
    process.env.SHADOW ? 0 : 1,
  );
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
        async ({ w, c, soar, shade }) => {
          const v = lab.v;
          Object.assign(lab.world(), w);
          v.reset();
          v.focus(w.animals[0].id);
          const bird = c.domain === "飛行",
            fish = c.domain === "水生";
          v.cam.radius = fish ? 0.82 : bird ? c.length * 1.07 : 3.12;
          v.cam.beta = fish ? 0.92 : 1.42;
          v.cam.alpha = -1.97;
          if (shade) {
            v.cam.radius = fish ? 1.52 : bird ? c.length * 1.52 : 4.05;
            v.cam.beta = fish ? 0.32 : 0.89;
            v.cam.alpha = -1.67;
          }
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
          if (shade) {
            const contacts = node
              .getChildMeshes()
              .filter((m) => m.name === "contact");
            const contact = contacts[0];
            const pos = contact.getVerticesData("position");
            const m = contact.computeWorldMatrix(true).m;
            const heights = [];
            for (let i = 0; i < pos.length; i += 3)
              heights.push(
                m[1] * pos[i] + m[5] * pos[i + 1] + m[9] * pos[i + 2] + m[13],
              );
            const count = (bird ? 8 : fish ? 3 : 12) * 6;
            if (
              contacts.length !== 1 ||
              contact.subMeshes[0].indexCount !== count ||
              !pos.every(Number.isFinite)
            )
              throw Error(
                c.asset + " invalid batch " + contact.subMeshes[0].indexCount,
              );
            const spread = Math.max(...heights) - Math.min(...heights);
            if (!(spread < 0.0001)) throw Error(c.asset + " unlevel " + spread);
            info.shadow = { indices: count, floor: heights[0], spread };
          }
          if (JSON.stringify(lab.world()) !== JSON.stringify(w))
            throw Error("sim changed");
          let oblique;
          if (!shade && (c.asset === "river" || c.asset === "sail")) {
            v.cam.radius = 2.12;
            v.cam.alpha = -2.47;
            v.cam.beta = 1.27;
            draw();
            draw();
            oblique = snap();
          }
          return { day, info, oblique };
        },
        { w, c, soar: !!process.env.SOAR, shade: !!process.env.SHADOW },
      );
      console.log(c.asset, JSON.stringify(data.info));
      assert.equal(data.info.lod, "");
      assert.ok(data.info.normal && data.info.orm && data.info.ready);
      assert.ok(data.info.probe);
      assert.ok(data.info.albedo);
      colors.add(data.info.pigment);
      const filename = c.asset + (process.env.PATTERNS ? "-" + id : "");
      if (data.oblique)
        fs.writeFileSync(
          out + "/" + filename + "-front.jpg",
          Buffer.from(data.oblique, "base64"),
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
