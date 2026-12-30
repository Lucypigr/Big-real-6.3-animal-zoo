import {
  Quaternion,
  type AnimationGroup,
  type Skeleton,
} from "@babylonjs/core";
import type { fanRate } from "./earCooling.ts";

// Re-time only the four ear channels of the original reel. The second joint
// already lags in the authored animation. Sample absolute keys on each draw.
export function bindEars(rig: Skeleton, clip: AnimationGroup) {
  const joints = rig.bones
    .filter((b) => /^ear_[12]_[lr]$/.test(b.name))
    .map((b) => b.getTransformNode());
  const channels = clip.targetedAnimations.filter(
    ({ target, animation }) =>
      joints.includes(target) &&
      animation.targetProperty === "rotationQuaternion",
  );
  // Blender exports 1..249. Babylon may prepend a zero frame.
  const step = clip.to / 249;
  return ({ phase, weight }: ReturnType<typeof fanRate>) => {
    if (!weight) return;
    const stroke = phase - 0.042 * Math.sin(2 * Math.PI * phase);
    for (const { target, animation } of channels) {
      const pose = animation.evaluate(step * (101 + 48 * stroke));
      target.rotationQuaternion = Quaternion.Slerp(
        target.rotationQuaternion,
        pose,
        weight,
      );
    }
  };
}
