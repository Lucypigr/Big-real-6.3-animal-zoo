import {
  Matrix,
  Quaternion,
  Vector3 as V,
  type Mesh,
  type Skeleton,
} from "@babylonjs/core";
import { angleDelta, ease } from "./motion.ts";
import { traySlot } from "./provisions.ts";

// The two lip landmarks are in GLB bind coordinates, not scene coordinates.
// Sampling after the clip blend makes the bite follow the actual jaw at each LOD.
export function bitePose(rig: Skeleton, sail: boolean, fish: Mesh) {
  function lip(name: string) {
    const bone = rig.bones.find((b) => b.name === name)!;
    const joint = bone.getTransformNode()!;
    const inv = bone.getAbsoluteInverseBindMatrix();
    return (bind: V) =>
      V.TransformCoordinates(
        V.TransformCoordinates(bind, inv),
        joint.computeWorldMatrix(true),
      );
  }
  const top = lip("head"),
    bottom = lip("mandible");
  const serve = (t: number, slot: number, tray: V, yaw: number) => {
    fish.setEnabled(t >= 0 && t < 0.81);
    if (!fish.isEnabled()) return;
    const pull = ease((t - 0.52) / 0.29);
    const x = 1.598 - 0.081 * ease((t - 0.27) / 0.16) - 0.46 * pull;
    const bind = new V(x, sail ? 0.328 + 0.091 * pull : 0.321, 0);
    const target = V.Lerp(top(bind), bottom(bind), 0.5);
    target.addInPlace(
      new V(Math.sin(yaw), 0, Math.cos(yaw)).scale(0.07 * (1 - pull)),
    );
    const start = traySlot(slot);
    const place = tray.add(new V(start.x, 0.105, start.z));
    const approach = ease((t - 0.07) / 0.18);
    const pickup = ease((t - 0.22) / 0.12);
    const axis = new V(-Math.cos(yaw), 0, Math.sin(yaw));
    const contact = target.add(axis.scale(0.13 * (1 - pickup)));
    contact.y = place.y;
    V.LerpToRef(place, contact, approach, fish.position);
    V.LerpToRef(fish.position, target, pickup, fish.position);
    fish.rotation.y =
      start.yaw + angleDelta(start.yaw, yaw + Math.PI / 2) * approach;
    fish.rotation.z = 0.19 * Math.sin(Math.PI * pickup);
    fish.scaling
      .set(start.length, 1, start.depth)
      .scaleInPlace(1 - 0.83 * pull);
  };
  return { serve, tip: () => bottom(new V(1.598, sail ? 0.302 : 0.3, 0)) };
}

// Rotate in the rig parent's coordinates, including GLB handedness.
// The feet stay on dry land even when the pond is a terrace away.
export function aimHead(
  rig: Skeleton,
  yaw: number,
  pitch: number,
  turn = 0,
  joint = "head",
) {
  const head = rig.bones.find((b) => b.name === joint)!.getTransformNode()!;
  const parent = head.parent!.computeWorldMatrix(true);
  const axis = V.Cross(new V(-Math.cos(yaw), 0, Math.sin(yaw)), V.Up());
  const local = V.TransformNormal(axis, Matrix.Invert(parent)).normalize();
  const sign = Math.sign(parent.determinant());
  const tilt = Quaternion.RotationAxis(local, sign * pitch);
  if (turn) {
    const vertical = V.TransformNormal(
      V.Up(),
      Matrix.Invert(parent),
    ).normalize();
    head.rotationQuaternion = Quaternion.RotationAxis(vertical, sign * turn)
      .multiply(tilt)
      .multiply(head.rotationQuaternion!);
  } else head.rotationQuaternion = tilt.multiply(head.rotationQuaternion!);
}

// One attachment per active rig. The reference mouth landmark is unscaled
// and in bind space, so the current spine, head and juvenile scales apply.
export function surfaceBite(rig: Skeleton, length: number, lip: number) {
  const head = rig.bones.find((b) => b.name === "head")!;
  const anchor = V.TransformCoordinates(
    new V(0.356, lip, 0).scale(length / 0.789),
    head.getAbsoluteInverseBindMatrix(),
  );
  const joint = head.getTransformNode()!;
  return () => V.TransformCoordinates(anchor, joint.computeWorldMatrix(true));
}
