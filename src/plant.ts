import {
  Quaternion as Q,
  Vector3 as V,
  Matrix,
  type Skeleton,
  type TransformNode,
} from "@babylonjs/core";
import { ease } from "./motion.ts";

// All three LODs of the tetrapod rig have the same bone names and lengths.
type Foot = { point: V; cycle: number };
export type Supports = Map<string, Foot>;
function align(node: TransformNode, from: V, to: V) {
  const inv = Matrix.Invert(node.getWorldMatrix());
  const local = (v: V) => V.TransformNormal(v, inv).normalize();
  const delta = Q.Identity();
  Q.FromUnitVectorsToRef(local(from), local(to), delta);
  node.rotationQuaternion = node
    .rotationQuaternion!.multiply(delta)
    .normalize();
}
function solve(
  hip: TransformNode,
  knee: TransformNode,
  ankle: TransformNode,
  target: V,
) {
  const h = hip.getAbsolutePosition().clone(),
    k = knee.getAbsolutePosition().clone(),
    p = ankle.getAbsolutePosition().clone();
  const thigh = k.subtract(h),
    shin = p.subtract(k);
  const a = thigh.length(),
    b = shin.length(),
    line = target.subtract(h);
  const reach = Math.max(
    Math.abs(a - b) + 0.001,
    Math.min(a + b - 0.001, line.length()),
  );
  if (line.lengthSquared() < 1e-8) return;
  line.normalize();
  const pole = thigh.subtract(line.scale(V.Dot(line, thigh)));
  if (pole.lengthSquared() < 1e-8) return;
  const along = (a * a + reach * reach - b * b) / (2 * reach);
  const bend = line
    .scale(along)
    .add(pole.normalize().scale(Math.sqrt(Math.max(0, a * a - along * along))));
  const old = hip
    .rotationQuaternion!.multiply(knee.rotationQuaternion!)
    .multiply(ankle.rotationQuaternion!);
  align(hip, thigh, bend);
  ankle.computeWorldMatrix(true);
  align(
    knee,
    ankle.getAbsolutePosition().subtract(knee.getAbsolutePosition()),
    line.scale(reach).subtract(bend),
  );
  // Cancel the two adjustments at the wrist to retain the baked sole pitch.
  ankle.rotationQuaternion = hip
    .rotationQuaternion!.multiply(knee.rotationQuaternion!)
    .invert()
    .multiply(old);
}
export function contactRig(skeleton: Skeleton) {
  const byName = new Map(
    skeleton.bones.map((b) => [b.name, b.getTransformNode()]),
  );
  // Equid pasterns extend past the lower leg. Solve to the ankle and
  // measure floor error at the hoof, preserving the distal chain orientation.
  const paw = byName.has("front_leg_tip_l");
  const bear = byName.has("hind1Digit4");
  const primate=bear && byName.has("tail_8");
  const elephant=byName.has("trunk11") || byName.has("neck_11");
  if (elephant || bear || paw || byName.has("front_leg_leaf_l")) {
    const limbs = ["front", "back"].flatMap((end) =>
      ["l", "r"].map((side) => {
        if (bear || elephant) {
          const name = (end === "front" ? "fore" : "hind") + (side === "l" ? "1" : "-1");
          return {name, hip:byName.get(name+"Upper")!,knee:byName.get(name+"Lower")!,
            ankle:byName.get(name+"Heel")!,hoof:byName.get(name+"Foot")!};
        }
        const joint = (part: string) =>
          byName.get(end + "_leg_" + part + "_" + side)!;
        return {
          name: end + side,
          hip: joint("upper"),
          knee: joint("lower"),
          ankle: joint("ankle"),
          hoof: joint(paw ? "tip" : "leaf"),
        };
      }),
    );
    return (
      supports: Supports,
      phase: number,
      floor: number,
      blending: boolean,
      settle = false,
      size = 1,
      _meal?: unknown,
      ground?: (x: number, z: number) => number,
    ) => {
      if (blending || settle) supports.clear();
      for (const { name, hip, knee, ankle, hoof } of limbs) {
        const point = hoof.computeWorldMatrix(true).getTranslation();
        const gap = (point.y - (ground?.(point.x, point.z) ?? floor)) / size - (primate ? .019 : elephant ? .141 : bear ? .075 : 0);
        const delta = V.Zero();
        delta.y = Math.max(0, 0.014 - gap) * size;
        const prior = supports.get(name);
        if (gap > 0.066 || blending || settle) supports.delete(name);
        else if (!prior || phase - prior.cycle > 0.75) {
          if (gap < 0.032) supports.set(name, { point, cycle: phase });
        } else {
          const offset = prior.point.subtract(point);
          offset.y = 0;
          // Release through yaw changes before a planted leg would cross its partner.
          if (offset.length() > 0.18 * size) supports.delete(name);
          else
            delta.addInPlace(
              offset.scale((1 - ease((gap - 0.022) / 0.044)) * 0.82),
            );
        }
        // Broad pads cannot follow the body's pitch at the crest or foot
        // of a ramp. Fit the sole to its own patch after horizontal locking.
        // These rigs share Blender's local +Z pad normal. Keep swing/toe-off.
        if (ground && (elephant || (bear && !primate)) && gap < 0.10) {
          const radius = (elephant ? (byName.has("neck_11") ? .22 : .31) : .14) * size;
          const x = point.x + delta.x, z = point.z + delta.z;
          const west = ground(x-radius,z), east = ground(x+radius,z);
          const north = ground(x,z-radius), south = ground(x,z+radius);
          const normal = new V(west-east,2*radius,north-south).normalize();
          const pad = V.TransformNormal(new V(0,0,1),hoof.getWorldMatrix()).normalize();
          const weight = 1 - ease((gap - .035) / .065);
          const up = V.Lerp(pad, normal, weight).normalize();
          if (pad.y > .5 && normal.y > .75) {
            align(hoof,pad,up);
            const highest = Math.max(ground(x,z),
              west-radius*up.x/up.y, east+radius*up.x/up.y,
              north-radius*up.z/up.y, south+radius*up.z/up.y);
            const thickness = (elephant ? .156 : .089) * size;
            delta.y = Math.max(0, highest + thickness/up.y - point.y);
          }
        }
        if (delta.lengthSquared() > 1e-6)
          solve(hip, knee, ankle, ankle.getAbsolutePosition().add(delta));
      }
    };
  }
  const biped = byName.has("hind1Metatarsus");
  const shell = byName.has("neck2");
  const pad = biped ? Math.abs(skeleton.bones.find(b=>b.name==="hind1Foot")!.getAbsoluteInverseBindMatrix().clone().invert().getTranslation().y) : shell ? Math.abs(skeleton.bones.find(b=>b.name==="fore1Foot")!.getAbsoluteInverseBindMatrix().clone().invert().getTranslation().y) : .052;
  // The shin and metatarsus form the last two segments in the biped.
  // The femur drives the planted stride from the authored motion.
  const legs = (biped ? ["hind-1","hind1"] : ["fore-1", "hind-1", "fore1", "hind1"]).map((name) => ({
    name,
    hip: byName.get(biped ? name+"L" : name)!,
    knee: byName.get(name + (biped ? "Metatarsus" : "L"))!,
    ankle: byName.get(name + "Foot")!,
    start: name.startsWith("fore") === name.includes("-") ? 0.75 : 0.25,
  }));
  if (legs.some((l) => !l.hip || !l.knee || !l.ankle)) return;
  return (
    supports: Supports,
    phase: number,
    floor: number,
    blending: boolean,
    settle = false,
    size = 1,
    meal?: { dx: number; dz: number; weight: number; board: V },
    ground?: (x: number, z: number) => number,
  ) => {
    if (blending || settle || meal) supports.clear();
    for (const { name, hip, knee, ankle, start } of legs) {
      if (meal) {
        // Diagonal pairs take turns supporting the body. Derive both
        // ankles from absolute progress so a seek or LOD change is safe.
        const { dx, dz, weight, board } = meal;
        const length = Math.hypot(dx, dz);
        const strides = Math.max(1, Math.ceil(length / (0.24 * size)));
        const step = weight * strides,
          cycle = Math.floor(step);
        const swing = ease(2 * (step - cycle) - (start === 0.75 ? 1 : 0));
        const offset = (cycle + swing) / strides - weight;
        const p = ankle.computeWorldMatrix(true).getTranslation();
        p.x += dx * offset;
        p.z += dz * offset;
        const edge = Math.max(
          Math.abs(p.x - board.x) - 0.72,
          Math.abs(p.z - board.z) - 0.48,
        );
        const boardHeight = shell ? 0 : 0.126 * ease((0.085 * size - edge) / (0.11 * size));
        p.y =
          floor +
          pad * size +
          boardHeight +
          (shell ? pad : 0.074) *
            size *
            Math.min(1, length / (0.12 * size)) *
            Math.sin(Math.PI * swing);
        solve(hip, knee, ankle, p);
        continue;
      }
      if (blending || settle) {
        // A rotation blend is not a linear trajectory of the end effector.
        // Guard the sole against the flat surface during the blend.
        const point = ankle.computeWorldMatrix(true).getTranslation();
        // Webbed feet use the ankle height from the species bind pose.
        const min = (ground?.(point.x, point.z) ?? floor) + pad * size;
        if (point.y < min - 0.0001) {
          point.y = min;
          solve(hip, knee, ankle, point);
        }
        continue;
      }
      // Touchdown spans the final 2% of the baked swing, when the paw
      // is already within 2 mm of the floor.
      const cycle = Math.floor(phase - start + 0.02),
        t = phase - start - cycle;
      const previous = supports.get(name);
      const point = ankle.computeWorldMatrix(true).getTranslation();
      if (t > 0.73 || !previous || cycle !== previous.cycle) {
        if (t > 0.73) supports.delete(name);
        else if (t <= 0.5) supports.set(name, { point, cycle });
        if (ground) {
          const y = ground(point.x, point.z) + pad * size;
          if (t <= 0.5 || point.y < y)
            solve(hip, knee, ankle, new V(point.x, y, point.z));
        }
        continue;
      }
      // Begin horizontal release only after the foot starts to lift.
      // Use the live ankle position so rotation between samples cannot
      // drag the last frame of a planted foot across the ground.
      const delta = previous.point
        .subtract(point)
        .scale(1 - ease((t - 0.52) / 0.21));
      delta.y = 0;
      if (ground) {
        const dy =
          ground(point.x + delta.x, point.z + delta.z) + pad * size - point.y;
        delta.y = dy >= 0 ? dy : dy * (1 - ease((t - 0.52) / 0.21));
      }
      if (delta.lengthSquared() > 0.00000025)
        solve(hip, knee, ankle, point.add(delta));
    }
  };
}

