import carps from "./cyprinids.json" with {type:"json"};
import { talonMap, dromaeosaurModels } from "./dromaeosaurs.ts";
import { isHadrosaur } from "./hadrosaurs.ts";
import { isAnkylosaur } from "./ankylosaurs.ts";
import { isStegosaur } from "./stegosaurs.ts";
import { scrubMap, grazerModels } from "./ceratopsians.ts";
import { shoalsMap, terrapinModels } from "./terrapins.ts";
import { cliffMap, pterosaurModels } from "./pterosaurs.ts";
import { pelagicMap, marineModels } from "./ichthyosaurs.ts";
import { reefModels, reefMap } from "./catsharks.ts";
import { den } from "./foxes.ts";
import { fossils, fern, cranial } from "./permian.ts";
import { percidModels, percidMap } from "./school.ts";
import { antelopes } from "./bovids.ts";
import { primateMap } from "./primates.ts";
import { sauropodMap } from "./sauropods.ts";
import { elephantMap, elephantModels } from "./elephants.ts";
import { herd, stags } from "./equids.ts";
// Rest-space development. Local +X points toward the snout, +Y is up.
// Both the surface and attached details see the same continuous field.
import {
  MorphTarget,
  MorphTargetManager,
  type Mesh,
  type Geometry,
} from "@babylonjs/core";
import raptors from "./raptors.json" with { type: "json" };
import salmonids from "./salmonids.json" with { type: "json" };
import type { Species } from "./world.ts";

