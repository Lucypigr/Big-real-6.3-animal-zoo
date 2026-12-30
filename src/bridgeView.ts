import { shiftTile as moveBy } from "./board.ts";
import type { World } from "./world.ts";
import { x, z } from "./world.ts";
import { center, step } from "./terrain.ts";
type Box = (
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => { rotation: { x: number; z: number } };
// Rebuild the original banks and pond mesh beneath the independent walking plane.
export function underDeck(land: World["land"]): World["land"] {
  if (!land.some((c) => c.span)) return land;
  return land.map((c) =>
    c.span ? { ...c, type: c.span.bed, h: c.span.level } : c,
  );
}
function rise(w: World, p: number, d: number) {
  const axis = w.land[p].span!.axis;
  if (w.land[moveBy(p,axis===1?Math.sign(d):0,axis===1?0:Math.sign(d))]?.span) return 0.22;
  return Math.max(0, Math.min(0.22, ((1.5 - Math.abs(d)) * 0.22) / 1.18));
}
export function deckRise(w: World, p: number, u: number, v: number) {
  const d = w.land[p].span!.axis === 1 ? u - center(x(p)) : v - center(z(p));
  return rise(w, p, d);
}
export function timberSpan(w: World, p: number, box: Box) {
  const tile = w.land[p],
    s = tile.span!;
  const cedar = "694630",
    timber = "966944",
    cap = "d9ad61",
    iron = "314e47";
  const horizontal = s.axis === 1;
  const post = (
    c: string,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
  ) => (horizontal ? box(c, z, y, x, d, b, a) : box(c, x, y, z, a, b, d));
  const below = s.bed === "池塘" ? 1.34 : (tile.h - s.level) * step;
  for (let i = -6; i <= 6; i++) {
    const d = (i * 3) / 13;
    const plank = post(
      i % 3 === 0 ? "875b3d" : timber,
      0,
      rise(w, p, d) - 0.046,
      d,
      2.31,
      0.105,
      3 / 13 - 0.007,
    );
    const slope = Math.atan(
      (rise(w, p, d + 0.11) - rise(w, p, d - 0.11)) / 0.22,
    );
    if (horizontal) plank.rotation.z = slope;
    else plank.rotation.x = -slope;
  }
  for (const side of [-1, 1]) {
    post(cedar, side * 0.89, -0.05, 0, 0.16, 0.38, 3);
    post(iron, side * 1.09, 0.199, 0, 0.096, 0.19, 3);
    post(cedar, side * 1.09, 0.94, 0, 0.127, 0.11, 3);
    post(timber, side * 1.09, 1.01, 0, 0.157, 0.04, 3);
    for (const dz of [-0.75, 0.75]) {
      post(cedar, side * 1.09, 0.516, dz, 0.114, 1.12, 0.114);
      post(cap, side * 1.09, 1.093, dz, 0.14, 0.05, 0.14);
    }
    for (const dz of [-0.75, 0.75]) {
      for (const direction of [-1, 1]) {
        const rail = post(
          timber,
          side * (1.09 + direction * 0.037),
          0.54,
          dz,
          0.046,
          0.059,
          1.625,
        );
        if (horizontal) rail.rotation.z = direction * 0.425;
        else rail.rotation.x = direction * 0.425;
      }
    }
    post(cedar, side * 0.887, -below / 2, 0, 0.215, below, 0.23);
    post(iron, side * 0.887, -below + 0.05, 0, 0.29, 0.34, 0.29);
    if (!w.land[moveBy(p,horizontal?side:0,horizontal?0:side)].span) {
      for (const x of [-1.09, 1.09]) {
        post(iron, x, 0.625, side * 1.422, 0.15, 1.32, 0.15);
        post("f4dda3", x, 1.178, side * 1.422, 0.166, 0.26, 0.166);
        post(cap, x, 1.34, side * 1.422, 0.224, 0.075, 0.224);
      }
    }
  }
  post(cedar, 0, -0.28, 0, 2.26, 0.16, 0.17);
}
