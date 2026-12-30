import type { Mesh } from "@babylonjs/core";
import type { World } from "./world.ts";
import type { Use } from "./amenities.ts";
type Box = (
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => Mesh;
export function amenityDisplay(
  kind: Use,
  p: number,
  box: Box,
  dynamic: boolean,
  oval: (color: string, pos: number[], size: number[]) => Mesh,
) {
  const cedar = "694630",
    slate = "294443",
    pine = "387260",
    ivory = "f8e7c0",
    tile = "ca975c",
    brass = "d9ad61",
    ocean = "358394";
  const wc = kind === "公廁",
    fruit = kind === "鮮果攤",
    tone = wc ? pine : fruit ? "c15635" : ocean;
  for (let i = -3; i <= 3; i++)
    box(i % 2 ? "aa9f87" : "c1b397", i * 0.42, 0.036, 0, 0.413, 0.07, 2.98);
  for (const x of [-1.31, 1.31])
    for (const z of [1.17, -1.18]) {
      box(cedar, x, 1.47, z, 0.137, 2.9, 0.132);
      box(slate, x, 0.23, z, 0.22, 0.34, 0.22);
      box(brass, x, 0.435, z, 0.18, 0.065, 0.18);
    }
  box(cedar, 0, 2.55, -1.235, 2.45, 0.68, 0.15);
  for (let i = -8; i <= 8; i++) {
    const x = i * 0.175;
    box(
      i % 2 ? (fruit ? ivory : slate) : tone,
      x,
      3.09 - (wc ? Math.abs(x) * 0.13 : x * x * 0.12),
      0,
      0.183,
      0.098,
      2.95,
    ).rotation.z = wc ? -Math.sign(x) * 0.13 : -x * 0.24;
    box(i % 2 ? tile : cedar, x, 1.345, 1.31, 0.163, 2.58, 0.1);
  }
  box(brass, 0, 2.91, -1.42, 2.89, 0.052, 0.075);
  if (fruit) {
    // Recess the serving counter to leave the public edge clear for the queue.
    box(pine, 0, 0.54, 0.53, 2.47, 0.94, 0.75);
    for (let i = -6; i <= 6; i++)
      box(
        i % 2 ? "387260" : "326452",
        i * 0.186,
        0.55,
        0.14,
        0.168,
        0.82,
        0.055,
      );
    box("966944", 0, 1.03, 0.46, 2.64, 0.11, 0.97);
    box(brass, 0, 0.96, -0.03, 2.56, 0.045, 0.04);
    for (const i of [-1, 0, 1]) {
      const x = i * 0.81;
      box(cedar, x, 1.14, 0.51, 0.77, 0.13, 0.66).rotation.x = -0.21;
      for (const side of [-1, 1])
        box(tile, x + side * 0.36, 1.215, 0.51, 0.054, 0.18, 0.69).rotation.x =
          -0.21;
      box("b7804c", x, 1.167, 0.187, 0.76, 0.15, 0.045);
      const rind = ["c83229", "e69928", "a3b951"][i + 1];
      for (let j = 0; j < 3; j++)
        for (let k = -1; k <= 1; k++) {
          oval(
            rind,
            [x + k * 0.206, 1.266 + j * 0.05, 0.32 + 0.194 * j],
            [0.2, 0.184, 0.19],
          );
        }
      oval("568042", [x + 0.055, 1.49, 0.7], [0.165, 0.045, 0.074]).rotation.z =
        0.52;
    }
    for (const x of [-0.91, 0.91]) {
      box(cedar, x, 2.05, 0.52, 0.034, 0.61, 0.034);
      oval("f6bf60", [x, 1.83, 0.52], [0.25, 0.28, 0.25]);
    }
    const lamp = box("fff1a2", 0, 2.19, -1.31, 0.52, 0.079, 0.09);
    lamp.name = "service signal";
    if (dynamic) lamp.renderingGroupId = 1;
    return (w: World, visible: boolean) => {
      lamp.isVisible = visible && w.land[p].service > 0;
    };
  }
  if (wc) {
    box(cedar, -0.48, 1.285, 0.722, 1.49, 2.46, 1.13);
    box(pine, -0.48, 1.164, 0.14, 1.09, 2.16, 0.05);
    box(brass, -0.098, 1.04, 0.087, 0.165, 0.075, 0.065);
    box(ivory, -0.48, 1.84, 0.072, 0.18, 0.18, 0.04);
    box(ivory, -0.48, 1.551, 0.072, 0.285, 0.297, 0.04);
    for (const s of [-1, 1])
      box(ivory, -0.48 + s * 0.081, 1.244, 0.072, 0.096, 0.286, 0.04);
    box("95acaf", 0.81, 1.69, 0.978, 0.68, 0.85, 0.07);
    for (const y of [1.26, 2.11]) box(brass, 0.81, y, 0.96, 0.69, 0.045, 0.094);
  } else {
    for (let i = -4; i <= 4; i++)
      for (let j = 0; j < 3; j++)
        box(
          (i + j) % 2 ? ocean : "56b2b3",
          i * 0.27,
          0.45 + 0.54 * j,
          1.18,
          0.26,
          0.53,
          0.05,
        );
    for (const x of [-0.94, 0.94]) {
      box(slate, x, 0.724, 0.65, 0.41, 1.31, 0.58);
      for (let i = 0; i < 6; i++)
        box(ivory, x, 1.45 + i * 0.105, 0.645, 0.233, 0.097, 0.264);
      box(brass, x, 1.019, 0.34, 0.237, 0.062, 0.039);
    }
  }
  const x = wc ? 0.83 : 0;
  box(tone, x, 0.53, 0.585, 0.63, 0.95, 0.602);
  box(ivory, x, 1.02, 0.58, 0.77, 0.116, 0.701);
  box(ocean, x, 1.087, 0.542, 0.578, 0.034, 0.425);
  box(brass, x, 1.26, 0.84, 0.075, 0.43, 0.078);
  box(ivory, x, 1.471, 0.714, 0.078, 0.063, 0.316);
  // Running water during refills, and an illuminated occupancy marker for the WC.
  const active = wc
    ? box("f15c32", -0.48, 2.31, 0.074, 0.48, 0.073, 0.062)
    : box("93e8ff", 0, 1.281, 0.57, 0.035, 0.355, 0.035);
  active.name = "service signal";
  if (dynamic) active.renderingGroupId = 1;
  return (w: World, visible: boolean) => {
    active.isVisible = visible && w.land[p].service > 0;
  };
}
