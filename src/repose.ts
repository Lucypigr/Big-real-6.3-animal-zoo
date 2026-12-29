import { isDromaeosaur, dromaeosaurModels } from "./dromaeosaurs.ts";
import { isHadrosaur, hadrosaurModels } from "./hadrosaurs.ts";
import { isAnkylosaur, ankylosaurModels } from "./ankylosaurs.ts";
import { isStegosaur,stegosaurModels } from "./stegosaurs.ts";
import { isCeratopsian, ceratopsianModels } from "./ceratopsians.ts";
import { isTerrapin } from "./terrapins.ts";
import { isPrimate } from "./primates.ts";
import { isSauropod, sauropodModels } from "./sauropods.ts";
import { isElephant } from "./elephants.ts";
import { isBear } from "./bears.ts";
import { isDenMammal, burrows } from "./foxes.ts";
import { synapsid, cranial, isPermian } from "./permian.ts";
import { isGrazer } from "./equids.ts";
import {
  Mesh,
  Vector3 as V,
  VertexData,
  type Skeleton,
  type Material,
} from "@babylonjs/core";
import { catalog, type Species } from "./world.ts";
import { ease } from "./motion.ts";
import { aimHead } from "./feeding.ts";

// A deterministic phase per individual. No mutation of simulation RNG or clock.
export function closure(
  species: Species,
  id: number,
  now: number,
  rest: number,
) {
  if (catalog[species].domain === "水生") return 0;
  const bird = catalog[species].domain === "飛行";
  const interval = (bird ? 46 : 86) + ((id * 17) % 27);
  const phase = (now + id * 31) % interval;
  const duration = bird ? 2.4 : 4.1;
  const blink =
    ease(phase / (duration * 0.4)) *
    ease((duration - phase) / (duration * 0.6));
  return Math.max(blink, ease((rest - 0.14) / 0.7));
}

// Rotate in the actor's anatomical axes after sampling the idle clip.
// Spread the turn over the cervical chain, leaving the folded wings and feet alone.
export function settleBird(
  rig: Skeleton,
  yaw: number,
  id: number,
  rest: number,
  breath: number,
) {
  if (!rest) return;
  const turn = (id % 2 ? 1 : -1) * rest;
  aimHead(rig, yaw, rest * (0.28 + 0.023 * breath), 0.22 * turn, "spine_2");
  aimHead(rig, yaw, 0.11 * rest, 0.46 * turn, "spine_3");
  aimHead(rig, yaw, -0.86 * rest, 0.87 * turn);
}