// Captured orientations belong to the old clip, not the GLB animation keys.
// Names keep interpolation continuous when the mesh is replaced mid-blend.
export type Blend = {
  action: number;
  begin: number;
  source: Map<string, Q>;
  shoreHip?: V;
  offsets?: Map<string, V>;
};
// An action can change on the same draw as the LOD. Seed the replacement
// before dispose so poseRig captures the visible pose, not its bind pose.
export function transferPose(from: Skeleton, to: Skeleton) {
  if (!translatedRig(from)) return;
  const previous = new Map(from.bones.map(b => [b.name, b.getTransformNode()]));
  for (const b of to.bones) {
    const src = previous.get(b.name), dst = b.getTransformNode();
    if (!src || !dst) continue;
    dst.position.copyFrom(src.position);
    if (src.rotationQuaternion)
      dst.rotationQuaternion?.copyFrom(src.rotationQuaternion);
  }
}
function translatedRig(skeleton: Skeleton) {
  // These limb rigs animate joint origins as well as rotations.
  // Other rigs (especially wing membranes) retain their own timing rules.
  const names = new Set(skeleton.bones.map(b => b.name));
  return names.has("neck_11") || names.has("trunk11") ||
    names.has("hind1Digit4") ||
    (names.has("neck0") && names.has("fore1Inner") && names.has("hind1L")) ||
    (names.has("nape") && names.has("hind1L"));
}
export function poseRig(skeleton: Skeleton, bird = false) {
  const translated = translatedRig(skeleton);
  const fox = skeleton.bones.some((b) => b.name === "front_leg_tip_l" || b.name==="hind1Digit4" || b.name==="trunk11");
  const hip =
    bird || (fox && !translated)
      ? skeleton.bones.find((b) => b.name === "hips")?.getTransformNode()
      : undefined;
  const nodes = skeleton.bones
    .map((b) => ({ key: b.name, node: b.getTransformNode()! }))
    .filter((b) => b.node);
  const tail = nodes.filter(
    ({ key }) =>
      /^(tail[123]|waist|peduncle|caudal)$/.test(key) ||
      (fox && /^tail_[1234]$/.test(key)),
  );
  return (
    state: Blend,
    now: number,
    action: number,
    curve: number,
    sample: () => void,
  ) => {
    if (state.action !== action) {
      // Grounded birds use different hip heights in the walk and peck clips.
      // Blend the translation with the leg rotations, even on a skipped frame.
      state.shoreHip =
        hip &&
        ((fox && state.action !== -1) ||
          (state.action === 0 && action === 4) ||
          (state.action === 4 && action === 0))
          ? hip.position.clone()
          : undefined;
      state.source.clear();
      if (state.action === -1 || !translated) state.offsets = undefined;
      if (state.action !== -1) {
        if (translated) state.offsets ??= new Map();
        for (const { key, node } of nodes) {
          if (node.rotationQuaternion)
            state.source.set(key, node.rotationQuaternion.clone());
          if (state.offsets) {
            const saved = state.offsets.get(key);
            if (saved) saved.copyFrom(node.position);
            else state.offsets.set(key, node.position.clone());
          }
        }
      }
      state.action = action;
      state.begin = now;
    }
    sample();
    if (Math.abs(curve) > 0.0001) {
      for (const { node } of tail) {
        const m = node.parent!.computeWorldMatrix(true);
        const localUp = V.TransformNormal(V.Up(), Matrix.Invert(m)).normalize();
        // Babylon's glTF root mirrors one axis in a left-handed scene.
        const lag =
          -Math.sign(m.determinant()) *
          Math.max(-0.32, Math.min(0.32, curve * 1.32));
        node.rotationQuaternion = Q.RotationAxis(localUp, lag).multiply(
          node.rotationQuaternion!,
        );
      }
    }
    if (state.source.size) {
      const mix = ease((now - state.begin) / 2.6);
      if (hip && state.shoreHip && mix < 1)
        V.LerpToRef(state.shoreHip, hip.position, mix, hip.position);
      if (mix >= 1) state.source.clear();
      else
        for (const { key, node } of nodes) {
          const offset = state.offsets?.get(key);
          if (offset) V.LerpToRef(offset, node.position, mix, node.position);
          const prior = state.source.get(key);
          if (prior && node.rotationQuaternion)
            node.rotationQuaternion = Q.Slerp(
              prior,
              node.rotationQuaternion,
              mix,
            );
        }
    }
  };
}
