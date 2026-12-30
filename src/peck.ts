import { cliff, isPterosaur } from "./pterosaurs.ts";
import { Vector3 as V, type Mesh, type Skeleton } from "@babylonjs/core";
import { aimHead } from "./feeding.ts";
import { angleDelta, ease } from "./motion.ts";
import { traySlot } from "./provisions.ts";
import { catalog, type Species } from "./world.ts";

// Choose a stance around the reserved serving. Prefer short turns, but leave
// space on the boards for both talons even when the meal is on the near edge.
export function stance(
  slot: number,
  facing: number,
  approach: number,
  reach: number,
) {
  const { x, z } = traySlot(slot);
  const startX = approach * Math.cos(facing),
    startZ = -approach * Math.sin(facing);
  let best = Infinity;
  let result = { dx: 0, dz: 0, turn: 0 };
  for (let k = -36; k <= 36; k++) {
    const turn = (k * Math.PI) / 36;
    const yaw = facing + turn;
    const px = x + reach * Math.cos(yaw),
      pz = z - reach * Math.sin(yaw);
    const dx = px - startX,
      dz = pz - startZ;
    const edge = Math.max(0, Math.abs(px) - 0.5, Math.abs(pz) - 0.27);
    const score = dx * dx + dz * dz + 0.033 * turn * turn + 80 * edge * edge;
    if (score < best) {
      best = score;
      result = { dx, dz, turn };
    }
  }
  return result;
}
// Project the upper jaw's arc around spine_2 onto the board. Landmarks
// match the bind pose in tools/pterosaur.py, including the scaled juvenile head.
export function peckReach(species: Species, size: number, young: number) {
  const c = catalog[species];
  if (!("span" in c)) throw Error("需要飛行骨架");
  const scale = c.span / 3.5 * size;
  if (!isPterosaur(species)) return scale * (.578 - .045 * young);
  const head = cliff[species].nursery.head * young;
  const tip = .846 + .152 * c.bill * .89;
  const x = tip - .392 + head * (tip - .709);
  const y = .461 - .396 + head * (.461 - .562);
  const drop = .396 - .019 / scale;
  return scale * (.392 + Math.sqrt(Math.max(0, x*x + y*y - drop*drop)));
}

function beak(rig: Skeleton, species: Species) {
  const c = catalog[species];
  if (!("span" in c)) throw Error("需要猛禽骨架");
  const unit = c.span / 3.5,
    skull = "skull" in c ? c.skull : 1;
  const upper = rig.bones.find((b) => b.name === "mouth_upper")!;
  const joint = upper.getTransformNode()!;
  const anchor = (x: number, h: number) =>
    V.TransformCoordinates(
      new V(
        0.846 + x * c.bill * 0.89,
        0.56 + (h - 0.56) * skull,
        0,
      ).scaleInPlace(unit),
      upper.getAbsoluteInverseBindMatrix(),
    );
  const hook = anchor(0.152, 0.461),
    throat = anchor(-0.045, 0.5);
  const point = (a: V) =>
    V.TransformCoordinates(a, joint.computeWorldMatrix(true));
  return {
    unit,
    hook,
    throat,
    point,
    bend: isPterosaur(species) ? anchor(0.142, 0.468) : anchor(0.172, 0.48),
  };
}

// Leave the longest toe on the dry side of the 1.5 m cell boundary.
export function shoreStance(species: Species, size: number) {
  const c = catalog[species];
  if (!("span" in c)) throw Error("需要猛禽骨架");
  return 1.482 - ((isPterosaur(species) ? 0.41 : 0.155) * size * c.span) / 3.5;
}

