// Exercise every tray slot with the GLB skin at the last grounded tick.
// NullEngine is only a geometric check. Use bite.mjs for in-game footage.
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  NullEngine,
  Scene,
  LoadAssetContainerAsync,
  TransformNode,
  Vector3 as V,
  Logger,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { shoreBite, needsShoreBite } from "../src/shoreBite.ts";
import { biteStance, aimHead } from "../src/feeding.ts";
import { traySlot } from "../src/provisions.ts";
import { nursery, proportions } from "../src/growth.ts";
import { crocodileScale } from "../src/fauna.ts";
import { fossilNames, fossilSize, synapsid } from "../src/permian.ts";
import { catalog } from "../src/world.ts";
Logger.LogLevels = Logger.ErrorLogLevel;
const engine = new NullEngine(),
  scene = new Scene(engine),
  rows = [];
for (const species of [
  "灣鱷",
  "異齒龍",
  "密西西比短吻鱷",
  "古巴鱷",
  "馬來長吻鱷",
  "澳洲淡水鱷",
  ...fossilNames,
])
  for (const lod of ["", "-mid", "-far"]) {
    const key = catalog[species].asset + lod;
    const asset = await LoadAssetContainerAsync(
      new Uint8Array(fs.readFileSync("public/" + key + ".glb")),
      scene,
      { pluginExtension: ".glb" },
    );
    const model = asset.instantiateModelsToScene(),
      root = new TransformNode("actor", scene);
    model.rootNodes[0].parent = root;
    const rig = model.skeletons[0],
      fit = proportions(rig, species),
      clip = model.animationGroups[0],
      mesh = root.getChildMeshes().find((m) => m.skeleton);
    const align = shoreBite(rig, species);
    clip.start(true);
    clip.pause();
    const base = mesh.getVerticesData("position"),
      snout = [];
    for (let j = 0; j < base.length; j += 3) if (base[j] >= 1.46) snout.push(j);
    for (const young of [0, 0.5, 1]) {
      const size =
          (1 + (nursery[species].size - 1) * young) *
          crocodileScale(species) *
          fossilSize(species),
        reach = 1.38 * size * (1 + 0.08 * young);
      root.scaling.setAll(size);
      let maxGap = 0,
        low = Infinity,
        high = -Infinity,
        worst;
      let minCycle = Infinity,
        minTick;
      for (const tick of [
        8,
        ...Array.from({ length: 35 }, (_, i) => i).filter((i) => i !== 8),
      ])
        for (let k = 0; k < (tick === 8 ? 4 : 1); k++)
          for (let i = 0; i < (tick === 8 ? 20 : 1); i++) {
            const yaw = (k * Math.PI) / 2,
              slot = traySlot(i);
            const stance = biteStance(
              i,
              yaw,
              reach,
              size,
              young,
              synapsid(species),
              tick,
            );
            root.position.set(
              reach * Math.cos(yaw) + stance.dx * stance.weight,
              0,
              -reach * Math.sin(yaw) + stance.dz * stance.weight,
            );
            root.rotation.y = yaw;
            clip.goToFrame(
              clip.from +
                ((clip.to - clip.from) * (150 + (48 * tick) / 35)) / 248,
            );
            fit(young);
            aimHead(rig, yaw, stance.pitch, stance.turn);
            if (!process.env.BASELINE && needsShoreBite(species))
              align(root, V.Zero(), i, yaw + stance.turn, tick);
            const world = mesh.computeWorldMatrix(true);
            for (const b of rig.bones)
              b.getTransformNode()?.computeWorldMatrix(true);
            rig.prepare(true);
            const points = mesh.getPositionData(true);
            let gap = Infinity,
              chin = Infinity;
            for (const j of snout) {
              const p = V.TransformCoordinates(V.FromArray(points, j), world);
              gap = Math.min(
                gap,
                Math.hypot(p.x - slot.x, p.z - slot.z, p.y - 0.105),
              );
              chin = Math.min(chin, p.y);
            }
            if (chin < minCycle) {
              minCycle = chin;
              minTick = tick;
            }
            if (tick !== 8) continue;
            if (gap > maxGap) worst = [k, i];
            maxGap = Math.max(maxGap, gap);
            low = Math.min(low, chin);
            high = Math.max(high, chin);
          }
      rows.push({ key, young, maxGap, low, high, worst, minCycle, minTick });
      console.log(JSON.stringify(rows.at(-1)));
    }
    model.dispose();
    root.dispose();
    asset.dispose();
  }
engine.dispose();
if (process.env.OUT)
  fs.writeFileSync(process.env.OUT, JSON.stringify(rows, null, 2) + "\n");
assert.ok(
  rows.every(
    (r) =>
      r.maxGap < 0.03 && r.low > 0.084 && r.high < 0.12 && r.minCycle > 0.078,
  ),
);
