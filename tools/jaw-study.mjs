import assert from "node:assert/strict";
import { felineContact, felineReach, traySupport } from "../src/felineMeal.ts";
import {
  NullEngine,
  Mesh,
  Scene,
  LoadAssetContainerAsync,
  TransformNode,
  Vector3 as V,
  Logger,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { bitePose } from "../src/feeding.ts";
import { traySlot } from "../src/provisions.ts";
import { nursery, proportions } from "../src/growth.ts";
import { foxSize, burrows } from "../src/foxes.ts";
import { catalog } from "../src/world.ts";
import { felids } from "../src/felids.ts";
import fs from "node:fs";
for (const scale of [0.35, 0.7, 1]) {
  const height = traySupport(new V(4, 0.4, -2), scale);
  assert.ok(Math.abs(height(4, -2) - 0.484) < 1e-6);
  assert.ok(Math.abs(height(4.69, -2) - 0.527) < 1e-6);
  assert.ok(Math.abs(height(4, -2.45) - 0.527) < 1e-6);
  assert.equal(height(5, -2), 0.4);
}
Logger.LogLevels = Logger.ErrorLogLevel;
const engine = new NullEngine(),
  scene = new Scene(engine);
for (const species of felids)
  for (const lod of ["", "-mid", "-far"]) {
    const key = catalog[species].asset + lod;
    const container = await LoadAssetContainerAsync(
      new Uint8Array(fs.readFileSync("public/" + key + ".glb")),
      scene,
      { pluginExtension: ".glb" },
    );
    const model = container.instantiateModelsToScene(),
      root = new TransformNode("actor", scene);
    model.rootNodes[0].parent = root;
    const rig = model.skeletons[0],
      fit = proportions(rig, species),
      clip = model.animationGroups[0],
      lip = burrows[species].lip;
    clip.start(true);
    clip.pause();
    const bone = (n) => rig.bones.find((b) => b.name === n);
    const anchor = (n) =>
      V.TransformCoordinates(
        V.TransformCoordinates(
          new V(lip, 1.163, 0),
          bone(n).getAbsoluteInverseBindMatrix(),
        ),
        bone(n).getTransformNode().computeWorldMatrix(true),
      );
    const solve = felineContact(rig, lip),
      fish = new Mesh("bite", scene),
      bite = bitePose(rig, false, fish, lip);
    let planar = 0,
      gap = 0,
      count = 0;
    const board = new V(-3, 0.4, 6);
    for (const young of [0, 0.5, 1]) {
      const size = (1 + (nursery[species].size - 1) * young) * foxSize(species),
        reach = felineReach(size, young);
      root.scaling.setAll(size);
      for (const yaw of [0, Math.PI / 2, Math.PI, Math.PI * 1.5])
        for (let i = 0; i < 20; i++) {
          const slot = traySlot(i),
            place = board.add(new V(slot.x, 0.105, slot.z));
          for (const t of [8, 9, 11, 13]) {
            root.position.set(
              board.x + reach * Math.cos(yaw),
              board.y,
              board.z - reach * Math.sin(yaw),
            );
            root.rotation.y = yaw;
            clip.goToFrame((clip.to * (151 + (48 * t) / 35)) / 299);
            fit(young);
            solve(root, board, i, yaw, t);
            const jaw = V.Lerp(anchor("mouth"), anchor("head"), 0.5),
              d = jaw.subtract(place);
            planar = Math.max(planar, Math.hypot(d.x, d.z));
            gap = Math.max(gap, d.length());
            count++;
            bite.serve(t / 35, i, board, yaw);
            assert.ok(fish.isEnabled());
            if (t === 8) assert.ok(V.Distance(fish.position, place) < 1e-5);
            if (t === 13) assert.ok(V.Distance(fish.position, jaw) < 1e-5);
          }
          bite.serve(30 / 35, i, board, yaw);
          assert.ok(!fish.isEnabled());
        }
    }
    console.log(JSON.stringify({ key, count, planar, gap }));
    assert.ok(planar < 0.0001 && gap < 0.03, key);
    fish.dispose();
    model.dispose();
    root.dispose();
    container.dispose();
  }
engine.dispose();
