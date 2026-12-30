import {
  Vector3 as V,
  type Skeleton,
  type TransformNode,
} from "@babylonjs/core";
import { aimHead } from "./feeding.ts";
import { traySlot } from "./provisions.ts";
import { ease } from "./motion.ts";

// Crouching Stalk rigs have a shorter horizontal reach than the upright
// canid skeleton. Juveniles have a proportionately larger head.
export const felineReach = (size: number, young: number) =>
  size * (1.04 + 0.2 * young);

// Solve from the sampled clip, including skull growth and jaw articulation.
// Do not move the bait to compensate for an out-of-reach tray slot.
export function felineContact(rig: Skeleton, lip: number) {
  const joint = (name: string) => rig.bones.find((b) => b.name === name)!;
  const pivot = joint("spine_4").getTransformNode()!;
  function landmark(name: string) {
    const bone = joint(name),
      node = bone.getTransformNode()!;
    const point = V.TransformCoordinates(
      new V(lip, 1.163, 0),
      bone.getAbsoluteInverseBindMatrix(),
    );
    return () => V.TransformCoordinates(point, node.computeWorldMatrix(true));
  }
  const upper = landmark("head"),
    lower = landmark("mouth");
  const center = () => V.Lerp(upper(), lower(), 0.5);
  return (
    root: TransformNode,
    board: V,
    slot: number,
    yaw: number,
    t: number,
  ) => {
    const weight = ease((t - 2) / 6) * ease((22 - t) / 9);
    if (!weight) return;
    const food = traySlot(slot);
    const from = pivot.computeWorldMatrix(true).getTranslation();
    const axis = center().subtract(from);
    const length = axis.length();
    const desiredY = board.y + 0.123 - from.y;
    const pitch =
      Math.asin(Math.max(-0.98, Math.min(0.98, desiredY / length))) -
      Math.atan2(axis.y, Math.hypot(axis.x, axis.z));
    const lateral = food.x * Math.sin(yaw) + food.z * Math.cos(yaw);
    const turn = Math.max(-0.39, Math.min(0.39, lateral / length));
    aimHead(rig, yaw, pitch * weight, turn * weight, "spine_4");
    const jaw = center();
    root.position.x += (board.x + food.x - jaw.x) * weight;
    root.position.z += (board.z + food.z - jaw.z) * weight;
  };
}

// Tray planks at 84 mm with a 127 mm rim. Blend over the pad's radius
// so the planted front foot climbs instead of cutting through the lip.
export function traySupport(board: V, size: number) {
  const radius = 0.09 * size;
  return (x: number, z: number) => {
    const inset = Math.min(
      0.72 - Math.abs(x - board.x),
      0.478 - Math.abs(z - board.z),
    );
    const overlap = ease((inset + radius * 1.5) / radius);
    return board.y + overlap * (0.127 - 0.043 * ease((inset - 0.058) / radius));
  };
}
