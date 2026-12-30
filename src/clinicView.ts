import type { Mesh } from "@babylonjs/core";
import type { World } from "./world.ts";
type Box = (
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => Mesh;
export function clinicDisplay(
  p: number,
  box: Box,
  dynamic: boolean,
  bench = false,
  hatch = false,
) {
  const pine = "225651",
    cream = "efe1bd",
    wood = "694630",
    teal = "398673",
    copper = "c18350",
    steel = "789697",
    indigo = "30485b";
  box("9a8f76", 0, 0.085, 0, 2.92, 0.17, 2.83);
  for (let i = -5; i <= 5; i++)
    box(
      i % 2 ? "bdad8e" : "d2c6a5",
      i * 0.254,
      0.183,
      -0.05,
      0.248,
      0.046,
      2.59,
    );
  for (const x of [-1.31, 1.31])
    for (const z of [-1.18, 1.2]) {
      box(wood, x, 1.5, z, 0.136, 2.78, 0.143);
      box(pine, x, 0.383, z, 0.23, 0.37, 0.228);
      box(copper, x, 0.598, z, 0.174, 0.067, 0.18);
    }
  for (const s of [-1, 1]) {
    const r = box(pine, s * 0.755, 3.04, 0, 1.62, 0.11, 2.98);
    r.rotation.z = -s * 0.266;
    for (let i = 0; i < 7; i++)
      box(
        teal,
        s * (0.094 + 0.216 * i),
        3.3 - 0.059 * i,
        0,
        0.053,
        0.051,
        2.98,
      );
    box(copper, s * 0.752, 3.02, -1.496, 1.62, 0.135, 0.068).rotation.z =
      -s * 0.266;
  }
  box(copper, 0, 3.352, 0, 0.159, 0.109, 3.02);
  box(wood, 0, 2.55, -1.214, 2.57, 0.674, 0.18);
  box(cream, 0, 1.48, 1.27, 2.59, 2.59, 0.12);
  box(steel, 0, 1.23, 1.18, 2.34, 1.9, 0.2);
  for (let i = -2; i <= 2; i++) {
    const x = 0.451 * i;
    for (let j = 0; j < 3; j++) {
      box(cream, x, 0.52 + 0.229 * j, 0.95, 0.431, 0.212, 0.291);
      box(copper, x, 0.552 + 0.229 * j, 0.79, 0.127, 0.044, 0.05);
    }
    for (let j = 0; j < 2; j++) {
      const y = 1.26 + 0.37 * j;
      box(wood, x, y, 0.95, 0.451, 0.048, 0.39);
      for (const dir of [-1, 1]) {
        box(
          i % 2 === 0 ? teal : indigo,
          x + dir * 0.097,
          y + 0.157,
          0.894,
          0.124,
          0.229,
          0.145,
        );
        box(cream, x + dir * 0.097, y + 0.14, 0.813, 0.124, 0.091, 0.023);
        box(copper, x + dir * 0.097, y + 0.289, 0.894, 0.104, 0.055, 0.11);
      }
    }
  }
  box(pine, 0.45, 0.616, -0.59, 1.58, 0.91, 0.64);
  box(cream, 0.45, 1.112, -0.59, 1.68, 0.11, 0.73);
  for (let i = 0; i < 3; i++)
    box("e6bc8a", 0.821, 1.2 + i * 0.084, -0.45, 0.395, 0.076, 0.352);
  box(indigo, 0.085, 1.33, -0.56, 0.49, 0.32, 0.078);
  box("99d5d1", 0.085, 1.33, -0.606, 0.429, 0.269, 0.02);
  box(cream, -0.812, 1.108, -0.426, 0.66, 1.826, 0.64);
  box(pine, -0.812, 1.108, -0.768, 0.593, 1.704, 0.071);
  box(cream, -0.812, 1.48, -0.823, 0.373, 0.131, 0.044);
  box(cream, -0.812, 1.48, -0.823, 0.131, 0.385, 0.044);
  for (let j = 0; j < 4; j++)
    box(steel, -0.812, 0.461 + j * 0.095, -0.823, 0.391, 0.028, 0.052);
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++)
      box(wood, 1.31 * s, 0.47 + i * 0.137, 0.67, 0.078, 0.123, 1.19);
  if (bench) {
    box(indigo, 0, 2.49, -1.34, 1.67, 0.48, 0.1);
    for (let j = -2; j <= 2; j++) {
      const x = 0.28 * j;
      box(steel, x, 2.48, -1.41, 0.045, 0.27, 0.06);
      box(copper, x, 2.36, -1.42, 0.1, 0.12, 0.068);
      for (const dx of [-0.045, 0.045])
        box(cream, x + dx, 2.61, -1.42, 0.048, 0.1, 0.06).rotation.z = -dx * 6;
    }
    box(indigo, 1.19, 1.2, 0.14, 0.21, 1.85, 1.04);
    for (let i = 0; i < 4; i++) {
      box(steel, 1.06, 0.55 + i * 0.27, 0.14, 0.14, 0.23, 0.94);
      box(copper, 0.97, 0.6 + i * 0.27, 0.14, 0.06, 0.042, 0.38);
    }
    box(teal, 1.11, 1.75, 0.14, 0.35, 0.11, 1.12);
  }
  // Brass roof lantern with louvres and a separate in-use beacon.
  let beacon: Mesh|undefined;
  if(hatch){
    box(indigo,0,3.37,0,1.41,.32,1.93);
    box("86c3bd",0,3.69,0,1.32,.42,1.82);
    for(const x of [-.67,.67]) for(let j=-3;j<=3;j++)
      box(copper,x,3.69,j*.3,.055,.47,.056);
    for(const z of [-.93,.93]) for(let j=-2;j<=2;j++)
      box(copper,j*.31,3.69,z,.043,.47,.051);
    for(const s of [-1,1])box(indigo,s*.367,4.02,0,.8,.11,2.16).rotation.z=-s*.29;
    box(copper,0,4.15,0,.105,.1,2.2);
    beacon=box("ffb54c",0,3.69,-.977,1.19,.23,.04);
    beacon.name="nursery-light";
    if(dynamic)beacon.renderingGroupId=1;
  }
  const light = box("8ef8ac", 0.45, 0.802, -0.945, 1.33, 0.105, 0.063);
  light.name = "dispensary";
  if (dynamic) light.renderingGroupId = 1;
  return (w: World, visible: boolean) => {
    if(beacon)beacon.isVisible=visible&&!!w.vet?.clinic?.hatch?.staff?.work;
    light.isVisible =
      visible && w.vet?.clinic?.site === p && !!w.vet.clinic.trip?.work;
  };
}
