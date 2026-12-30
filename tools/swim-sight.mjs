import { NullEngine, Scene, LoadAssetContainerAsync } from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { rigContracts, catalog, reelFrame } from "../src/fauna.ts";
import { surfaceBite } from "../src/feeding.ts";
import { ventralBite } from "../src/ventral.ts";
import { isBenthos } from "../src/catsharks.ts";
import { isAirBreather } from "../src/ichthyosaurs.ts";

const engine = new NullEngine(), scene = new Scene(engine);
let files = 0;
try {
  for (const [asset, { domain, species, reel }] of rigContracts) {
    if (domain !== "水生") continue;
    const profile = catalog[species], marine = isAirBreather(species);
    for (const suffix of ["", "-mid", "-far"]) {
      const file = asset + suffix + ".glb";
      const model = await LoadAssetContainerAsync(
        new Uint8Array(readFileSync("public/" + file)), scene,
        { pluginExtension: ".glb" },
      );
      try {
        const rig = model.skeletons[0], clip = model.animationGroups[0];
        const tip = isBenthos(species) ? ventralBite(rig, species) :
          surfaceBite(rig, profile.length,
            marine ? 0.0013 : "hook" in profile ? 0.008 + profile.hook : -0.03,
            marine ? 0.435 * 0.789 : undefined);
        clip.start(true);
        clip.pause();
        for (const key of [50, 74, 150, 174, 198]) {
          clip.goToFrame(reelFrame(reel, clip.to, key));
          const p = tip();
          assert.ok(p.asArray().every(Number.isFinite) && p.length() > 0, file);
        }
        files++;
      } finally {
        model.dispose();
      }
    }
  }
  assert.ok(files > 0);
  console.log("PASS", files, "GLB");
} finally {
  scene.dispose();
  engine.dispose();
}
