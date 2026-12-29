// Sample the same delivered bones the renderer uses, independent of Blender's importer.
import { NullEngine, Scene, LoadAssetContainerAsync } from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { felineModels } from "../src/felids.ts";
import { evidence } from "./evidence.mjs";
const engine = new NullEngine(),
  scene = new Scene(engine),
  rows = [];
try {
  for (const [species, profile] of Object.entries(felineModels)) {
    let near;
    for (const lod of ["", "-mid", "-far"]) {
      const file = profile.asset + lod + ".glb";
      const model = await LoadAssetContainerAsync(
        new Uint8Array(readFileSync("public/" + file)),
        scene,
        { pluginExtension: ".glb" },
      );
      const group = model.animationGroups[0];
      group.start(false).pause();
      const paws = ["front", "back"].flatMap((end) =>
        ["l", "r"].map((side) =>
          model.skeletons[0].bones
            .find((b) => b.name === end + "_leg_tip_" + side)
            .getTransformNode(),
        ),
      );
      const poses = [];
      for (let i = 0; i <= 48; i++) {
        group.goToFrame((group.to * (251 + i)) / 299);
        poses.push(
          paws.map((n) => n.computeWorldMatrix(true).getTranslation()),
        );
      }
      const spread = poses.map(
        (feet) =>
          Math.max(...feet.map((v) => v.x)) - Math.min(...feet.map((v) => v.x)),
      );
      const suspension = poses
        .slice(0, 48)
        .filter((feet) => feet.every((v) => v.y > 0.035)).length;
      const seam = Math.max(
        ...poses[0].map((v, j) => v.subtract(poses[48][j]).length()),
      );
      const drift = Math.max(
        ...[15, 9, 33, 39].map((k, j) => {
          const x = poses
            .slice(k - 3, k + 4)
            .map((row, i) => row[j].x - (i * profile.gallop) / 48);
          return Math.max(...x) - Math.min(...x);
        }),
      );
      const error = near
        ? Math.max(
            ...poses.flatMap((feet, i) =>
              feet.map((v, j) => v.subtract(near[i][j]).length()),
            ),
          )
        : 0;
      near ??= poses;
      const row = {
        species,
        file,
        stride: profile.gallop,
        suspension,
        seam,
        drift,
        error,
        extended: spread[0],
        collected: spread[24],
      };
      console.log(row);
      assert.ok(
        seam < 0.003 &&
          drift < 0.016 &&
          error < 0.003 &&
          suspension > 1 &&
          spread[0] > spread[24] * 2,
        file,
      );
      rows.push(row);
      model.dispose();
    }
  }
  writeFileSync(evidence("gallop"), JSON.stringify(rows, null, 2) + "\n");
} finally {
  engine.dispose();
}
