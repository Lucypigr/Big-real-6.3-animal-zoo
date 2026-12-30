import { cranial, isPermian } from "./permian.ts";
import {
  Matrix,
  Quaternion,
  Vector3 as V,
  type Mesh,
  type Skeleton,
} from "@babylonjs/core";
import { angleDelta, ease } from "./motion.ts";
import { traySlot } from "./provisions.ts";

// The neck turns first, keeping the tail on the approach axis. The
// remaining displacement belongs to the feet, never to the reserved meal.
export function biteStance(
  slot: number,
  yaw: number,
  reach: number,
  size: number,
  young: number,
  sail: boolean,
  t: number,
  fox = false,
  shell = 0,
  crown = 0,
  runner = 0,
) {
  const { x, z } = traySlot(slot);
  if (runner) {
    // Horizontal distance from the hip after the baked chest and neck bend.
    const offset = (.341*runner+.092)*size-reach;
    return {dx:x+offset*Math.cos(yaw),dz:z-offset*Math.sin(yaw),
      weight:ease(t/10)*ease((35-t)/10),turn:0,pitch:0};
  }
  if (crown) {
    // The rostral beak rotates about the shoulder, not the crocodile jaw.
    const pitch = Math.asin((.238-.105/crown)/.311)-.193;
    const offset = (.161+.303*Math.cos(pitch)-.059*Math.sin(pitch))*size*crown-reach;
    return {dx:x+offset*Math.cos(yaw),dz:z-offset*Math.sin(yaw),
      weight:ease(t/10)*ease((35-t)/10),turn:0,pitch:0};
  }
  if (shell) {
    // A short neck cannot reach the outer row from outside the board.
    // Keep the supporting feet inboard and point the beak toward the ration.
    const outward = Math.atan2(z, -x);
    const radius = 0.49 * shell * size;
    const weight = ease(t / 11) * ease((35 - t) / 10);
    return {
      dx: x + radius * Math.cos(outward) - reach * Math.cos(yaw),
      dz: z - radius * Math.sin(outward) + reach * Math.sin(yaw),
      weight, turn: 0, pitch: 0, bodyTurn: weight * angleDelta(yaw, outward),
    };
  }
  const side = x * Math.sin(yaw) + z * Math.cos(yaw);
  const neck = 0.883 * size * (1 + (sail ? 0.13 : 0.17) * young);
  const turn = Math.asin(Math.max(-0.43, Math.min(0.43, side / neck)));
  const dx =
    x + (size * 0.68 - reach) * Math.cos(yaw) + neck * Math.cos(yaw + turn);
  const dz =
    z - (size * 0.68 - reach) * Math.sin(yaw) - neck * Math.sin(yaw + turn);
  const weight = ease(t / 8) * ease((35 - t) / 9);
  // Food is always on the same board, even for a juvenile with shorter legs.
  const pitch = fox
    ? Math.atan2(0.105 - 0.26 * size, 0.56 * size) *
      ease((t - 2) / 6) *
      ease((30 - t) / 7)
    : Math.atan2(0.098 * (1 - size) + young * 0.015, neck) *
      ease((t - 2) / 5) *
      ease((21 - t) / 6);
  return { dx, dz, weight, turn: turn * weight, pitch };
}

