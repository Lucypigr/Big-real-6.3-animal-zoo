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
// A continuous apron of 2.5 m facets. The inner ring must meet the existing
// cliff skirt at exactly rim even beside a player-dug, below-rim pond.
const interval = 2.5;
const limit = 45;
function hill(u: number, v: number) {
  const distance = Math.max(Math.abs(u), Math.abs(v));
  const fade = Math.min(
    1,
    Math.max(0, (distance - N * half) / 6),
    Math.max(0, (limit - distance) / 6),
  );
  return (
    rim +
    fade *
      (1.48 +
        0.85 * Math.sin(0.38 * u + 0.13 * v) +
        0.61 * Math.sin(0.41 * v - 0.18 * u) +
        0.23 * Math.cos(0.72 * u - 0.53 * v))
  );
}
// Sample the actual quad diagonal, not the smooth function between vertices.
export function forestHeight(u: number, v: number) {
  const a = Math.floor(u / interval) * interval,
    b = Math.floor(v / interval) * interval;
  const dx = (u - a) / interval,
    dz = (v - b) / interval;
  return (
    (1 - Math.max(dx, dz)) * hill(a, b) +
    Math.min(dx, dz) * hill(a + interval, b + interval) +
    (dx > dz
      ? (dx - dz) * hill(a + interval, b)
      : (dz - dx) * hill(a, b + interval))
  );
}
export function forestFloor() {
  const edge = N * half,
    g = surface();
  const grid = [-100];
  for (let t = -limit; t <= limit; t += interval) grid.push(t);
  grid.push(100);
  for (let j = 1; j < grid.length; j++)
    for (let i = 1; i < grid.length; i++) {
      const a = grid[i - 1],
        b = grid[i],
        c = grid[j - 1],
        d = grid[j];
      if (a >= -edge && b <= edge && c >= -edge && d <= edge) continue;
      quad(
        g,
        -1,
        a,
        rim,
        c,
        b - a,
        d - c,
        (100 + a) / 200,
        (100 + c) / 200,
        (b - a) / 200,
        (d - c) / 200,
      );
      for (let k = g.positions.length - 12; k < g.positions.length; k += 3) {
        const u = g.positions[k],
          v = g.positions[k + 2];
        g.positions[k + 1] = hill(u, v);
        const x = hill(u - interval, v) - hill(u + interval, v),
          z = hill(u, v - interval) - hill(u, v + interval);
        const len = Math.hypot(x, 2 * interval, z);
        g.normals[k] = x / len;
        g.normals[k + 1] = (2 * interval) / len;
        g.normals[k + 2] = z / len;
      }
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
