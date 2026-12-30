import { Quaternion, type Skeleton } from "@babylonjs/core";
import { sauropodModels, type Sauropod } from "./sauropods.ts";

// The Blender master binds the neck along -Y, with Z up. The glTF scene
// conversion mirrors yaw. Apply local deltas after each absolute reel sample.
// Longer, steeper necks can settle further before reaching shoulder level.
export function bindCervical(rig: Skeleton, species: Sauropod) {
  const rise = sauropodModels[species].neck;
  const settle = Math.atan2(rise, 2.77) * 0.94;
  const joints = new Map(rig.bones.map((b) => [b.name, b.getTransformNode()!]));
  const chain = Array.from({ length: 13 }, (_, i) => {
    const name = i === 12 ? "head" : "neck_" + i;
    const node = joints.get(name);
    if (!node) throw Error(species + " missing " + name);
    const u = (i + 0.5) / 12;
    return {
      node,
      // Base flexion carries the skull down. Keep lateral turns light at
      // the shoulder and move progressively more toward the distal joints.
      settle: i === 12 ? -0.62 : (1 + 0.72 * Math.cos(Math.PI * u)) / 12,
      gaze: i === 12 ? 0.3 : (0.7 * (0.3 + 1.4 * u)) / 12,
      breath: i === 12 ? -0.8 : (1 - Math.cos(2 * Math.PI * u)) / 12,
      delta: Quaternion.Identity(),
    };
  });
  return (pitch: number, turn: number, rest: number, breath: number) => {
    for (const j of chain) {
      const down =
        (settle * rest * j.settle -
          pitch * j.gaze +
          0.022 * rest * breath * j.breath) *
        0.5;
      const side = -turn * j.gaze * 0.5;
      const s = Math.sin(down),
        c = Math.cos(down),
        t = Math.sin(side),
        d = Math.cos(side);
      j.delta.set(s * d, s * t, c * t, c * d);
      j.node.rotationQuaternion = j.delta.multiply(j.node.rotationQuaternion!);
    }
  };
}