// The two lip landmarks are in GLB bind coordinates, not scene coordinates.
// Sampling after the clip blend makes the bite follow the actual jaw at each LOD.
export function bitePose(
  rig: Skeleton,
  sail: boolean,
  fish: Mesh,
  foxLip?: number,
  shell = 0,
  crown = 0,
  runner = 0,
  neck = 0,
  muzzle = 0,
  species?: string,
) {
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
    bottom = lip(foxLip || neck || muzzle ? "mouth" : "mandible");
  const serve = (t: number, slot: number, tray: V, yaw: number) => {
    fish.setEnabled(t >= 0 && t < 0.81);
    if (!fish.isEnabled()) return;
    const pull = ease((t - 0.52) / 0.29);
    const x = 1.598 - 0.081 * ease((t - 0.27) / 0.16) - 0.46 * pull;
    const bind = muzzle ? new V(muzzle-.026*pull,.2848,0) : neck ? new V(4.719-.215*pull,neck+2.147,0) : runner ? new V((.432-.049*pull)*runner,.34*runner,0) : crown ? new V((.46-.061*pull)*crown,.18*crown,0) : shell ? new V((.514-.076*pull)*shell,.179*shell,0) : foxLip
      ? new V(foxLip - 0.2 * pull, 1.163 + 0.064 * pull, 0)
      : isPermian(species) ? new V(...cranial(species,x,.328+.091*pull,0)) : new V(x, sail ? 0.328 + 0.091 * pull : 0.321, 0);
    const target = V.Lerp(top(bind), bottom(bind), 0.5);
    const start = traySlot(slot);
    const place = tray.add(new V(start.x, 0.105, start.z));
    const pickup = ease((t - 0.25) / 0.1);
    V.LerpToRef(place, target, pickup, fish.position);
    fish.rotation.y =
      start.yaw + angleDelta(start.yaw, yaw + Math.PI / 2) * pickup;
    fish.rotation.z = 0.19 * Math.sin(Math.PI * pickup);
    fish.scaling
      .set(start.length, 1, start.depth)
      .scaleInPlace((1 - 0.83 * pull)*(muzzle ? 1-.774*pickup : shell ? 1-.63*pickup : 1));
  };
  return {
    serve,
    tip: () =>
      bottom(
        muzzle ? new V(muzzle,.2848,0) : neck ? new V(4.764,neck+2.094,0) : runner ? new V(.435*runner,.34*runner,0) : crown ? new V(.46*crown,.18*crown,0) : shell ? new V(.517*shell,.179*shell,0) : foxLip ? new V(foxLip, 1.155, 0) : new V(1.598, sail ? 0.302 : 0.3, 0),
      ),
  };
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
export function surfaceBite(
  rig: Skeleton,
  length: number,
  lip: number,
  forward = 0.356,
) {
  const head = rig.bones.find((b) => b.name === "head")!;
  const anchor = V.TransformCoordinates(
    new V(forward, lip, 0).scale(length / 0.789),
    head.getAbsoluteInverseBindMatrix(),
  );
  const joint = head.getTransformNode()!;
  return () => V.TransformCoordinates(anchor, joint.computeWorldMatrix(true));
}

// Cervical pivot and lower lip in the four-metre Permian bind frame. A
// raised terrace is wet at 46 cm from the tile edge. Keep the feet on the
// approach cell and solve elevation with the neck, including jaw motion.
export function terraceStance(
  size: number,
  rise: number,
  time: number,
  lowWater?: number,
) {
  const up = rise > 0;
  const level = up ? 0.433 : -0.495;
  const angle = Math.asin(
    Math.max(-0.92, Math.min(0.81, (level / size - 0.39) / 1.08)),
  );
  const reach = (0.52 + 1.08 * Math.cos(angle)) * size;
  const distance = Math.min(1.5 - 0.54 * size, (up ? 1.96 : 1.78) - reach);
  const approach = ease(time / 6) * ease((30 - time) / 6);
  const sip = ease((time - 8) / 4) * ease((22 - time) / 4);
  return {
    // On a descending turf shoulder the forefeet step onto the slope.
    // The pivot follows the body, so solve against world height after planting.
    distance: lowWater === undefined ? distance : 1.55 - 1.1 * size,
    lowWater,
    angle,
    weight: up || lowWater !== undefined ? approach : sip,
    clearance: (1 - sip) * (up ? 0.16 : lowWater !== undefined ? 0.44 : 0),
  };
}
export function terraceNeck(
  rig: Skeleton,
  yaw: number,
  tip: V,
  stance: ReturnType<typeof terraceStance>,
) {
  const pivot = rig.bones
    .find((b) => b.name === "cervical")!
    .getTransformNode()!
    .computeWorldMatrix(true)
    .getTranslation();
  const offset = tip.subtract(pivot);
  const angle = Math.atan2(offset.y, Math.hypot(offset.x, offset.z));
  const target =
    stance.lowWater === undefined
      ? stance.angle
      : Math.asin(
          Math.max(
            -0.94,
            Math.min(0, (stance.lowWater - pivot.y) / offset.length()),
          ),
        );
  aimHead(
    rig,
    yaw,
    (target + stance.clearance - angle) * stance.weight,
    0,
    "cervical",
  );
}

// The distal pad picks up the ration, then the baked trunk coils under the lip.
export function trunkPose(rig: Skeleton, food: Mesh) {
  const link = rig.bones.find((b) => b.name === "trunk11")!;
  const local = V.TransformCoordinates(new V(2.891, .089, 0), link.getAbsoluteInverseBindMatrix());
  function tip() {
    return V.TransformCoordinates(local,link.getTransformNode()!.computeWorldMatrix(true));
  }
  return {tip,serve(t:number,slot:number,tray:V,yaw:number) {
    food.setEnabled(t>=0 && t<.807);
    if(!food.isEnabled()) return;
    const from=traySlot(slot), weight=ease((t-.22)/.141);
    V.LerpToRef(tray.add(new V(from.x,.105,from.z)),tip(),weight,food.position);
    food.rotation.y=from.yaw+angleDelta(from.yaw,yaw)*weight;
    food.scaling.set(from.length,1,from.depth).scaleInPlace(1-ease((t-.721)/.086));
  }};
}
