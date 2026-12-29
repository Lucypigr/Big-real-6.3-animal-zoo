// One public square: a cedar WC, drinking fountain and sheltered waiting bench.
import type { House } from "./workshop.ts";
type Box = (
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => { rotation: { x: number } };
export function lodge(box: Box, kit?: House) {
  const shell = box;
  if (kit)
    box = (c, x, y, z, w, h, d) =>
      shell(c, x * 0.92, y + 0.06, z * 0.93, w * 0.92, h, d * 0.93);
  const dark = "284c43",
    oak = "ac7045",
    sand = "f3deac";
  if (!kit) {
    box("a1967c", 0, 0.035, 0, 2.94, 0.07, 2.94);
    for (const x of [-1.26, 1.26])
      for (const z of [-0.36, 1.25]) {
        box("6d5341", x, 1.34, z, 0.13, 2.6, 0.13);
        box("474b45", x, 0.24, z, 0.21, 0.36, 0.21);
      }
    box("4c665d", 0, 2.7, 0.43, 2.99, 0.15, 2.11).rotation.x = 0.14;
    for (let i = -8; i <= 8; i++)
      box("708879", i * 0.174, 2.79, 0.43, 0.037, 0.033, 2.1).rotation.x = 0.14;
    box("524737", 0, 2.68, -0.58, 2.99, 0.13, 0.1);
  }
  box("9b633d", -0.65, 1.23, 0.59, 1.13, 2.37, 1.29);
  for (let i = 0; i < 9; i++)
    box(
      i % 2 ? "b67b48" : "c48b56",
      -1.16 + i * 0.125,
      1.2,
      -0.075,
      0.112,
      2.25,
      0.07,
    );
  box(dark, -0.65, 1.16, -0.129, 0.84, 2.14, 0.045);
  box(sand, -0.34, 1, -0.18, 0.067, 0.15, 0.062);
  // Door pictogram with separate body and legs, legible at observation scale.
  box(sand, -0.65, 1.87, -0.17, 0.13, 0.13, 0.04);
  box(sand, -0.65, 1.62, -0.17, 0.24, 0.26, 0.04);
  for (const x of [-0.72, -0.58]) box(sand, x, 1.38, -0.17, 0.08, 0.24, 0.04);
  for (let i = 0; i < 4; i++) {
    box(oak, 0.58, 0.51, 0.65 + i * 0.13, 1.17, 0.072, 0.112);
    if (kit?.家具 !== "無")
      box(oak, 0.58, 0.69 + i * 0.13, 1.11, 1.17, 0.109, 0.056);
  }
  for (const x of [0.12, 1.02]) box(dark, x, 0.25, 0.86, 0.072, 0.47, 0.42);
  if (kit?.家具 === "雙扶手椅")
    for (const x of [0.08, 1.08]) {
      box(dark, x, 0.64, 0.73, 0.065, 0.32, 0.08);
      box(oak, x, 0.8, 0.85, 0.084, 0.063, 0.55);
    }
  box("397066", 1.18, 0.53, -0.45, 0.42, 0.96, 0.41);
  box("d0d9cb", 1.18, 1.04, -0.45, 0.52, 0.105, 0.46);
  box("528f9a", 1.18, 1.1, -0.45, 0.36, 0.027, 0.27);
  box("79817b", 1.18, 1.2, -0.29, 0.06, 0.31, 0.055);
  box("d1d6bf", 1.18, 1.34, -0.4, 0.06, 0.06, 0.25);
}