// The bind-space orbital profiles match tools/raptor.py and tools/river.py.
// Both lids and both eyes share one mesh, attached directly to the animated head.
export function eyelids(
  rig: Skeleton,
  species: Species,
  material: Material,
  group: number,
) {
  const model = catalog[species];
  const bird = "span" in model;
  if (model.domain === "水生") throw Error("魚類不使用眼瞼");
  const head = rig.bones.find((b) => b.name === "head")!;
  const inverse = head.getAbsoluteInverseBindMatrix();
  const joint = head.getTransformNode()!;
  const mesh = new Mesh("eyelids", joint.getScene());
  mesh.parent = joint;
  mesh.material = material;
  mesh.renderingGroupId = group;
  mesh.isPickable = false;
  const sail = synapsid(species);
  const horse = isGrazer(species);
  const tint = isBear(species) ? [0.108,0.06,0.032] : isDenMammal(species)
    ? species === "赤狐"
      ? [0.46, 0.105, 0.025]
      : [0.68, 0.69, 0.72]
    : horse
      ? [0.22, 0.101, 0.047]
      : bird
        ? model.head
        : sail
          ? [0.222, 0.12, 0.051]
          : [0.118, 0.121, 0.051];
  const width = bird ? 0.028 : 0.038,
    height = bird ? 0.027 : 0.021;
  const unit = bird ? model.span / 3.5 : 1;
  const skull = "skull" in model ? model.skull : 1;
  const pos: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const columns = 16,
    rows = 4;
  let last = -1;
  const point = new V();
  function pose(amount: number) {
    let k = 0;
    for (const side of [-1, 1])
      for (const lid of [-1, 1]) {
        for (let j = 0; j <= rows; j++)
          for (let i = 0; i <= columns; i++) {
            const x = Math.sin(Math.PI * (i / columns - 0.5)),
              f = j / rows;
            const rim =
              Math.sqrt(Math.max(0, 1 - x * x)) *
              (bird ? 1 : 1 - 0.36 * Math.abs(x));
            const y =
              rim *
              (lid * (1 - amount * f) - (bird ? 0.19 : 0.09) * amount * f);
            const bulge = Math.max(0, 1 - x * x - y * y);
            if(isDromaeosaur(species)){
              point.set(.335+.01*x,.367+.009*y,side*(.893*dromaeosaurModels[species].orbit+.004+.006*bulge)).scaleInPlace(model.length);
            } else if(isHadrosaur(species)){
              point.set(.386+.0057*x,.225+.0047*y,side*(.917*hadrosaurModels[species].orbit+.003+.003*bulge)).scaleInPlace(model.length);
            } else if(isAnkylosaur(species)){
              point.set(.397+.006*x,.226+.005*y,side*(.893*ankylosaurModels[species].orbit+.003+.004*bulge)).scaleInPlace(model.length);
            } else if(isStegosaur(species)){
              point.set(.397+.008*x,.227+.007*y,side*(.894*stegosaurModels[species].orbit+.004+.005*bulge)).scaleInPlace(model.length);
            } else if(isCeratopsian(species)){
              point.set(.345+.015*x,.276+.013*y,side*(.888*ceratopsianModels[species].orbit+.008+.008*bulge)).scaleInPlace(model.length);
            } else if(isTerrapin(species)){
              const radius=species==="巴西龜"?.066:species==="鑽紋龜"?.076:.056;
              point.set(.474+.018*x,.224+.017*y,side*(.764*radius+.008+.013*bulge)).scaleInPlace(model.length);
            } else if (isDenMammal(species)) {
              point.set(
                (species === "赤狐" ? 1.225 : 1.234) +
                  0.02 * bulge -
                  0.033 * x +
                  0.003 * y,
                1.351 + 0.022 * y + 0.008 * x,
                side * (burrows[species].eye + 0.039 * x),
              );
            } else if (isPrimate(species)) {
              point.set(.318-.005*x+.004*bulge,.3285+.0083*y,side*(.0235+.0115*x));
            } else if (isSauropod(species)) {
              point.set(4.266+.049*x,2.404+sauropodModels[species].neck+.041*y,side*(.276-.012*x+.018*bulge));
            } else if (isElephant(species)) {
              point.set(2.422+.084*x,2.517+.048*y,side*(.553-.039*x+.021*bulge));
            } else if (horse) {
              point.set(
                1.151 + 0.032 * x,
                1.578 + 0.018 * y - 0.0068 * x,
                side * (0.136 - 0.014 * x - 0.007 * y + 0.016 * bulge),
              );
            } else if (bird) {
              point
                .set(
                  0.818 + width * x,
                  0.56 + (0.026 + height * y) * skull,
                  side * skull * (0.114 - 0.48 * width * x + 0.016 * bulge),
                )
                .scaleInPlace(unit);
            } else {
              point.set(
                (sail ? 1.069 : 1.003) + width * x,
                (sail ? 0.602 : 0.469) + height * y + 0.003 * x,
                side * ((sail ? 0.211 : 0.208) + 0.005 + 0.008 * bulge),
              );
            }
            if (isPermian(species))
              point.set(...cranial(species, point.x, point.y, point.z));
            V.TransformCoordinatesToRef(point, inverse, point);
            point.toArray(pos, k * 3);
            if (last < 0) {
              const shade =
                j === rows
                  ? 0.25
                  : 0.72 + 0.23 * bulge + 0.08 * Math.sin(i * 13 + j * 5);
              colors.push(...tint.map((v) => Math.pow(v, 0.5) * shade), 1);
              if (i && j)
                indices.push(
                  k - columns - 2,
                  k - 1,
                  k,
                  k - columns - 2,
                  k,
                  k - columns - 1,
                );
            }
            k++;
          }
      }
  }
  pose(1);
  const normals: number[] = [];
  VertexData.ComputeNormals(pos, indices, normals);
  Object.assign(new VertexData(), {
    positions: pos,
    indices,
    colors,
    normals,
  }).applyToMesh(mesh, true);
  // Unlit vertex tints keep the lid edge visible from either side of the face.
  last = 1;
  return (amount: number) => {
    mesh.setEnabled(amount > 0.001);
    if (amount <= 0.001 || last === amount) return;
    pose(amount);
    mesh.updateVerticesData("position", pos);
    last = amount;
  };
}
