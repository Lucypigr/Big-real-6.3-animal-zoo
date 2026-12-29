import type { Mesh } from "@babylonjs/core";
import { platformHeight, postOffset, remaining } from "./climbingFrame.ts";
import type { World } from "./world.ts";

type Piece = (
  color: string,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  cylinder?: boolean,
) => Mesh;
// Split the platform into four boards around a clear hatch. Keep the climb
// axis unobstructed from ground level to the animal's landing area.
export function canopyDisplay(
  tile: number,
  make: Piece,
  dynamic: boolean,
  south = false,
) {
  const top = platformHeight,
    post = postOffset,
    dark = "694630",
    oak = "875b3d",
    teak = "966944",
    hemp = "e2b775",
    teal = "315654";
  const pole = (
    c: string,
    x: number,
    y: number,
    z: number,
    d: number,
    h: number,
  ) => make(c, x, y, z, d, h, d, true);
  const log = (
    c: string,
    x: number,
    y: number,
    z: number,
    d: number,
    len: number,
    axis: "x" | "z",
    angle = 0,
  ) => {
    const m = pole(c, x, y, z, d, len);
    if (axis === "x") m.rotation.z = angle - Math.PI / 2;
    else m.rotation.x = Math.PI / 2 - angle;
    return m;
  };
  for (const x of [-1.11, 1.11])
    for (const z of [-1.11, 1.11]) {
      const h = z > 0 ? top + 0.67 : top + 0.14;
      pole(dark, x, h / 2 - 0.21, z, 0.191, h + 0.42);
      pole(teal, x, 0.17, z, 0.211, 0.4);
      for (const y of [0.375, top - 0.235, top - 0.185, h - 0.073])
        pole(hemp, x, y, z, y < 1 ? 0.221 : 0.176, 0.043);
      pole(hemp, x, h + 0.01, z, 0.128, 0.026);
    }
  // Bark-wrapped centre upright with contrasting rope lashings.
  pole(dark, post, 1.25, 0, 0.315, 3.12);
  for (let i = 0; i < 12; i++) {
    const d = 0.329 - 0.005 * i;
    const ring = pole(
      i % 3 ? "b08752" : hemp,
      post,
      0.188 + 0.22 * i,
      0,
      d,
      0.047,
    );
    ring.rotation.z = -0.1;
    if (i % 3 === 1)
      log(oak, post + 0.118, 0.26 + i * 0.22, 0, 0.068, 0.49, "z");
  }
  pole(hemp, post, 2.82, 0, 0.222, 0.026);
  for (const side of [-1, 1]) {
    make(dark, 0, top - 0.167, 1.1 * side, 2.57, 0.145, 0.136);
    make(oak, side * 0.659, top - 0.176, 0, 0.137, 0.173, 2.48);
    for (const z of [-1.1, 1.1])
      log(dark, side * 0.883, 1.95, z, 0.115, 0.707, "x", -side * 0.82);
  }
  for (let i = -6; i <= 6; i++) {
    const z = i * 0.192;
    for (const [from, to] of Math.abs(i) <= 2
      ? [
          [-1.26, -0.44],
          [0.31, 1.26],
        ]
      : [[-1.26, 1.26]]) {
      make(
        i % 2 === 0 ? teak : oak,
        (from + to) / 2,
        top - 0.043,
        z,
        to - from,
        0.086,
        0.182,
      );
    }
    for (const s of [-1, 1])
      make(dark, s * 0.66, top + 0.003, z, 0.036, 0.006, 0.036);
  }
  // Split rope rail and climbing ladder along the outside of the eastern posts.
  if (south) pole(dark, -0.47, top + 0.23, 1.1, 0.082, 0.489);
  for (let j = south ? 4 : 0; j < 12; j++) {
    const i = j - 5.5;
    log(
      hemp,
      i * 0.181,
      top + 0.354 + 0.188 * (i / 5.5) ** 2,
      1.1,
      0.041,
      0.203,
      "x",
      0.063 * i,
    );
  }
  for (const z of [-0.347, 0.347]) pole(hemp, 1.305, 1.098, z, 0.048, 2.31);
  for (let i = 0; i < 8; i++) {
    const y = 0.18 + i * 0.288;
    log(i % 2 ? teak : oak, 1.305, y, 0, 0.082, 0.82, "z");
    for (const z of [-0.347, 0.347]) pole(hemp, 1.305, y, z, 0.071, 0.105);
  }
  make(teal, -1.11, 1.53, -1.19, 0.31, 0.316, 0.053);
  const signal = make("f77d36", -1.11, 1.53, -1.228, 0.186, 0.066, 0.024);
  signal.name = "service signal";
  if (dynamic) signal.renderingGroupId = 1;
  return (w: World, visible: boolean) => {
    const site = w.canopy?.sites[tile];
    signal.isVisible = visible && !!site && (!site.open || !remaining(site));
  };
}
