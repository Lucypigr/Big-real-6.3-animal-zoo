import { forestHeight } from "../src/terrain.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("八景園");
  await p.waitForFunction(
    () =>
      lab.v.scene.isReady() &&
      lab
        .world()
        .animals.every((a) =>
          lab.v.scene.transformNodes.some(
            (n) =>
              n.name === "actor" &&
              n.metadata.id === a.id &&
              n.getChildMeshes().some((c) => c.skeleton),
          ),
        ),
  );
  const stems = await p.evaluate(() => {
    const oak = lab.v.scene.meshes.find(
      (m) =>
        m.instances?.filter((i) => !i.parent && i.name === "tree").length ===
        100,
    );
    if (!oak) throw Error("forest instance group missing");
    return [
      oak,
      ...oak.instances.filter((i) => !i.parent && i.name === "tree"),
    ].map((t) => t.position.asArray());
  });
  assert.equal(stems.length, 101);
  for (const [x, y, z] of stems)
    assert.ok(Math.abs(forestHeight(x, z) - y - 0.05) < 1e-5);
  const w = await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    return lab.world();
  });
  for (const a of [...w.animals, { id: 0, species: "全園" }]) {
    if (process.env.IDS && !process.env.IDS.split(",").includes(String(a.id)))
      continue;
    for (const face of a.id ? [false, true] : [false]) {
      const { image, ...meta } = await p.evaluate(
        async ({ id, face }) => {
          const v = lab.v;
          v.focus(id, 0, face);
          const actor = () =>
            v.scene.transformNodes.find(
              (m) => m.name === "actor" && m.metadata.id === id,
            );
          const draw = () => {
            v.engine.beginFrame();
            v.draw(0, 0);
            v.engine.endFrame();
          };
          let stable = 0;
          for (let i = 0; i < 90; i++) {
            draw();
            if ((!id || actor()?.metadata.lod === "") && v.scene.isReady())
              stable++;
            else stable = 0;
            if (stable >= 3) break;
            await new Promise((r) => setTimeout(r, 60));
          }
          const target = v.cam.target.asArray(),
            eye = v.cam.position.asArray();
          return {
            image: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.95)
              .split(",")[1],
            target,
            eye,
            alpha: v.cam.alpha,
            radius: v.cam.radius,
            lod: id ? actor()?.metadata.lod : "",
            ready: v.scene.isReady(),
          };
        },
        { id: a.id, face },
      );
      console.log(a.id, a.species, face, JSON.stringify(meta));
      assert.equal(meta.lod, "");
      assert.ok(meta.ready);
      fs.writeFileSync(
        out + "/" + String(a.id).padStart(3, "0") + (face ? "b" : "a") + ".jpg",
        Buffer.from(image, "base64"),
      );
    }
  }
  assert.deepEqual(await p.evaluate(() => lab.world()), w);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
