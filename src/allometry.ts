// Rest-space development. Local +X points toward the snout, +Y is up.
// Both the surface and attached details see the same continuous field.
import {
  MorphTarget,
  MorphTargetManager,
  type Mesh,
  type Geometry,
} from "@babylonjs/core";
import salmonids from "./salmonids.json" with { type: "json" };
import type { Species } from "./world.ts";

function ramp(start: number, end: number, v: number) {
  const u = Math.min(1, Math.max(0, (v - start) / (end - start)));
  return u * u * (3 - 2 * u);
}
type Section = (x: number, y: number) => [number, number];
// tools/koi.py authors all four bodies in a common 789 mm frame.
// Taper ventral depth and girth together with the fin sockets. Preserve
// the cranial plates, tail fan and the dorsal hinge line.
function fry(
  scale: number,
  belly: number,
  girth: number,
  shoulder: number,
): Section {
  return (x, y) => {
    const u = x / scale;
    const trunk = ramp(-0.27, -0.086, u) * ramp(0.223, shoulder, u);
    return [
      y * (1 - belly * trunk * ramp(0.02, -0.025, y / scale)),
      1 - girth * trunk,
    ];
  };
}
const juvenileFish: Record<keyof typeof salmonids, Section> = {
  虹鱒: fry(salmonids.虹鱒.length / 0.789, 0.26, 0.2, 0.092),
  北極紅點鮭: fry(salmonids.北極紅點鮭.length / 0.789, 0.31, 0.22, 0.107),
  北極茴魚: fry(salmonids.北極茴魚.length / 0.789, 0.27, 0.19, 0.081),
};
const profiles: Partial<Record<Species, Section>> = {
  ...juvenileFish,
  錦鯉: fry(1, 0.32, 0.255, 0.119),
  普氏野馬(x, y) {
    // Shorter rib depth leaves more leg exposed. Mask out hooves, muzzle,
    // eyes and ear roots. Shorten the foal’s upright fringe at its crest.
    const trunk =
      ramp(-0.84, -0.48, x) *
      ramp(0.94, 0.52, x) *
      ramp(0.37, 0.7, y) *
      ramp(1.44, 1.19, y);
    const flank =
      ramp(-0.68, -0.24, x) *
      ramp(0.62, 0.29, x) *
      ramp(0.43, 0.61, y) *
      ramp(1.23, 0.64, y);
    // Approximate the steppe.py neck profile after the Equid 0.9 scale.
    // Fade out before the poll, where ear and fringe overlap in X.
    const crest = 1.575 + 0.64 * (x - 0.68) - 0.58 * (x - 0.68) ** 2;
    const hair = ramp(0.39, 0.53, x) * ramp(0.94, 0.83, x);
    const shortening =
      0.39 * hair * Math.max(0, y - crest) * ramp(crest, crest + 0.045, y);
    return [y + 0.138 * flank + 0.033 * trunk - shortening, 1 - 0.176 * trunk];
  },
  灣鱷(x, y) {
    const trunk =
      ramp(-1.55, -0.56, x) * ramp(0.76, 0.34, x) * ramp(0.085, 0.25, y);
    const rostrum = ramp(1.04, 1.37, x);
    return [
      y + 0.042 * trunk * ramp(0.46, 0.17, y),
      1 - 0.22 * trunk - 0.17 * rostrum,
    ];
  },
  異齒龍(x, y) {
    // Speculative juvenile sail. Keep the rib bases fixed and taper the
    // displacement towards the ends, including the membrane's outer rim.
    const sail = ramp(-1.11, -0.61, x) * ramp(0.79, 0.41, x);
    const crest = Math.max(0, y - 0.64) * ramp(0.64, 0.82, y);
    const trunk = sail * ramp(0.1, 0.3, y) * ramp(0.72, 0.54, y);
    return [
      y - 0.43 * sail * crest + 0.058 * trunk * ramp(0.47, 0.19, y),
      1 - 0.145 * trunk,
    ];
  },
};
type Surface = { positions: Float32Array; normals: Float32Array };
const cache = new WeakMap<Geometry, Surface>();
function surface(base: Geometry, section: Section) {
  const existing = cache.get(base);
  if (existing) return existing;
  const p = base.getVerticesData("position")!,
    n = base.getVerticesData("normal")!;
  const positions = new Float32Array(p.length),
    normals = new Float32Array(n.length);
  // Transport the authored normals by the inverse transpose of the local
  // deformation. Recomputing face normals would split smooth UV seams.
  const d = 0.0001;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i],
      y = p[i + 1],
      z = p[i + 2];
    const [h, width] = section(x, y);
    const [hx, wx] = section(x + d, y),
      [hy, wy] = section(x, y + d);
    positions[i] = x;
    positions[i + 1] = h;
    positions[i + 2] = z * width;
    const nz = n[i + 2] / width;
    const ny = (n[i + 1] * d - nz * z * (wy - width)) / (hy - h);
    const nx = n[i] - (ny * (hx - h) + nz * z * (wx - width)) / d;
    const len = Math.hypot(nx, ny, nz);
    normals[i] = nx / len;
    normals[i + 1] = ny / len;
    normals[i + 2] = nz / len;
  }
  const result = { positions, normals };
  cache.set(base, result);
  return result;
}

// Called once per actor and LOD, before the per-coat geometry is bound.
// No manager, texture or vertex upload for animals introduced as adults.
export function development(mesh: Mesh, species: Species) {
  const section = profiles[species];
  if (!section) return;
  const base = mesh.geometry!;
  let manager: MorphTargetManager | undefined;
  function release() {
    manager?.dispose();
    manager = undefined;
  }
  mesh.onDisposeObservable.addOnce(release);
  return (weight: number) => {
    if (weight === 0) {
      if (manager) {
        mesh.morphTargetManager = null;
        release();
      }
      return;
    }
    if (!manager) {
      if (mesh.morphTargetManager)
        throw Error("育成形變與既有形變衝突 " + species);
      const data = surface(base, section);
      manager = new MorphTargetManager(mesh.getScene());
      const target = new MorphTarget("Juvenile", weight, mesh.getScene());
      target.setPositions(data.positions);
      target.setNormals(data.normals);
      manager.addTarget(target);
      mesh.morphTargetManager = manager;
    } else manager.getTarget(0).influence = weight;
  };
}
