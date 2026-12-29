import { links, publicWay, x, z, type World } from "./world.ts";

// Include the outside of the grid. A visual opening follows exactly the
// same edge and destination rules as a guest crossing into another cell.
export function railSides(w: World, p: number) {
  const openings = links(w, p).filter((n) => publicWay(w.land[n].type));
  return [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].filter(
    ([dx, dz]) =>
      !openings.some((n) => x(n) - x(p) === dx && z(n) - z(p) === dz),
  );
}

type Beam = (
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => { rotation: { x: number; z: number } };
export function pavilion(w: World, p: number, box: Beam) {
  const deck = w.land[p].type === "觀景臺";
  for (const i of [-1, 1]) {
    box("694630", 0, 2.83, 1.2 * i, 3.18, 0.18, 0.18);
    box("875b3d", 1.24 * i, 2.96, 0, 0.14, 0.14, 3.18);
    for (const j of [-1, 1]) {
      const a = i * 1.24,
        b = j * 1.2;
      box("554538", a, 0.22, b, 0.24, 0.44, 0.24);
      box("966944", a, 0.46, b, 0.26, 0.06, 0.26);
      box("694630", a - 0.22 * i, 2.54, b, 0.113, 0.67, 0.11).rotation.z =
        i * 0.785;
      box("694630", a, 2.57, b - 0.22 * j, 0.11, 0.73, 0.113).rotation.x =
        -j * 0.72;
    }
  }
  if (deck) {
    for (let n = -5; n <= 5; n++)
      box("966944", n * 0.28, 3.055, 0, 0.13, 0.12, 3.14).rotation.z = 0.22;
    for (const [dx, dz] of railSides(w, p)) {
      for (const y of [0.38, 0.76, 1.19]) {
        const d = y > 1 ? 0.135 : 0.055;
        box(
          y > 1 ? "68482d" : "875b3d",
          dx * 1.24,
          y,
          dz * 1.2,
          dx ? d : 2.54,
          d,
          dz ? d : 2.48,
        );
      }
      for (const t of [-0.61, 0, 0.61])
        box(
          "694630",
          dx * 1.24 + dz * t,
          0.66,
          dz * 1.2 + dx * t,
          0.065,
          1.08,
          0.065,
        );
    }
  } else {
    const tile = w.land[p].type === "茶屋" ? "a25434" : "314e47";
    for (const i of [-1, 1]) {
      box("554538", 0, 2.873, i * 1.657, 3.65, 0.13, 0.112);
      box(tile, 0, 3.202, i * 0.832, 3.6, 0.137, 1.78).rotation.x = i * 0.333;
      // Standing seams run from the ridge down the slope.
      for (let j = -8; j <= 8; j++)
        box(tile, j * 0.218, 3.29, i * 0.832, 0.04, 0.055, 1.78).rotation.x =
          i * 0.333;
    }
    box("554538", 0, 3.56, 0, 3.7, 0.105, 0.17);
  }
}
