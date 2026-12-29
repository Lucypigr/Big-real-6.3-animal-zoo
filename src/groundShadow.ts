import {
  Matrix,
  Vector3 as V,
  VertexData,
  type Mesh,
  type Skeleton,
} from "@babylonjs/core";

// Each lobe spans two projected joint centres. Ratios outside 0..1 extend
// past a terminal bone pivot to cover the beak, muzzle or tail tip.
type Lobe = [string, string, number, number, number, number];
const land: Lobe[] = [
  ["body", "head", -0.38, 1.33, 0.58, 0.83],
  ["body", "head", 0.58, 1.93, 0.34, 0.67],
  ["tail1", "tail2", -0.52, 1.68, 0.41, 0.71],
  ["tail2", "tail3", -0.33, 2.35, 0.26, 0.68],
  ...["fore-1", "fore1", "hind-1", "hind1"].flatMap((leg): Lobe[] => [
    [leg, leg + "Foot", -0.2, 1.43, 0.23, 0.55],
    [leg + "Foot", leg + "Foot", 0, 1, 0.22, 0.89],
  ]),
];
const duckbills: Lobe[] = [
  ["body", "nape", -.72, 1.73, .424, .82],
  ["nape", "head", -.33, 1.69, .215, .64],
  ["tail1", "tail4", -.67, 1.36, .228, .67],
  ["tail4", "tail7", -.37, 1.16, .139, .58],
  ["tail7", "tail9", -.25, 1.57, .072, .51],
  ...land.slice(4),
];
const armored: Lobe[] = [
  ["body", "nape", -.53, 1.65, .78, .86],
  ["nape", "head", -.38, 1.73, .38, .7],
  ["tail1", "handle", -.62, 1.31, .27, .68],
  ["handle", "club", -.26, 1.28, .105, .61],
  ["handle", "club", .88, 1.84, .26, .77],
  ...land.slice(4),
];
const runners: Lobe[] = [
  ["body","thorax",-.74,1.99,.51,.67],
  ["thorax","head",.5,1.64,.32,.57],
  ["tail1","tail3",-.29,1.16,.24,.56],
  ["tail3","tail5",-.12,1.39,.14,.49],
  ...["hind1","hind-1"].flatMap((leg):Lobe[]=>[
    [leg+"L",leg+"Foot",.07,1.21,.17,.55],
    [leg+"Foot",leg+"Digits",-.22,1.37,.135,.93],
  ]),
];
const horses: Lobe[] = [
  ["hips", "spine_3", -0.88, 1.83, 0.49, 0.75],
  ["spine_3", "head", -0.35, 1.43, 0.3, 0.68],
  ["head", "nose", -0.45, 1.9, 0.22, 0.51],
  ["tail_1", "tail_4", -0.31, 1.52, 0.17, 0.59],
  ...["front", "back"].flatMap((end) =>
    ["l", "r"]
      .map((s): Lobe[] => {
        const h = end + "_leg_leaf_" + s;
        return [[h, h, 0, 1, 0.16, 0.93]];
      })
      .flat(),
  ),
];
const birds: Lobe[] = [
  ["tail_3", "hips", -0.61, 1.61, 0.24, 0.64],
  ["hips", "head", -0.67, 1.58, 0.32, 0.75],
  ...["L", "R"].flatMap((s): Lobe[] => [
    ["Foot_" + s, "Toes_" + s, -1, 2, 0.12, 0.95],
    ["wing_1_" + s, "wing_3_" + s, -0.42, 1.6, 0.21, 0.46],
    ["wing_3_" + s, "wing_tip_" + s, -0.35, 1.36, 0.18, 0.41],
  ]),
];
const flippers: Lobe[] = [
  ["cervical5", "head", -.22, 1.28, .059, .71],
  ["cervical5", "peduncle", -.58, 1.56, .191, .81],
  ["peduncle", "fan", -.15, 1.74, .062, .63],
  ...["pectoral1","pectoral-1","pelvic1","pelvic-1"].map((name): Lobe =>
    [name, name+"_tip", -.2, 1.63, .068, .57]),
];
const dolphins: Lobe[] = [
  ["thorax", "head", -.99, 2.92, .145, .77],
  ["thorax", "caudalRoot", -.66, 1.65, .166, .77],
  ["caudalRoot", "fan", -.28, 1.26, .081, .68],
  ["fluke1_tip", "fluke-1_tip", -.46, 1.46, .1, .63],
  ...["pectoral1","pectoral-1"].map((name): Lobe =>
    [name, name+"_tip", -.32, 1.66, .059, .52]),
];
const scullers: Lobe[] = [
  ["neckBase", "head", -.79, 3, .079, .78],
  ["neckBase", "caudalRoot", -.39, 1.39, .132, .76],
  ["caudalRoot", "caudal", -.24, 1.33, .086, .73],
  ["caudal", "flukeTip", -.31, 1.94, .062, .68],
  ...["pectoral1","pectoral-1","pelvic1","pelvic-1"].map((name): Lobe =>
    [name, name+"_tip", -.32, 1.66, .057, .52]),
];
const primate: Lobe[] = [
  ["hips","spine_3",-.58,1.68,.115,.819],
  ["head","nose",-.33,1.552,.104,.63],
  ["tail_1","tail_8",-.036,1.14,.029,.445],
  ...["fore1","fore-1","hind1","hind-1"].map((l):Lobe=>[l+"Foot",l+"Digit2",-.6,2,.044,.924]),
];
const sauropod: Lobe[] = [
  ["hips","spine_3",-.68,1.65,1.29,.84],
  ["neck_0","neck_6",-.38,1.58,.494,.62],
  ["neck_6","head",-.33,1.68,.328,.58],
  ["tail_1","tail_9",-.27,1.4,.434,.72],["tail_9","tail_16",-.19,1.36,.185,.52],
  ...["fore1","fore-1","hind1","hind-1"].map((l):Lobe=>[l+"Foot",l+"Foot",0,1,.363,.92]),
];
const elephant: Lobe[] = [
  ["hips","spine_3",-.68,1.63,1.29,.84],
  ["spine_6","nose",-.46,1.59,.79,.69],
  ["trunk0","trunk6",-.28,1.23,.349,.73],["trunk6","trunk11",-.19,1.46,.17,.71],
  ...["fore1","fore-1","hind1","hind-1"].map((l):Lobe=>[l+"Foot",l+"Foot",0,1,.418,.92]),
];
const ursid: Lobe[] = [
  ["hips","spine_3",-.81,1.73,.629,.82],
  ["spine_5","nose",-.34,1.18,.366,.73],
  ...["fore1","fore-1","hind1","hind-1"].map((l): Lobe =>
    [l+"Foot",l+"Digit2",-1.49,2.16,.187,.86]),
];
const fish: Lobe[] = [
  ["thorax", "head", -1.35, 2.56, 0.195, 0.82],
  ["thorax", "caudal", -0.66, 1.54, 0.169, 0.77],
  ["peduncle", "fan", -0.08, 2.42, 0.116, 0.7],
];
export function groundShadow(
  mesh: Mesh,
  rig: Skeleton,
  length: number,
  domain: string,
) {
  const aquatic = domain === "水生",
    bird = domain === "飛行";
  const horse = rig.bones.some((b) => b.name === "front_leg_leaf_l");
  const fox = rig.bones.some((b) => b.name === "front_leg_tip_l");
  const bear=rig.bones.some(b=>b.name==="hind1Digit4");
  const proboscis=rig.bones.some(b=>b.name==="trunk11");
  const unit = proboscis || horse || fox || bear ? 1 : length / (aquatic ? 0.79 : bird ? 1.176 : 4);
  const layout = bear && rig.bones.some(b=>b.name==="tail_8") ? primate : rig.bones.some(b=>b.name==="neck_11") ? sauropod : proboscis ? elephant : bear ? ursid : rig.bones.some(b=>b.name==="fore1Fifth") ? duckbills : rig.bones.some(b=>b.name==="club") ? armored : rig.bones.some(b=>b.name==="hind1Metatarsus") ? runners : fox
    ? horses.map(([a, b, ...rest]): Lobe => [
        a.replace("_leaf_", "_tip_"),
        b.replace("_leaf_", "_tip_"),
        ...rest,
      ])
    : horse
      ? horses
      : aquatic
        ? rig.bones.some(b=>b.name==="cervical5") ? flippers : rig.bones.some(b=>b.name==="flukeTip") ? scullers : rig.bones.some(b=>b.name==="spiracle") ? dolphins : fish
        : bird
          ? birds
          : land;
  const joints = [...new Set(layout.flatMap(([a, b]) => [a, b]))].map(
    (name) => {
      const node = rig.bones.find((b) => b.name === name)?.getTransformNode();
      if (!node) throw Error("Missing shadow joint " + name);
      return { name, node, point: new V() };
    },
  );
  const n = layout.length,
    positions = new Float32Array(n * 12),
    colors = new Float32Array(n * 16).fill(1);
  const data = new VertexData();
  data.positions = positions;
  data.colors = colors;
  data.normals = new Float32Array(n * 12);
  const indices: number[] = [],
    uvs: number[] = [];
  data.indices = indices;
  data.uvs = uvs;
  const patches = layout.map(([a, b, start, end, width, alpha], i) => {
    const v = i * 4;
    indices.push(v + 3, v + 1, v, v + 2, v + 3, v);
    uvs.push(0, 0, 1, 0, 0, 1, 1, 1);
    for (let j = 0; j < 4; j++) data.normals![(v + j) * 3 + 1] = 1;
    return {
      a: joints.find((j) => j.name === a)!.point,
      b: joints.find((j) => j.name === b)!.point,
      start,
      end,
      width,
      alpha,
    };
  });
  data.applyToMesh(mesh, true);
  mesh.hasVertexAlpha = true;
  const inv = Matrix.Identity(),
    local = new V();
  return (
    floor: number,
    size: number,
    sun: V,
    cast: boolean,
    ground?: (x: number, z: number) => number,
  ) => {
    // Retain the existing contact mesh, material and parent disposal. Invert
    // the final world transform so even a pitching fish casts onto a flat bed.
    mesh.computeWorldMatrix(true).invertToRef(inv);
    const scale = unit * size;
    const drift = cast ? Math.min(1.6, -0.72 / sun.y) : 0;
    for (const j of joints) {
      j.node.computeWorldMatrix(true).getTranslationToRef(j.point);
      const h = Math.max(
        0,
        j.point.y - (ground?.(j.point.x, j.point.z) ?? floor),
      );
      const offset = h * drift * (aquatic ? 0.54 : 1);
      j.point.x += offset * sun.x;
      j.point.z += offset * sun.z;
      j.point.y = h;
    }
    let k = 0;
    for (const { a, b, start, end, width, alpha } of patches) {
      const dx = b.x - a.x,
        dz = b.z - a.z,
        d = Math.hypot(dx, dz);
      const ux = d < 1e-5 ? 1 : dx / d,
        uz = d < 1e-5 ? 0 : dz / d;
      const h = (a.y + b.y) * 0.5;
      const radius =
        width * scale + Math.min(0.18 * scale, h * (aquatic ? 0.04 : 0.14));
      const fade = alpha / (1 + (h * (aquatic ? 0.48 : 0.54)) / scale);
      const pad = Math.max(0, radius - d * (end - start) * 0.5);
      for (let i = 0; i < 4; i++) {
        const along = i % 2 ? end * d + pad : start * d - pad;
        const cross = i < 2 ? radius : -radius;
        const x = a.x + along * ux - cross * uz,
          z = a.z + along * uz + cross * ux;
        V.TransformCoordinatesFromFloatsToRef(
          x,
          ground ? ground(x, z) + 0.018 : floor,
          z,
          inv,
          local,
        );
        local.toArray(positions, 3 * k);
        colors[4 * k + 3] = fade;
        k++;
      }
    }
    mesh.updateVerticesData("position", positions, true);
    mesh.updateVerticesData("color", colors);
  };
}
