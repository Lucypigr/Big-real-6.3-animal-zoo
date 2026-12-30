import {
  Quaternion,
  type AnimationGroup,
  type Skeleton,
} from "@babylonjs/core";
import type { practiceStroke } from "./flight.ts";

// Bind once per visible juvenile and LOD. Read absolute rotations from the
// loaded reel, never from the previous render (pause and skipped frames).
export function wingStroke(skeleton: Skeleton, groups: AnimationGroup[]) {
  const joints = new Set(
    skeleton.bones
      .filter((b) => b.name.startsWith("wing_"))
      .map((b) => b.getTransformNode())
      .filter(Boolean),
  );
  const channels = groups.flatMap((group) =>
    group.targetedAnimations
      .filter(
        ({ target, animation }) =>
          joints.has(target) &&
          animation.targetProperty === "rotationQuaternion",
      )
      .map(({ target, animation }) => ({
        target,
        animation,
        from: group.from,
        step: (group.to - group.from) / 172,
      })),
  );
  return (
    stroke: NonNullable<ReturnType<typeof practiceStroke>>,
    glide: number,
  ) => {
    for (const { target, animation, from, step } of channels) {
      const base = animation.evaluate(from + glide * step);
      const flap = animation.evaluate(from + stroke.frame * step);
      target.rotationQuaternion = Quaternion.Slerp(base, flap, stroke.strength);
    }
  };
}
