import { TransformNode, type Mesh } from "@babylonjs/core";
import type { visitors } from "./visitor.ts";
import type { World } from "./world.ts";
import { onShift } from "./shifts.ts";
import { residents } from "./inn.ts";
type Box = (
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => Mesh;

// Twin sleeping alcoves above a recessed stone and timber reception desk.
// Fixed geometry is merged with the parent building. Only staff animate.
export function innDisplay(
  unit: TransformNode,
  p: number,
  box: Box,
  visitor: ReturnType<typeof visitors>,
) {
  const fir = "204e47",
    slate = "395d56",
    wood = "805332",
    cedar = "b77c4d",
    ivory = "f4dfb1",
    brass = "dfa556",
    stone = "766b5e";
  box(stone, 0, 0.06, 0, 2.98, 0.12, 2.98);
  box(wood, 0, 1.32, 1.26, 2.83, 2.5, 0.14);
  for (let i = -7; i <= 7; i++)
    box(i % 2 ? cedar : "97623d", i * 0.18, 1.26, 1.16, 0.165, 2.2, 0.12);
  // Cedar infill behind the two alcoves follows the gable pitch.
  for (let i = -7; i <= 7; i++) {
    const height = 2.7 - Math.abs(i) * 0.095;
    box(
      i % 2 ? wood : cedar,
      i * 0.18,
      2.54 + height / 2,
      1.17,
      0.18,
      height,
      0.14,
    );
  }
  for (const side of [-1, 1]) {
    box(wood, side * 1.31, 4.5, 0.16, 0.16, 0.19, 2.34);
    for (const z of [-0.88, 1.17]) {
      box(wood, side * 1.31, 2.33, z, 0.15, 4.52, 0.17);
      box(stone, side * 1.31, 0.41, z, 0.24, 0.62, 0.26);
      box(brass, side * 1.31, 0.76, z, 0.21, 0.1, 0.22);
    }
    for (const x of [0.27, 0.72, 1.17])
      box(ivory, side * x, 1.75, 1.06, 0.38, 0.51, 0.055);
    box(fir, side * 0.84, 2.1, 1.01, 0.89, 0.08, 0.14);
    box(cedar, side * 0.73, 3.6, 0.94, 1.23, 2.1, 0.18);
    box(fir, side * 0.73, 3.71, 0.82, 0.89, 1.29, 0.15);
    for (const x of [0.55, 0.91])
      box("f2c279", side * x, 3.85, 0.72, 0.29, 0.67, 0.08);
    box(wood, side * 0.73, 3.87, 0.65, 0.81, 0.065, 0.12);
    box(wood, side * 0.73, 2.67, 0.11, 0.86, 0.23, 1.55);
    box(ivory, side * 0.73, 2.88, 0.1, 0.83, 0.19, 1.48);
    box("dcab72", side * 0.73, 3.04, 0.53, 0.76, 0.15, 0.34);
    box(
      side > 0 ? "4a8272" : "ab563d",
      side * 0.73,
      3,
      -0.36,
      0.87,
      0.12,
      0.59,
    );
    box(slate, side * 0.735, 4.99, -0.06, 1.73, 0.17, 2.92).rotation.z =
      -side * 0.48;
    for (let i = -6; i <= 6; i++)
      box(
        "578076",
        side * 0.735,
        5.08,
        i * 0.22,
        1.73,
        0.044,
        0.044,
      ).rotation.z = -side * 0.48;
    box(wood, side * 0.735, 4.97, -1.49, 1.74, 0.18, 0.09).rotation.z =
      -side * 0.48;
    box(wood, side * 1.12, 1.88, -0.89, 0.05, 0.55, 0.05);
    box("ffcf73", side * 1.12, 1.66, -0.89, 0.21, 0.32, 0.21);
    for (const y of [1.47, 1.85])
      box(wood, side * 1.12, y, -0.89, 0.27, 0.06, 0.27);
  }
  box(wood, 0, 5.43, -0.05, 0.13, 0.14, 3);
  box(fir, 0, 2.47, 0, 2.83, 0.18, 2.56);
  box(cedar, 0, 2.58, -1.24, 2.94, 0.12, 0.14);
  for (let i = -7; i <= 7; i++)
    box(wood, i * 0.18, 2.92, -1.1, 0.055, 0.68, 0.055);
  box(wood, 0, 3.28, -1.1, 2.74, 0.095, 0.1);
  // Brass bed pictogram and counter bell
  box(fir, 0, 2.35, -1.36, 1.25, 0.55, 0.11);
  box(ivory, 0, 2.29, -1.435, 0.86, 0.11, 0.06);
  box(ivory, -0.42, 2.36, -1.435, 0.08, 0.37, 0.06);
  box(ivory, 0.41, 2.28, -1.435, 0.07, 0.23, 0.06);
  box(brass, -0.28, 2.43, -1.435, 0.14, 0.13, 0.06);
  box(ivory, 0.13, 2.41, -1.435, 0.54, 0.095, 0.06);
  box(fir, -0.21, 0.55, 0.02, 1.62, 0.79, 0.64);
  for (let i = -4; i <= 4; i++)
    box(cedar, -0.21 + i * 0.17, 0.59, -0.32, 0.117, 0.71, 0.064);
  box(wood, -0.21, 1.02, 0.02, 1.73, 0.12, 0.78);
  box(brass, -0.52, 1.15, -0.11, 0.16, 0.14, 0.15);
  box(ivory, 0.19, 1.1, -0.1, 0.37, 0.048, 0.26);
  const root = new TransformNode("inn clerk", unit.getScene());
  root.parent = unit;
  root.rotation.y = Math.PI;
  root.position.set(-0.22, 0.12, 0.71);
  const pose = visitor(root, -2, true);
  return (w: World, visible: boolean, fraction: number) => {
    const s = w.inns?.sites[p];
    const working =
      visible &&
      !!s &&
      onShift(w, "房務員") &&
      (s.open || !!residents(w, p).length);
    root.setEnabled(working);
    if (working)
      pose(
        0,
        false,
        false,
        0,
        -Math.max(0, Math.sin((w.time + fraction) * 0.11)) * 0.38,
        false,
      );
  };
}
