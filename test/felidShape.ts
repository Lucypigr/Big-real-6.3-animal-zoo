import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  NullEngine,
  Scene,
  Mesh,
  LoadAssetContainerAsync,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { felineModels } from "../src/felids.ts";

test("雪豹與獵豹各級成品保留尾長、尾徑、寬掌、收腹和步態差異", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    async function measure(name: "雪豹" | "獵豹", lod: string) {
      const key = felineModels[name].asset + lod;
      const model = await LoadAssetContainerAsync(
        new Uint8Array(readFileSync("public/" + key + ".glb")),
        scene,
        { pluginExtension: ".glb" },
      );
      const mesh = model.meshes.find((m) => m.skeleton) as Mesh;
      const pos = mesh.getVerticesData("position")!;
      let tail = 0,
        brush = 0,
        paw = 0,
        belly = Infinity;
      // Bind pose in the shared Stalk rest frame, before scaling the actor.
      for (let j = 0; j < pos.length; j += 3) {
        const x = pos[j],
          y = pos[j + 1],
          z = Math.abs(pos[j + 2]);
        tail = Math.max(tail, -x);
        if (x < -1.72 && x > -2.11) brush = Math.max(brush, z);
        if (y < 0.084 && x > 0.372) paw = Math.max(paw, z);
        if (x < -0.228 && x > -0.354 && z < 0.084) belly = Math.min(belly, y);
      }
      assert.ok(Number.isFinite(belly), key);
      const walk = model.animationGroups[0];
      walk.start(false).pause();
      walk.goToFrame((walk.to * 9) / 249);
      const ankle = mesh
        .skeleton!.bones.find((b) => b.name === "front_leg_ankle_l")!
        .getTransformNode()!
        .computeWorldMatrix(true)
        .getTranslation();
      model.dispose();
      return { tail, brush, paw, belly, ankle };
    }
    for (const lod of ["", "-mid", "-far"]) {
      const snow = await measure("雪豹", lod),
        runner = await measure("獵豹", lod);
      assert.ok(snow.tail > runner.tail + 0.27, lod + " length");
      assert.ok(snow.brush > runner.brush * 1.6, lod + " brush");
      assert.ok(snow.paw > runner.paw + 0.025, lod + " paw");
      assert.ok(runner.belly > snow.belly + 0.086, lod + " waist");
      assert.ok(
        runner.ankle.subtract(snow.ankle).length() > 0.009,
        lod + " gait",
      );
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
