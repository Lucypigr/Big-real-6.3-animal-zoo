import { crocodilian } from "./fauna.ts";
export const needsShoreBite = (name: string) =>
  isPermian(name) || (crocodilian(name) && name !== "灣鱷");
import {
  Vector3 as V,
  type Skeleton,
  type TransformNode,
} from "@babylonjs/core";
import { aimHead } from "./feeding.ts";
import { cranial, isPermian } from "./permian.ts";
import { traySlot } from "./provisions.ts";
import { ease } from "./motion.ts";

// Read the lower arch after animation and growth. The direct head and the
// articulated neck have different pivots even at the same body length.
export function shoreBite(rig: Skeleton, species: string) {
  const jaw = rig.bones.find((b) => b.name === "mandible")!;
  const head = rig.bones.find((b) => b.name === "head")!.getTransformNode()!;
  const chin = isPermian(species)
    ? new V(...cranial(species, 1.575, 0.296, 0))
    : new V(1.55, 0.26, 0);
  const bind = V.TransformCoordinates(chin, jaw.getAbsoluteInverseBindMatrix());
  const sample = () =>
    V.TransformCoordinates(
      bind,
      jaw.getTransformNode()!.computeWorldMatrix(true),
    );
  return (
    root: TransformNode,
    board: V,
    portion: number,
    yaw: number,
    t: number,
  ) => {
    const point = sample();
    const pivot = head.getAbsolutePosition();
    const dy = point.y - pivot.y;
    const forward =
      -(point.x - pivot.x) * Math.cos(yaw) +
      (point.z - pivot.z) * Math.sin(yaw);
    const reach = Math.hypot(dy, forward);
    const height = point.y - board.y;
    const hold = ease(t / 7) * ease((18 - t) / 5);
    const level = Math.max(0.096, height + (0.105 - height) * hold);
    if (reach > 0.001 && height !== level) {
      const pitch =
        Math.asin(
          Math.max(-1, Math.min(1, (level + board.y - pivot.y) / reach)),
        ) - Math.atan2(dy, forward);
      aimHead(rig, yaw, pitch);
    }
    if (hold > 0) {
      const p = sample(),
        slot = traySlot(portion);
      root.position.x += (board.x + slot.x - p.x) * hold;
      root.position.z += (board.z + slot.z - p.z) * hold;
    }
  };
}
