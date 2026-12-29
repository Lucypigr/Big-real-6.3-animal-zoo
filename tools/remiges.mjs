import { chromium } from "playwright";
import { demo, tick } from "../src/world.ts";
import profiles from "../src/raptors.json" with { type: "json" };
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/wings51";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 900, height: 560 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 140));
  });
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2, null, {
    timeout: 90000,
  });
  await p.click("#pause");
  await p.evaluate(() => lab.v.engine.stopRenderLoop());
  for (const [name, profile] of Object.entries(profiles)) {
    const w = demo(name);
    w.animals.length = 1;
    const step = profile.speed === 0.25 ? 20 : 18;
    for (const [pose, time] of [
      ["idle", 12],
      ["rise", 44],
      ["beat", 32 + Math.round(step * 1.24)],
      ["glide", 32 + Math.round(step * 1.8)],
      ["land", 32 + 3 * step],
    ]) {
      while (w.time < time) tick(w);
      const result = await p.evaluate(
        async ({ w, profile, pose }) => {
          const v = lab.v;
          Object.assign(lab.world(), w);
          if (pose === "idle") {
            v.reset();
            v.focus(1);
          }
          const rest = pose === "idle" || pose === "land";
          v.cam.alpha = rest ? -1.47 : 0;
          v.cam.beta = rest ? 1.23 : 0.14;
          v.cam.radius = rest ? profile.length * 1.13 : profile.span * 0.99;
          const draw = () => {
            v.engine.beginFrame();
            v.draw(0, 0);
            v.engine.endFrame();
          };
          const actor = () =>
            v.scene.transformNodes.find(
              (n) => n.name === "actor" && n.metadata.id === 1,
            );
          for (let i = 0; i < 100; i++) {
            draw();
            if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
            await new Promise((r) => setTimeout(r, 60));
          }
          draw();
          const mesh = actor()
            .getChildMeshes()
            .find((m) => m.skeleton);
          const xyz = mesh.getPositionData(true, true);
          let min = Infinity,
            max = -Infinity;
          for (let k = 0; k < xyz.length; k += 3) {
            min = Math.min(min, xyz[k]);
            max = Math.max(max, xyz[k]);
          }
          if (JSON.stringify(w) !== JSON.stringify(lab.world()))
            throw Error("world changed");
          return {
            shot: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.96)
              .split(",")[1],
            width: max - min,
            fold: mesh.morphTargetManager.getTarget(0).influence,
            lod: actor().metadata.lod,
            bones: mesh.skeleton.bones.length,
          };
        },
        { w, profile, pose },
      );
      const { shot, ...info } = result;
      console.log(profile.asset, pose, time, JSON.stringify(info));
      fs.writeFileSync(
        out + "/" + profile.asset + "-" + pose + ".jpg",
        Buffer.from(shot, "base64"),
      );
      assert.equal(info.lod, "");
      assert.equal(info.bones, 55);
      if (["land", "idle"].includes(pose))
        assert.ok(info.fold > 0.97 && info.width < 1.25);
      if (pose === "glide") assert.ok(info.fold < 0.03 && info.width > 2.8);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
