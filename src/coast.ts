import { width as sideOf, tileAt } from "./board.ts";
import { N, type World } from "./world.ts";
import { center, pitch, type terrain } from "./terrain.ts";

// A single displacement at each four-way junction, blended to zero
// along the grid centre lines used for travel, drinking and feeding.
export function coast(land: World["land"]) {
  const N=sideOf(land);const offsets = new Map<number, [number, number]>();
  for (let row = 1; row < N; row++)
    for (let col = 1; col < N; col++) {
      const corners = [
        tileAt(col-1,row-1),
        tileAt(col,row-1),
        tileAt(col-1,row),
        tileAt(col,row),
      ];
      const wet = corners.map((i) => Number(land[i].type === "池塘"));
      const count = wet.reduce((a, b) => a + b, 0);
      if (
        !count ||
        count === 4 ||
        corners.some((i) => land[i].h !== land[corners[0]].h)
      )
        continue;
      const sx = wet[1] + wet[3] - wet[0] - wet[2],
        sz = wet[2] + wet[3] - wet[0] - wet[1];
      const space = corners.every((i) =>
        ["草地", "池塘"].includes(land[i].type),
      )
        ? 1
        : 0.53;
      const f = Math.sin(11.2 * col + row * 15.71);
      const scale =
        space *
        (count === 2 ? 0.205 * f : (count === 1 ? 1 : -1) * (0.46 + 0.07 * f));
      if (sx || sz) offsets.set(row * (N + 1) + col, [sx * scale, sz * scale]);
    }
  const weight = (d: number) => {
    const t = Math.min(1, (Math.abs(d) * 2) / pitch);
    return t * t * (3 - 2 * t);
  };
  function shift(a: number, b: number) {
    const u = (a - center(0)) / pitch,
      v = (b - center(0)) / pitch;
    const dx = Math.floor(u + 0.5),
      dz = Math.floor(v + 0.5);
    const d = offsets.get((Math.floor(v) + 1) * (N + 1) + Math.floor(u) + 1);
    if (!d) return [a, b];
    const t = weight((u - dx) * pitch) * weight((v - dz) * pitch);
    return [a + d[0] * t, b + d[1] * t];
  }
  function warp(positions: number[]) {
    for (let k = 0; k < positions.length; k += 3)
      [positions[k], positions[k + 2]] = shift(positions[k], positions[k + 2]);
  }
  return { shift, warp };
}
type Surface = ReturnType<typeof terrain>["turf"];
// Retain pairs of triangle IDs per source tile for the picking contract.
// The shore and water grids both have twelve intervals per side. Split
// only the adjacent terrain perimeter, leaving distant quads untouched.
export function contour(
  source: Surface,
  shift: ReturnType<typeof coast>["shift"],
) {
  const out: Surface = {
    positions: [],
    indices: [],
    uvs: [],
    normals: [],
    cells: [],
  };
  source.cells.forEach((p, i) => {
    const a = 12 * i,
      b = 8 * i,
      wall = source.normals[a + 1] === 0;
    const origin = out.positions.length / 3;
    const changed = [0, 3, 6, 9].some((j) => {
      const u = source.positions[a + j],
        v = source.positions[a + j + 2];
      const [x, z] = shift(u, v);
      return x !== u || z !== v;
    });
    function add(t: number, s: number) {
      const interp = (arr: number[], idx: number, stride: number) =>
        arr[idx] +
        (arr[idx + stride] - arr[idx]) * t +
        (arr[idx + 3 * stride] - arr[idx]) * s;
      const [x, z] = shift(
        interp(source.positions, a, 3),
        interp(source.positions, a + 2, 3),
      );
      out.positions.push(x, interp(source.positions, a + 1, 3), z);
      out.normals.push(...source.normals.slice(a, a + 3));
      out.uvs.push(interp(source.uvs, b, 2), interp(source.uvs, b + 1, 2));
    }
    if (!changed) {
      out.positions.push(...source.positions.slice(a, a + 12));
      out.normals.push(...source.normals.slice(a, a + 12));
      out.uvs.push(...source.uvs.slice(b, b + 8));
      out.indices.push(
        origin,
        origin + 1,
        origin + 2,
        origin,
        origin + 2,
        origin + 3,
      );
      out.cells.push(p);
    } else if (wall) {
      for (let j = 0; j <= 12; j++) {
        add(j / 12, 0);
        add(j / 12, 1);
        if (j) {
          const k = origin + 2 * j;
          out.indices.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
          out.cells.push(p);
        }
      }
    } else {
      // Graded tiles already have four equal strips per side.
      const segments =
        source.positions[a + 3] - source.positions[a] < pitch ? 3 : 12;
      add(0.5, 0.5);
      for (let j = 0; j < segments; j++) add(j / segments, 0);
      for (let j = 0; j < segments; j++) add(1, j / segments);
      for (let j = 0; j < segments; j++) add(1 - j / segments, 1);
      for (let j = 0; j < segments; j++) add(0, 1 - j / segments);
      for (let j = 0; j < 4 * segments; j++) {
        out.indices.push(
          origin,
          origin + 1 + j,
          origin + 1 + ((j + 1) % (4 * segments)),
        );
        if (j % 2) out.cells.push(p);
      }
    }
  });
  return out;
}
