import {
  NullEngine,
  Scene,
  LoadAssetContainerAsync,
  Logger,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { coat } from "../src/markings.ts";
import { catalog } from "../src/world.ts";
import { equids, cervids } from "../src/equids.ts";
import { bovidModels } from "../src/bovids.ts";
import { primates,isPrimate } from "../src/primates.ts";
import { elephants,isElephant } from "../src/elephants.ts";
import { burrows } from "../src/foxes.ts";
import { neutralSample, neutralUV } from "../src/atlas.ts";
Logger.LogLevels = Logger.ErrorLogLevel;
const engine = new NullEngine(),
  scene = new Scene(engine),
  rows = [];
for (const [s, { lip }] of Object.entries({
  ...burrows,
  ...Object.fromEntries(
    [...primates,...elephants,...equids, ...cervids, ...Object.keys(bovidModels)].map((s) => [s, {}]),
  ),
}))
  for (const lod of ["", "-mid", "-far"]) {
    const file = catalog[s].asset + lod + ".glb";
    const rig = await LoadAssetContainerAsync(
      new Uint8Array(readFileSync("public/" + file)),
      scene,
      { pluginExtension: ".glb" },
    );
    const base = rig.meshes.find((m) => m.skeleton).geometry;
    const pos = base.getVerticesData("position"),
      uv = base.getVerticesData("uv");
    const instances = [],
      changed = [];
    for (const pattern of [0, 1, 2]) {
      const pair = Array.from({ length: 2 }, () => {
        const instance = rig.instantiateModelsToScene();
        instances.push(instance);
        const mesh = instance.rootNodes[0]
          .getChildMeshes()
          .find((m) => m.skeleton);
        const apply = coat(mesh, s, pattern);
        apply(0);
        return { mesh, apply };
      });
      const [{ mesh, apply }, other] = pair;
      const adult = mesh.geometry,
        before = adult.getVerticesData("color", true, true),
        stride = before.length / base.getTotalVertices();
      apply(0, 0, true);
      assert.equal(other.mesh.geometry, adult);
      const after = mesh.geometry.getVerticesData("color", true, true);
      assert.deepEqual(mesh.geometry.getIndices(), base.getIndices());
      let count = 0;
      for (let i = 0; i < base.getTotalVertices(); i++) {
        const diff = (k) =>
          Math.abs(
            after[i * 4 + k] - (k < stride ? before[i * stride + k] : 1),
          ) >
          2 / 65535;
        assert(!diff(3));
        if (![0, 1, 2].some(diff)) continue;
        assert(!neutralSample(neutralUV.equid, uv[i * 2], uv[i * 2 + 1]));
        if (isPrimate(s)) {
          const h = pos[i*3+1]*4, front = pos[i*3]*4;
          assert(h >= .96 && h <= 1.64 && front >= .72 && front <= 1.18);
        } else if (isElephant(s)) {
          const side = Math.abs(pos[i*3+2]), h=pos[i*3+1], front=pos[i*3];
          assert(front >= .76 && h >= .55 &&
            (side > .54 || h > 2.52 || (front > 2.39 && side < .42)));
        } else assert(
          lip === undefined
            ? pos[i * 3] >= 0.94 &&
                pos[i * 3 + 1] >= 1.05 &&
                pos[i * 3 + 1] <= 1.83
            : pos[i * 3] >= 0.57 * lip &&
                pos[i * 3 + 1] >= 0.95 &&
                pos[i * 3 + 1] <= 1.55,
        );
        count++;
      }
      assert(count > 0, file);
      changed.push(count);
      const grey = mesh.geometry;
      apply(0);
      assert.equal(mesh.geometry, adult);
      assert(grey.isDisposed());
      other.apply(0, 0, true);
      apply(0, 0, true);
      assert.equal(mesh.geometry, other.mesh.geometry);
    }
    rows.push({ s, file, changed });
    instances.forEach((i) => i.dispose());
    rig.dispose();
  }
engine.dispose();
console.log(JSON.stringify(rows, null, 2));
