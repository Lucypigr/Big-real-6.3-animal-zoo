// Geometry-only sweep between the sampled Chromium frames in talon.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  LoadAssetContainerAsync,
  Logger,
  NullEngine,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3 as V,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { catalog } from "../src/world.ts";
import { nursery, proportions } from "../src/growth.ts";
import { peckReach, peckRig, stance } from "../src/peck.ts";
import { mouthful } from "../src/provisions.ts";
import { aimHead } from "../src/feeding.ts";
import { ease } from "../src/motion.ts";
Logger.LogLevels = Logger.ErrorLogLevel;
const engine = new NullEngine();
const failures = [];
for (const [species, c] of Object.entries(catalog)) {
  if (c.domain !== "飛行") continue;
  for (const suffix of ["", "-mid", "-far"]) {
    const scene = new Scene(engine);
    const file = c.asset + suffix;
    const asset = await LoadAssetContainerAsync(
      new Uint8Array(readFileSync("public/" + file + ".glb")),
      scene,
      { pluginExtension: ".glb" },
    );
    const model = asset.instantiateModelsToScene();
    const root = new TransformNode("actor", scene);
    model.rootNodes[0].parent = root;
    const rig = model.skeletons[0],
      fit = proportions(rig, species);
    const fish = mouthful(
      scene,
      new TransformNode("tray", scene),
      new StandardMaterial("food", scene),
      false,
    );
    const points = fish.getVerticesData("position");
    const pose = peckRig(rig, species, fish);
    const clip = model.animationGroups[0];
    clip.start(true);
    clip.pause();
    for (const young of [0, 0.5, 1]) {
      const size = 1 + (nursery[species].size - 1) * young;
      root.scaling.setAll(size);
      const reach = peckReach(species, size, young);
      const slot = 3,
        approach = 0.42 * c.length * size * (1 + 0.08 * young);
      const { dx, dz, turn } = stance(slot, 0, approach, reach);
      root.position.set(approach + dx, 0.1, dz);
      root.rotation.y = turn;
      let min = Infinity,
        at,
        start,
        end;
      for (let step = 60; step <= 123; step++) {
        const tick = step / 4,
          phase = tick / 35;
        const frame = 148 + 24 * Math.min(1, (tick - 9) / 17);
        clip.goToFrame(clip.from + ((clip.to - clip.from) * frame) / 172);
        fit(young);
        aimHead(
          rig,
          turn,
          -0.22 * ease((phase - 0.25) / 0.15) * ease((0.84 - phase) / 0.16),
          0,
          "mouth_lower",
        );
        pose(phase, slot, V.Zero(), turn, size);
        if (tick === 17) start = fish.position.y;
        if (tick === 24) end = fish.position.y;
        const world = fish.computeWorldMatrix(true);
        for (let j = 0; j < points.length; j += 3) {
          const y = V.TransformCoordinates(V.FromArray(points, j), world).y;
          if (y < min) {
            min = y;
            at = tick;
          }
        }
      }
      const row = { file, young, min, at, lift: end - start };
      console.log(JSON.stringify(row));
      if (!(min >= 0.0839 && end - start > 0.12)) failures.push(row);
    }
    asset.dispose();
    scene.dispose();
  }
}
engine.dispose();
assert.deepEqual(failures, []);
