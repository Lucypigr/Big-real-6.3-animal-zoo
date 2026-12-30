import {
  Quaternion,
  Vector3,
  type AnimationGroup,
  type Skeleton,
} from "@babylonjs/core";
import { ease } from "./motion.ts";

// Keep the bank contact through tick 15. The lift is slower than the release.
// Drive the transfer from the simulation clock, including after reload or LOD swaps.
export function transferWeight(phase: number) {
  return ease((phase * 30 - 15) / 7) * ease((30 - phase * 30) / 6);
}

export function bindTransfer(rig: Skeleton, clip: AnimationGroup) {
  // The original Proboscis reel already has a lip-reaching curl at frame 187.
  // Borrow only the articulated trunk and lower jaw, never the feeding root,
  // the ears or the food attachment. Some segments have animated translations.
  const joints = rig.bones.filter((b) => /^(trunk\d+|mouth)$/.test(b.name));
  if (joints.length !== 13) throw Error("Incomplete Proboscis chain");
  const targets = new Set(joints.map((b) => b.getTransformNode()!));
  const channels = clip.targetedAnimations
    .filter(
      ({ target, animation }) =>
        targets.has(target) &&
        ["position", "rotationQuaternion"].includes(animation.targetProperty),
    )
    .map(({ target, animation }) => ({
      target,
      rotation: animation.targetProperty === "rotationQuaternion",
      curl: animation.evaluate((clip.to * 187) / 249).clone(),
    }));
  return (phase: number) => {
    const weight = transferWeight(phase);
    if (!weight) return;
    for (const { target, rotation, curl } of channels) {
      if (rotation)
        target.rotationQuaternion = Quaternion.Slerp(
          target.rotationQuaternion,
          curl,
          weight,
        );
      else target.position = Vector3.Lerp(target.position, curl, weight);
    }
  };
}
