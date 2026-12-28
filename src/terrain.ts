import { N, x, z, type World } from "./world.ts";

export const pitch = 3,
  step = 0.52,
  rim = -1.9;
const half = pitch / 2;
export const center = (i: number) => (i - (N - 1) / 2) * pitch;
function surface() {
  return {
    positions: [] as number[],
    indices: [] as number[],
    normals: [] as number[],
    uvs: [] as number[],
    cells: [] as number[],
  };
}
type Surface = ReturnType<typeof surface>;
function quad(
  g: Surface,
  id: number,
  a: number,
  b: number,
  c: number,
  dx: number,
  dz: number,
  u: number,
  v: number,
  du: number,
  dv: number,
  nx = 0,
  nz = 0,
  depth = 0,
) {
  const k = g.positions.length / 3;
  const ny = depth ? 0 : 1;
  for (const [i, j] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]) {
    g.positions.push(a + i * dx, b - j * depth, c + (depth ? i : j) * dz);
    g.normals.push(nx, ny, nz);
    g.uvs.push(u + i * du, v + j * dv);
  }
  g.indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
  g.cells.push(id);
}
// Outside the grid, keep the original grass UVs but leave the entire
// editable footprint open. A very low pond can be below the forest floor.
export function forestFloor() {
  const edge = N * half,
    g = surface();
  for (const [a, c, w, d] of [
    [-100, -100, 200, 100 - edge],
    [-100, edge, 200, 100 - edge],
    [-100, -edge, 100 - edge, edge * 2],
    [edge, -edge, 100 - edge, edge * 2],
  ]) {
    quad(
      g,
      -1,
      a,
      rim,
      c,
      w,
      d,
      (100 + a) / 200,
      (100 + c) / 200,
      w / 200,
      d / 200,
    );
  }
  return g;
}
export function terrain(land: World["land"]) {
  const heights = land.map((t) => t.h * step - (t.type === "池塘" ? 1.32 : 0));
  const groups = { turf: surface(), bed: surface(), path: surface() };
  land.forEach(({ type }, p) => {
    const g =
      type === "池塘"
        ? groups.bed
        : ["步道", "茶屋", "入口", "觀景臺"].includes(type)
          ? groups.path
          : groups.turf;
    const a = center(x(p)),
      c = center(z(p)),
      h = heights[p];
    quad(
      g,
      p,
      a - half,
      h,
      c - half,
      pitch,
      pitch,
      (a - half) / 15,
      (c - half) / 15,
      pitch / 15,
      pitch / 15,
    );
    for (const [i, j] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const out =
        x(p) + i < 0 || x(p) + i >= N || z(p) + j < 0 || z(p) + j >= N;
      const y = out ? rim : heights[p + i + j * N];
      if (y === h || (!out && y > h)) continue;
      // A cliff belongs to its higher tile. At the outer boundary close
      // the forest lip too, facing back toward a lowered perimeter pond.
      const nx = h > y ? i : -i,
        nz = h > y ? j : -j;
      const depth = Math.abs(h - y);
      quad(
        g,
        p,
        a + half * (i - nz),
        Math.max(h, y),
        c + half * (j + nx),
        pitch * nz,
        -pitch * nx,
        0,
        0,
        0.2,
        depth / 15,
        nx,
        nz,
        depth,
      );
    }
  });
  return groups;
}