// The baked peck reaches a board. Pitch the upper body around the planted
// hips to meet water instead. Only test the short arc of the beak, keeping
// the lower body and the navigation root independent of the correction.
export function sipRig(rig: Skeleton, species: Species) {
  const { hook, bend, point } = beak(rig, species);
  const chest = rig.bones
    .find((b) => b.name === "spine_0")!
    .getTransformNode()!;
  return (
    phase: number,
    yaw: number,
    origin: V,
    water: (d: number) => number,
  ) => {
    const weight = ease((phase * 30 - 10) / 4) * ease((20 - phase * 30) / 4);
    if (!weight) return;
    const center = chest.computeWorldMatrix(true).getTranslation();
    const forward = new V(-Math.cos(yaw), 0, Math.sin(yaw));
    const start = V.Dot(center.subtract(origin), forward) - 1.5;
    const height = center.y - origin.y;
    const tips = [hook, bend].map((t) => {
      const offset = point(t).subtract(center);
      return { x: V.Dot(offset, forward), y: offset.y };
    });
    let lo = -0.33,
      hi = 0.16;
    for (let i = 0; i < 9; i++) {
      const pitch = (lo + hi) / 2,
        c = Math.cos(pitch),
        s = Math.sin(pitch);
      const gap = Math.min(
        ...tips.map(
          ({ x, y }) => height + x * s + y * c - water(start + x * c - y * s),
        ),
      );
      if (gap > -0.004) hi = pitch;
      else lo = pitch;
    }
    aimHead(rig, yaw, (weight * (lo + hi)) / 2, 0, "spine_0");
    const front = point(hook),
      curve = point(bend);
    return front.y < curve.y ? front : curve;
  };
}

export function peckRig(rig: Skeleton, species: Species, fish: Mesh) {
  const { unit, hook, throat, point } = beak(rig, species);
  const neck = isPterosaur(species)
    ? rig.bones.find(b => b.name === "spine_2")!.getTransformNode()!
    : null;
  return (phase: number, slot: number, tray: V, yaw: number, size: number) => {
    fish.setEnabled(phase >= 0 && phase < 0.88);
    if (!fish.isEnabled()) return;
    const contact = ease((phase - 0.38) / 0.105) * ease((0.62 - phase) / 0.105);
    const pickup = ease((phase - 0.465) / 0.055);
    const swallow = ease((phase - 0.71) / 0.17);
    const start = traySlot(slot);
    fish.position.set(tray.x + start.x, tray.y + 0.105, tray.z + start.z);
    if (neck && phase > .38 && phase < .87) {
      // Lift through the neck without rotating the planted wrists. Hold the
      // catch clear of the boards before turning it towards the throat.
      const center = neck.computeWorldMatrix(true).getTranslation();
      const delta = point(hook).subtract(center);
      const forward = -delta.x * Math.cos(yaw) + delta.z * Math.sin(yaw);
      const radius = Math.hypot(forward, delta.y);
      const lift = ease((phase - .5) / .185);
      const goal = tray.y + .119 + .136 * lift;
      const target = Math.max(goal, center.y + delta.y * lift + (goal - center.y) * (1 - lift));
      const angle = Math.asin(Math.max(-1, Math.min(1, (target - center.y) / radius)));
      const weight = ease((phase - .38) / .09) * ease((.87 - phase) / .16);
      aimHead(rig, yaw, weight * (angle - Math.atan2(delta.y, forward)), 0, "spine_2");
    } else if (!neck && contact) {
      const excess = point(hook).y - tray.y - 0.117;
      aimHead(
        rig,
        yaw,
        -contact *
          Math.max(-0.12, Math.min(0.23, excess / (unit * size * 0.62))),
        0,
        "spine_0",
      );
    }
    if (pickup) {
      const target = V.Lerp(point(hook), point(throat), swallow);
      target.y -= 0.009 * (1 - swallow);
      V.LerpToRef(fish.position, target, pickup, fish.position);
    }
    const angle = start.yaw;
    fish.rotation.y = angle + angleDelta(angle, yaw + Math.PI / 2) * pickup;
    const clearance = ease((fish.position.y - tray.y - .105) / .05);
    fish.rotation.z = .33 * Math.sin(Math.PI * pickup) * clearance + swallow * .54;
    fish.scaling
      .set(start.length, 1, start.depth)
      .scaleInPlace(1 - 0.92 * swallow);
  };
}
