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
import { nursery, proportions } from "../src/growth.ts";
import { catalog } from "../src/world.ts";
Logger.LogLevels = Logger.ErrorLogLevel;
const engine = new NullEngine(),
  scene = new Scene(engine),
  rows = [];
import { surfaceBite } from "../src/feeding.ts";
import { ventralBite, ventralPhase } from "../src/ventral.ts";
import { reefModels, benthic } from "../src/catsharks.ts";
const legacy = {
  clavata: -0.0223,
  undulata: -0.0235,
  montagui: -0.0187,
  brachyura: -0.023,
  miraletus: -0.0198,
  smallspotted: -0.023,
  pyjama: -0.028,
  leopardcat: -0.026,
};
for (const species of Object.keys(reefModels))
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
    clip.start(true);
    clip.pause();
    const p = benthic[species],
      { length: L, asset: id } = catalog[species],
      base = mesh.getVerticesData("position");
    const now = ventralBite(rig, species),
      old =
        Object.hasOwn(legacy, id) &&
        surfaceBite(rig, L, legacy[id] * 0.789, (p.forward ?? 0.394) * 0.789);
    // Select actual authored inner rings, counting UV seam duplicates once.
    function ring(x, y, r) {
      const found = new Map();
      for (let j = 0; j < base.length; j += 3) {
        const v = V.FromArray(base, j).scale(1 / L);
        if (
          Math.abs(Math.hypot(v.x - x, v.y - y, v.z) - r) <
          (r ? 0.000004 : 0.00012)
        )
          found.set([v.x, v.y, v.z].map((n) => Math.round(n * 1e6)).join(), j);
      }
      assert.ok(found.size >= 4, key + " ring " + found.size);
      return [...found.values()];
    }
    const rings = p.forward
      ? [ring(p.forward, p.lip, 0)]
      : [ring(0.3961, p.upperLip, 0.00207), ring(0.3919, p.lip, 0.00207)];
    const errors = [],
      baseline = [];
    root.rotation.y = 1.2;
    for (const young of [0, 0.5, 1]) {
      root.scaling.setAll(1 + (nursery[species].size - 1) * young);
      for (const t of [11, 12, 13, 21, 22, 23]) {
        clip.goToFrame(
          clip.from +
            ((clip.to - clip.from) * (150 + 48 * ventralPhase(t))) / 248,
        );
        fit(young);
        const world = mesh.computeWorldMatrix(true);
        for (const b of rig.bones)
          b.getTransformNode()?.computeWorldMatrix(true);
        rig.prepare(true);
        const points = mesh.getPositionData(true),
          center = V.Zero();
        for (const indices of rings)
          for (const j of indices)
            center.addInPlace(
              V.TransformCoordinates(V.FromArray(points, j), world).scale(
                1 / (rings.length * indices.length),
              ),
            );
        errors.push(V.Distance(center, now()) * 1000);
        if (old) baseline.push(V.Distance(center, old()) * 1000);
      }
    }
    const stats = (a) => ({
      maxMM: Math.max(...a),
      meanMM: a.reduce((s, n) => s + n, 0) / a.length,
    });
    rows.push({
      species,
      key,
      rings: rings.map((a) => a.length),
      poses: errors.length,
      old: old ? stats(baseline) : null,
      current: stats(errors),
    });
    assert.ok(
      Math.max(...errors) < 0.2 &&
        (!old || Math.max(...errors) < Math.max(...baseline)),
      JSON.stringify(rows.at(-1)),
    );
    model.dispose();
    root.dispose();
    asset.dispose();
  }
console.log(JSON.stringify(rows, null, 2));
engine.dispose();
