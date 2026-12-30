import { Vector3 as V, type Skeleton } from "@babylonjs/core";
import { benthic, type Benthos, reefModels } from "./catsharks.ts";

// One clip cycle has two dentary openings. Place their maxima at ticks
// 12 and 22, independent of the animal id and the park clock.
export const ventralPhase = (elapsed: number) =>
  ((elapsed - 12) / 20 + 1.125) % 1;

// Length-normalized landmarks on the authored lip ring (skates) or
// upper/lower horseshoe centers (catsharks). Fit after juvenile scaling.
export function ventralBite(rig: Skeleton, species: Benthos) {
  const profile = benthic[species],
    length = reefModels[species].length;
  function landmark(name: string, x: number, y: number) {
    const b = rig.bones.find((b) => b.name === name)!,
      node = b.getTransformNode()!;
    const local = V.TransformCoordinates(
      new V(x * length, y * length, 0),
      b.getAbsoluteInverseBindMatrix(),
    );
    return () => V.TransformCoordinates(local, node.computeWorldMatrix(true));
  }
  const lower = landmark("dentary", profile.forward ?? 0.3919, profile.lip);
  if (profile.upperLip === undefined) return lower;
  const upper = landmark("head", 0.3961, profile.upperLip);
  return () => V.Lerp(upper(), lower(), 0.5);
}
