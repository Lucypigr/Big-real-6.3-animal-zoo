import fs from "node:fs";
import { nursery } from "../src/growth.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { demo, tick, catalog } from "../src/world.ts";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 800, height: 500 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(90000);
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 4);
  await page.tap("#pause");
  await page.evaluate(() => lab.v.engine.stopRenderLoop());
  const out = process.env.OUT;
  fs.mkdirSync(out, { recursive: true });
  for (const [species, p] of Object.entries(catalog)) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(p.asset))
      continue;
    const w = demo(species, true);
    if (process.env.PATTERNS) w.animals[0].id = 5;
    const profile = nursery[species];
    const data = await page.evaluate(
      async ({ w, p, profile }) => {
        const { v } = lab;
        Object.assign(lab.world(), w);
        v.reset();
        const subject = w.animals[0].id;
        v.focus(subject);
        const actor = (id) =>
          v.scene.transformNodes.find(
            (m) => m.name === "actor" && m.metadata.id === id,
          );
        const head = (id) =>
          actor(id)
            .getChildMeshes()
            .find((m) => m.skeleton)
            .skeleton.bones.find((b) => b.name === "head")
            .getTransformNode();
        const draw = () => {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        };
        const contours = [];
        const weights = [];
        const anatomy = (ratio) => {
          const mesh = (id) =>
            actor(id)
              .getChildMeshes()
              .find((m) => m.skeleton);
          const current = mesh(subject);
          const manager = current.morphTargetManager;
          const other = mesh(2).morphTargetManager;
          const adult = bird ? other?.numTargets !== 1 : other;
          const target = manager?.getTarget(bird ? 1 : 0);
          if (bird) {
            if (
              manager === other ||
              manager?.getTarget(0).name !== "Mantle" ||
              manager.numTargets !== (ratio === 1 ? 1 : 2)
            )
              throw Error("wing fold ownership " + p.asset);
            if (ratio === 0) {
              const xyz = current.getVerticesData("position");
              const fold = manager.getTarget(0).getPositions();
              const shape = target.getPositions();
              let lift = 0,
                wings = 0;
              for (let i = 0; i < xyz.length; i += 3) {
                const moved = (arr) =>
                  arr[i] !== xyz[i] ||
                  arr[i + 1] !== xyz[i + 1] ||
                  arr[i + 2] !== xyz[i + 2];
                if (moved(fold)) wings++;
                if (
                  moved(shape) &&
                  (moved(fold) ||
                    xyz[i + 1] < (p.span / 3.5) * 0.09 ||
                    xyz[i] > (p.span / 3.5) * 0.63)
                )
                  throw Error("juvenile changed wing, foot or head " + p.asset);
                lift = Math.max(lift, shape[i + 1] - xyz[i + 1]);
              }
              if (!(lift > 0.008 * p.span && wings > 100))
                throw Error("missing breast shape " + p.asset);
              contours.push({ lift, wings });
            }
          }
          const u = 1 - ratio;
          const value = target?.influence ?? 0;
          if (
            adult ||
            Math.abs(value - u * u * (3 - 2 * u)) > 0.001 ||
            (!ratio && target?.name !== "Juvenile") ||
            (ratio === 1 && target)
          )
            throw Error("age or ownership mismatch " + p.asset + " " + value);
          weights.push(value);
        };
        const levels = [];
        const shots = [];
        const fish = p.domain === "水生",
          bird = p.domain === "飛行";
        v.cam.alpha = -1.5;
        v.cam.beta = fish ? 1.06 : 1.27;
        for (const [lod, radius] of [
          ["-far", 24],
          ["-mid", fish ? 2.35 : 6],
          ["", fish ? 1.05 : bird ? 1.87 : 4.08],
        ]) {
          v.cam.radius = radius;
          for (let i = 0; i < 45; i++) {
            draw();
            if (actor(subject)?.metadata.lod === lod) break;
            await new Promise((r) => setTimeout(r, 60));
          }
          if (lod === "-mid") {
            const material = actor(subject)
              .getChildMeshes()
              .find((m) => m.skeleton).material;
            for (const t of [
              material.albedoTexture,
              material.bumpTexture,
              material.metallicTexture,
            ]) {
              if (!t.isReady())
                await new Promise((resolve) =>
                  t.onLoadObservable.addOnce(resolve),
                );
              if (
                t.getSize().width !==
                  (bird || fish || p.asset === "takhi" ? 256 : 192) ||
                t.getSize().height !==
                  (bird || fish || p.asset === "takhi" ? 128 : 192)
              )
                throw Error("incorrect mid atlas");
            }
            draw();
            shots.push(
              v.engine
                .getRenderingCanvas()
                .toDataURL("image/jpeg", 0.96)
                .split(",")[1],
            );
          }
          anatomy(0);
          levels.push([
            actor(subject).metadata.lod,
            actor(subject).scaling.x,
            head(subject).scaling.x,
            head(2).scaling.x,
          ]);
        }
        const records = [];
        const surface = () =>
          actor(subject)
            .getChildMeshes()
            .find((m) => m.skeleton).geometry;
        let prev = surface();
        const coatIds = new Set();
        const pigments = new Set();
        for (const ratio of [0, 0.66, 1]) {
          lab.world().time = Math.floor(ratio * profile.minutes * 600);
          // Keep comparable body occupancy across the three growth stages.
          {
            const remaining = 1 - ratio;
            v.cam.radius =
              (fish
                ? p.length * 1.04
                : bird
                  ? p.length * 1.19
                  : p.asset === "takhi"
                    ? 3.55
                    : 4.08) *
              (1 -
                (1 - profile.size) *
                  remaining *
                  remaining *
                  (3 - 2 * remaining));
          }
          const raw = JSON.stringify(lab.world());
          for (let j = 0; j < 3; j++) {
            draw();
            await new Promise((r) => setTimeout(r, 75));
          }
          if (JSON.stringify(lab.world()) !== raw)
            throw Error("render changed world");
          anatomy(ratio);
          const skin = surface();
          if (prev !== skin && !prev.meshes.length && !prev.isDisposed())
            throw Error("retained age geometry");
          prev = skin;
          coatIds.add(skin.uniqueId);
          pigments.add(
            skin.getVerticesData("color").reduce((sum, c) => sum + c, 0),
          );
          records.push([
            actor(subject).scaling.x,
            head(subject).scaling.x,
            head(2).scaling.x,
          ]);
          shots.push(
            v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.96)
              .split(",")[1],
          );
        }
        if (coatIds.size !== 3 || pigments.size !== 3)
          throw Error("coat progression did not change");
        return {
          levels,
          records,
          shots,
          weights,
          contours,
          colors: [...pigments],
        };
      },
      { w, p, profile },
    );
    const { shots, ...stats } = data;
    console.log(species, JSON.stringify(stats));
    assert.deepEqual(
      stats.levels.map((r) => r[0]),
      ["-far", "-mid", ""],
    );
    for (const [, body, head, other] of stats.levels) {
      assert.ok(
        Math.abs(body - profile.size) < 0.001 &&
          Math.abs(head - 1 - profile.head) < 0.001,
      );
      assert.ok(Math.abs(other - 1) <= 2 ** -23);
    }
    const [young, sub, adult] = stats.records;
    assert.ok(
      young[0] < sub[0] &&
        sub[0] < adult[0] &&
        young[1] > sub[1] &&
        sub[1] > adult[1],
    );
    assert.deepEqual(adult.slice(0, 2), [1, 1]);
    assert.ok(Math.abs(adult[2] - 1) <= 2 ** -23);
    shots.forEach((d, i) =>
      fs.writeFileSync(
        out + "/" + p.asset + ["mid", 0, "sub", 1][i] + ".jpg",
        Buffer.from(d, "base64"),
      ),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