function ramp(start: number, end: number, v: number) {
  const u = Math.min(1, Math.max(0, (v - start) / (end - start)));
  return u * u * (3 - 2 * u);
}
type Section = (x: number, y: number) => [number, number];
// tools/koi.py authors the ray-finned bodies in a common 789 mm frame.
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
// Independent fledglings have less pectoral bulk. Invert the authoring
// scale in raptor.py, with the keel below the shoulder and ahead of the legs.
function fledgling(span: number, keel: number, breadth: number): Section {
  const scale = span / 3.5;
  return (x, y) => {
    const u = x / scale,
      h = y / scale;
    const chest = ramp(-0.12, 0.19, u) * ramp(0.63, 0.34, u);
    const underside = ramp(0.49, 0.23, h) * ramp(0.09, 0.17, h);
    return [
      y + scale * keel * chest * underside,
      1 - breadth * chest * ramp(0.12, 0.26, h) * ramp(0.62, 0.38, h),
    ];
  };
}
const foal: Section = (x, y) => {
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
  // Taper the distal tail brush around its bind axis, leaving the dock
  // and the four articulated segments intact. Refine the young muzzle
  // without displacing the bite plane or the orbital patches.
  const brush = ramp(-0.88, -1.44, x);
  const bridge = ramp(1.21, 1.34, x) * ramp(1.46, 1.38, x);
  return [
    y + 0.138 * flank + 0.033 * trunk - shortening - 0.25 * brush * (y - 1.244),
    1 - 0.176 * trunk - 0.37 * brush - 0.105 * bridge,
  ];
};
function lowSynapsid(reduction: number): Section {
  return (x, y) => {
    // Speculative juvenile sail. Keep the rib bases fixed and taper the
    // displacement towards the ends, including the membrane's outer rim.
    const sail = ramp(-1.11, -0.61, x) * ramp(0.79, 0.41, x);
    const crest = Math.max(0, y - 0.64) * ramp(0.64, 0.82, y);
    const trunk = sail * ramp(0.1, 0.3, y) * ramp(0.72, 0.54, y);
    return [
      y - reduction * sail * crest + 0.058 * trunk * ramp(0.47, 0.19, y),
      1 - 0.145 * trunk,
    ];
  };
}
const profiles: Record<Species, Section> = {
  黑鳶: fledgling(raptors.黑鳶.span, 0.043, 0.115),
  白腹海鵰: fledgling(raptors.白腹海鵰.span, 0.051, 0.13),
  哈斯特鷹: fledgling(raptors.哈斯特鷹.span, 0.061, 0.145),
  ...juvenileFish,
  ...talonMap<Section>((_,n)=>(x,y)=>{
    const L=dromaeosaurModels[n].length;
    const chest=ramp(-.16,.02,x/L)*ramp(.235,.18,x/L)*ramp(.17,.245,y/L);
    return [y+.011*L*chest,1+.135*chest];
  }),
  ...scrubMap<Section>((_,n)=>(x,y)=>{
    const L=grazerModels[n].length;
    if(isHadrosaur(n)){
      const neck=ramp(.17,.28,x/L)*ramp(.31,.235,y/L);
      const trunk=ramp(-.238,-.076,x/L)*ramp(.17,.084,x/L)*ramp(.123,.194,y/L);
      return [y+.018*L*trunk,1-.179*trunk-.082*neck];
    }
    if(isAnkylosaur(n)){
      const shield=ramp(.229,.327,y/L)*ramp(.352,.274,x/L);
      const knob=ramp(-.403,-.465,x/L);
      return [y-.039*L*shield,1-.124*shield-.51*knob];
    }
    if(isStegosaur(n)){
      const plates=ramp(.298,.476,y/L)*ramp(.34,.14,x/L);
      const spines=ramp(-.24,-.414,x/L);
      return [y-.071*L*plates,1-.158*plates-.27*spines];
    }
    const crest=ramp(.09,.24,x/L)*ramp(.308,.413,y/L);
    return [y-.065*L*crest,1-.194*crest];
  }),
  ...shoalsMap<Section>((_,n)=>(x,y)=>{
    const L=terrapinModels[n].length;
    const shell=ramp(.34,.23,Math.abs(x)/L)*ramp(.1,.18,y/L);
    return [y-.039*L*shell,1+.117*shell];
  }),
  ...cliffMap((_,n)=>fledgling(pterosaurModels[n].span,.031,.092)),
  ...pelagicMap((p, n) => fry(marineModels[n].length / 0.789, ...p.body)),
  ...reefMap((p, n) => fry(reefModels[n].length / 0.789, ...p.body)),
  ...percidMap((p, name) => fry(percidModels[name].length / 0.789, ...p.body)),
  歐鯽: fry(carps.歐鯽.length / .789, .34, .264, .13),
  草魚: fry(carps.草魚.length / .789, .21, .175, .084),
  錦鯉: fry(1, 0.32, 0.255, 0.119),
  ...herd(() => foal),
  ...primateMap<Section>(() => (x,y) => {
    const belly=ramp(-.198,-.12,x)*ramp(.155,.079,x)*ramp(.117,.197,y)*ramp(.323,.242,y);
    return [y+.013*belly,1-.144*belly];
  }),
  ...sauropodMap<Section>((n) => (x,y) => {
    const belly=ramp(-1.72,-.87,x)*ramp(1.29,.787,x)*ramp(.791,1.123,y)*ramp(2.581,1.808,y);
    const crest=n==="阿馬加龍"?ramp(1.45,2.1,x)*ramp(3.94,3.54,x)*ramp(2.27+.41*(x-1.28),3.317+.41*(x-1.28),y):0;
    return [y+.141*belly-.247*crest,1-.144*belly-.111*crest];
  }),
  ...elephantMap<Section>((n) => (x,y) => {
    const u=x/elephantModels[n].length, h=y/elephantModels[n].length;
    const belly=ramp(-.32,-.17,u)*ramp(.25,.115,u)*ramp(.087,.18,h)*ramp(.39,.27,h);
    return [y+.026*belly*elephantModels[n].length,1-.11*belly];
  }),
  ...antelopes<Section>(() => (x,y) => {
    const trunk = ramp(-.81,-.48,x)*ramp(.77,.51,x)*ramp(.46,.72,y)*ramp(1.52,1.11,y);
    return [y+.108*trunk,1-.227*trunk];
  }),
  ...stags<Section>(() => (x, y) => {
    const trunk =
      ramp(-0.79, -0.48, x) *
      ramp(0.81, 0.49, x) *
      ramp(0.44, 0.73, y) *
      ramp(1.4, 1.07, y);
    const waist = ramp(-0.55, -0.3, x) * ramp(0.56, 0.27, x) * trunk;
    return [y + 0.077 * waist + 0.029 * trunk, 1 - 0.193 * trunk];
  }),
  ...den<Section>(() => (x, y) => {
    const belly =
      ramp(-0.77, -0.33, x) *
      ramp(0.71, 0.33, x) *
      ramp(0.4, 0.67, y) *
      ramp(1.28, 0.98, y);
    const brush = ramp(-0.98, -1.74, x);
    return [
      y - 0.084 * belly - 0.27 * brush * (y - 1.08),
      1 + 0.08 * belly - 0.27 * brush,
    ];
  }),
  密西西比短吻鱷(x,y) {
    const trunk=ramp(-1.5,-.5,x)*ramp(.76,.34,x)*ramp(.085,.25,y);
    return [y+.046*trunk*ramp(.46,.17,y),1-.24*trunk-.21*ramp(1.04,1.37,x)];
  },
  古巴鱷(x,y) {
    const chest=ramp(-1.42,-.36,x)*ramp(.8,.42,x)*ramp(.085,.26,y);
    return [y+.048*chest*ramp(.44,.19,y),1-.215*chest-.16*ramp(1.08,1.39,x)];
  },
  馬來長吻鱷(x,y) {
    const chest=ramp(-1.72,-.6,x)*ramp(.72,.33,x)*ramp(.085,.23,y);
    return [y+.034*chest*ramp(.4,.18,y),1-.175*chest-.072*ramp(1.01,1.36,x)];
  },
  澳洲淡水鱷(x,y) {
    const trunk=ramp(-1.65,-.56,x)*ramp(.76,.34,x)*ramp(.085,.25,y);
    return [y+.037*trunk*ramp(.46,.17,y),1-.19*trunk-.09*ramp(1.04,1.37,x)];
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
  異齒龍: lowSynapsid(0.43),
  ...fossils((n) => lowSynapsid(fern[n].crest)),
};
type Surface = { positions: Float32Array; normals: Float32Array };
const cache = new WeakMap<Geometry, Surface>();
function surface(base: Geometry, section: Section, fold?: ArrayLike<number>) {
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
    // Mantle vertices belong to the articulated wing. Adding torso
    // displacement to those vertices would deform the folded remiges twice.
    if (fold && (fold[i] !== x || fold[i + 1] !== y || fold[i + 2] !== z)) {
      for (let j = i; j < i + 3; j++) {
        positions[j] = p[j];
        normals[j] = n[j];
      }
      continue;
    }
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
  const base = mesh.geometry!;
  const mantle = mesh.morphTargetManager;
  if (species in raptors) {
    if (mantle?.numTargets !== 1 || mantle.getTarget(0).name !== "Mantle")
      throw Error("缺少收翼形變 " + species);
    // ownMorphs owns the instance manager. Keep the animated first
    // target and remove only our additional target at maturity.
    let juvenile: MorphTarget | undefined;
    return (weight: number) => {
      if (!weight) {
        if (juvenile) mantle.removeTarget(juvenile);
        juvenile = undefined;
      } else if (juvenile) juvenile.influence = weight;
      else {
        const data = surface(
          base,
          section,
          mantle.getTarget(0).getPositions()!,
        );
        juvenile = new MorphTarget("Juvenile", weight, mesh.getScene());
        juvenile.setPositions(data.positions);
        juvenile.setNormals(data.normals);
        mantle.addTarget(juvenile);
      }
    };
  }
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
