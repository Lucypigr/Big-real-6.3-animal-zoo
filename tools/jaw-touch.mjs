import { traySlot } from "../src/provisions.ts";
import { prides } from "../src/felids.ts";
import { felids, felineModels } from "../src/felids.ts";

import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/jaw218";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 640, height: 360 },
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
  for (const name of felids) {
    if (process.env.SPECIES && !process.env.SPECIES.split(",").includes(name))
      continue;
    const { asset } = felineModels[name];
    await tap("存檔");
    await tap(name + "園");
    await tap("追蹤");
    const world = await p.evaluate(() => lab.world());
    assert.equal(world.animals[0].species, name);
    const snapshots = [],
      a = world.animals[0];
    while (a.action !== "進食" && world.time < 900) tick(world);
    assert.equal(a.action, "進食");
    const slot = traySlot(a.mealPortion);
    for (let i = 0; i < 31; i++) {
      if ([0, 5, 8, 9, 10, 11, 12, 13, 15, 18, 23, 28, 30].includes(i))
        snapshots.push(structuredClone(world));
      tick(world);
    }
    const frames = await p.evaluate(
      async ({ snapshots, slot, lip }) => {
        const v = lab.v,
          id = snapshots[0].animals[0].id;
        const current = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata?.id === id,
          );
        const draw = () => {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        };
        Object.assign(lab.world(), snapshots[0]);
        v.focus(id);
        for (let i = 0; i < 140; i++) {
          draw();
          if (current()?.metadata.lod === "" && v.scene.isReady()) break;
          await new Promise((r) => setTimeout(r, 55));
        }
        const frames = [];
        for (const snapshot of snapshots) {
          Object.assign(lab.world(), snapshot);
          draw();
          const a = snapshot.animals[0],
            t = 35 - a.timer;
          const root = current(),
            V = root.position.constructor;
          const mesh = root.getChildMeshes().find((m) => m.skeleton);
          const board = v.position(a.p),
            place = board.add(new V(slot.x, 0.105, slot.z));
          const bone = (n) => mesh.skeleton.bones.find((b) => b.name === n);
          const anchor = (n) =>
            V.TransformCoordinates(
              V.TransformCoordinates(
                new V(lip, 1.163, 0),
                bone(n).getAbsoluteInverseBindMatrix(),
              ),
              bone(n).getTransformNode().computeWorldMatrix(true),
            );
          const jaw = V.Lerp(anchor("mouth"), anchor("head"), 0.5);
          const fish = v.scene.meshes.find(
            (m) =>
              m.name === "bite" &&
              m.isEnabled() &&
              m.metadata?.recipient === id,
          );
          const delta = jaw.subtract(place);
          const frame = {
            t,
            delta: delta.asArray(),
            gap: delta.length(),
            bite: fish?.position.subtract(place).asArray(),
            lipGap: fish?.position.subtract(jaw).length(),
            yaw: root.rotation.y,
          };
          if ([5, 9, 11, 13, 18, 23].includes(t)) {
            v.cam.alpha = Math.PI / 2 - root.rotation.y + 0.18;
            v.cam.beta = 1.26;
            v.cam.radius = 1.48;
            v.cam.target.copyFrom(place);
            v.cam.target.y += 0.144;
            v.scene.render();
            frame.image = v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.94)
              .split(",")[1];
          }
          frames.push(frame);
        }
        return frames;
      },
      { snapshots, slot, lip: prides[name].lip },
    );
    for (const frame of frames)
      if (frame.image) {
        fs.writeFileSync(
          out + "/" + asset + "-" + frame.t + ".jpg",
          Buffer.from(frame.image, "base64"),
        );
        delete frame.image;
      }
    fs.writeFileSync(out + "/" + asset + ".json", JSON.stringify(frames));
    console.log(
      asset,
      frames
        .filter((f) => [9, 11, 13].includes(f.t))
        .map((f) => [f.t, ...f.delta.map((n) => n.toFixed(3))]),
    );
    for (const f of frames) {
      if (f.t >= 8 && f.t <= 13)
        assert.ok(f.gap < 0.03, asset + " missed portion");
      if (f.t === 8) assert.ok(Math.hypot(...f.bite) < 1e-5);
      if (f.t >= 13 && f.t <= 18) assert.ok(f.lipGap < 1e-5);
      if (f.t === 30) assert.equal(f.bite, undefined);
    }
    await tap("全園");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
