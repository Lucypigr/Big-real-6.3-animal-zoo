import type { Vehicle } from "./escortVehicle.ts";
type Section = [number, number, number, number?, number?];
type Loft = (color: string, profile: Section[], sides?: number) => void;
export const deckLength = { 通風籠車: 2.12, 水槽車: 1.88, 長軸車: 4.48 };
export type Cart = Exclude<Vehicle, "提箱">;
export function carrierMesh(kind: Cart, loft: Loft, far: boolean) {
  const long = kind === "長軸車",
    wet = kind === "水槽車";
  const half = deckLength[kind] / 2,
    z = 0.71 + half,
    width = long ? 0.83 : 0.56,
    top = long ? 1.96 : wet ? 1.16 : 1.49;
  const steel = "304644",
    rim = "dbd8bc",
    orange = "fca443",
    dark = "172d30",
    paint = wet ? "207e93" : "44796a";
  // Eight-sided chamfered panels. Use the same section convention as clothing.
  function panel(
    color: string,
    y: number,
    h: number,
    w: number,
    d: number,
    center = z,
    x = 0,
  ) {
    loft(
      color,
      [
        [y, 0, 0, center, x],
        [y, w, d, center, x],
        [y + h, w, d, center, x],
        [y + h, 0, 0, center, x],
      ],
      4,
    );
  }
  panel(steel, 0.225, 0.14, width, half);
  panel(orange, 0.365, 0.044, width + 0.008, half);
  panel(paint, 0.409, top - 0.409, width - 0.035, half - 0.055);
  panel(rim, top, 0.066, width, half);
  for (const side of [-1, 1]) {
    const x = side * (width - 0.031);
    panel(steel, 0.33, 0.72, 0.026, 0.026, 0.57, side * 0.25);
    panel(steel, 0.31, 0.045, 0.034, 0.22, 0.72, side * 0.25);
    for (const end of [-1, 1]) {
      const zz = z + end * (half - 0.105);
      panel(rim, 0.38, top - 0.38, 0.039, 0.037, zz, x);
      panel(
        orange,
        0.27,
        0.072,
        0.1,
        0.021,
        z + end * half,
        side * width * 0.7,
      );
    }
    if (wet) {
      panel(dark, 0.53, 0.42, 0.023, half * 0.71, z, x);
      panel("83d5d2", 0.56, 0.36, 0.023, half * 0.68, z, x + side * 0.01);
      if (!far)
        for (let i = 0; i < 5; i++)
          panel(
            rim,
            0.59 + i * 0.066,
            0.012,
            0.013,
            i % 2 ? 0.045 : 0.072,
            z + 0.45,
            x + side * 0.03,
          );
    } else {
      panel(dark, top - 0.48, 0.34, 0.025, half - 0.17, z, x);
      if (!far)
        for (let i = -half + 0.2; i < half - 0.16; i += 0.105)
          panel(rim, top - 0.48, 0.34, 0.014, 0.016, z + i, x + side * 0.02);
      for (const offset of [-0.45, 0.45])
        panel(
          steel,
          0.4,
          top - 0.34,
          0.034,
          0.038,
          z + offset * half,
          x + side * 0.027,
        );
    }
  }
  panel(dark, 1.004, 0.054, 0.36, 0.038, 0.57);
  if (wet) {
    loft(
      steel,
      [
        [top + 0.06, 0.36, 0.39, z],
        [top + 0.123, 0.36, 0.39, z],
        [top + 0.13, 0, 0, z],
      ],
      16,
    );
    loft(
      "5eb8bc",
      [
        [top + 0.13, 0.27, 0.28, z],
        [top + 0.15, 0.25, 0.26, z],
        [top + 0.15, 0, 0, z],
      ],
      16,
    );
    for (const x of [-0.34, 0.34])
      loft(
        "94b9b6",
        [
          [0.42, 0.092, 0.092, 0.68, x],
          [1.12, 0.092, 0.092, 0.68, x],
          [1.19, 0.047, 0.047, 0.68, x],
          [1.23, 0, 0, 0.68, x],
        ],
        10,
      );
  } else {
    const front = z + half;
    panel(steel, 0.46, top - 0.55, width * 0.74, 0.024, front);
    panel(dark, 0.55, top - 0.72, width * 0.66, 0.02, front + 0.02);
    for (let i = -4; i <= 4; i++)
      panel(
        rim,
        0.53,
        top - 0.69,
        0.012,
        0.017,
        front + 0.04,
        width * i * 0.14,
      );
    panel(orange, 0.61, 0.055, width * 0.26, 0.03, front + 0.064);
  }
}
