import { LoadAssetContainerAsync, Vector3 } from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import fs from "node:fs";
import { flightFrame } from "../src/flight.ts";

// Re-sample skinned claws, not ankle pivots. Track each foot separately,
// so sliding in opposite directions cannot average out to a false pass.
export async function landing(scene, profile, lod) {
  const file = "public/" + profile.asset + lod + ".glb";
  const rig = await LoadAssetContainerAsync(
    new Uint8Array(fs.readFileSync(file)),
    scene,
    { pluginExtension: ".glb" },
  );
  const clone = rig.instantiateModelsToScene();
  try {
    const mesh = clone.rootNodes[0].getChildMeshes().find((m) => m.skeleton);
    const base = mesh.getVerticesData("position");
    const groups = clone.animationGroups;
    for (const g of groups) g.start(true).pause();
    const toes = [[], []];
    for (let j = 0; j < base.length; j += 3)
      if (base[j + 1] < (0.04 * profile.span) / 3.5)
        toes[Number(base[j + 2] > 0)].push(j);
    if (toes.some((t) => !t.length)) throw Error(file + " missing talons");
    const samples = [];
    for (const phase of [
      0, 0.04, 0.08, 0.32, 0.52, 0.68, 0.84, 0.88, 0.92, 0.96, 1,
    ]) {
      const { frame } = flightFrame(phase);
      for (const g of groups)
        g.goToFrame(g.from + ((g.to - g.from) * frame) / 172);
      mesh.computeWorldMatrix(true);
      for (const bone of mesh.skeleton.bones)
        bone.getTransformNode()?.computeWorldMatrix(true);
      mesh.skeleton.prepare(true);
      const xyz = mesh.getPositionData(true, true);
      const feet = toes.map((indices) => {
        let low = Infinity,
          x = 0,
          z = 0;
        for (const i of indices) {
          const q = Vector3.TransformCoordinates(
            Vector3.FromArray(xyz, i),
            mesh.getWorldMatrix(),
          );
          low = Math.min(low, q.y);
          x += q.x;
          z += q.z;
        }
        return { low, x: x / indices.length, z: z / indices.length };
      });
      samples.push({ phase, feet });
    }
    return samples;
  } finally {
    clone.dispose();
    rig.dispose();
  }
}
