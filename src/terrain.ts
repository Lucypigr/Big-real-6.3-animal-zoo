import { width as sideOf, shiftTile as moveBy, tileAt } from "./board.ts";
import { near,N, x, z, type World } from "./world.ts";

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
const band = pitch / 4;
const paving = (type?: string) => type === "步道" || type === "員工道" || type === "入口";
export function grade(land: World["land"], p: number, q: number) {
  return (
    ((land[p]?.type === "草地" && land[q]?.type === "草地") ||
      (paving(land[p]?.type) && paving(land[q]?.type))) &&
    Math.abs(x(p) - x(q)) + Math.abs(z(p) - z(q)) === 1 &&
    Math.abs(land[p].h - land[q].h) === 1
  );
}
// A turf shoulder can meet a lower shoreline or fence footing without
// changing the height, navigability or footprint of the adjoining tile.
function footing(type: string) {
  return type === "池塘" || type === "圍欄" || type === "工作門";
}
export function verge(land: World["land"], p: number, q: number) {
  const t = land[q];
  return (
    land[p].type === "草地" &&
    !!t &&
    footing(t.type) &&
    land[p].h - t.h === 1 &&
    Math.abs(x(p) - x(q)) + Math.abs(z(p) - z(q)) === 1
  );
}
// Every incident high grass tile must choose the same junction height.
// Do not deform a cliff, outer rim or a building foundation at a junction.
function join(land: World["land"], p: number, i: number, j: number) {
  if (
    land[p].type !== "草地" ||
    x(p) + i < 0 ||
    x(p) + i >= sideOf(land) ||
    z(p) + j < 0 ||
    z(p) + j >= sideOf(land)
  )
    return false;
  const high = land[p].h;
  let fixed = false;
  for (const q of [moveBy(p,i,0), moveBy(p,0,j), moveBy(p,i,j)]) {
    const { type, h } = land[q];
    if (type === "草地") {
      if (h !== high && h !== high - 1) return false;
    } else {
      if (!footing(type) || h !== high - 1) return false;
      fixed = true;
    }
  }
  return fixed;
}
// Match the two indexed triangles at the tapered ends of a ramp.
function offset(land: World["land"], p: number, u: number, v: number) {
  const dx = Math.max(0, Math.min(1, Math.abs(u) / band - 1)),
    dz = Math.max(0, Math.min(1, Math.abs(v) / band - 1));
  const change = (q: number) =>
    grade(land, p, q)
      ? ((land[q].h - land[p].h) * step) / 2
      : verge(land, p, q)
        ? -step
        : 0;
  const a = dx ? change(moveBy(p,Math.sign(u),0)) : 0,
    b = dz ? change(moveBy(p,0,Math.sign(v))) : 0;
  if (!dx || !dz) return dx * a + dz * b;
  const corner = join(land, p, Math.sign(u), Math.sign(v)) ? -step : 0;
  const weight = u * v > 0 ? Math.min(dx, dz) : Math.max(0, dx + dz - 1);
  return (dx - weight) * a + (dz - weight) * b + weight * corner;
}
export function soil(land: World["land"], u: number, v: number) {
  const index = (t: number) =>
    Math.min(sideOf(land) - 1, Math.max(0, Math.round((t - center(0)) / pitch)));
  const i = index(u),
    j = index(v),
    p = tileAt(i,j);
  return land[p].h * step + offset(land, p, u - center(i), v - center(j));
}
export function terrain(land: World["land"]) {
  const heights = land.map((t) => t.h * step - (t.type === "池塘" ? 1.32 : 0));
  const groups = { turf: surface(), bed: surface(), path: surface() };
  land.forEach(({ type }, p) => {
    const g =
      type === "池塘"
        ? groups.bed
        : ["步道","員工道","驛站", "禮品店", "茶屋", "入口", "觀景臺"].includes(type)
          ? groups.path
          : groups.turf;
    const a = center(x(p)),
      c = center(z(p)),
      h = heights[p];

    const n =
      (type === "草地" || paving(type)) &&
      (near(p,land).some(
        (d) => grade(land,p,d) || verge(land,p,d),
      ) ||
        [-1, 1].some((i) => [-1, 1].some((j) => join(land, p, i, j))))
        ? 4
        : 1;
    const width = pitch / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const u = a - half + i * width,
          v = c - half + j * width;
        quad(
          g,
          p,
          u,
          h,
          v,
          width,
          width,
          u / 15,
          v / 15,
          width / 15,
          width / 15,
        );
        if (n === 1) continue;
        const k = g.positions.length - 12;
        for (let r = k; r < k + 12; r += 3)
          g.positions[r + 1] += offset(
            land,
            p,
            g.positions[r] - a,
            g.positions[r + 2] - c,
          );
        const [ha, hb, hc, hd] = [1, 4, 7, 10].map((r) => g.positions[k + r]);
        const du = ha + hd - hb - hc,
          dv = ha + hb - hc - hd,
          len = Math.hypot(du, 2 * width, dv);
        for (let r = k; r < k + 12; r += 3) {
          g.normals[r] = du / len;
          g.normals[r + 1] = (2 * width) / len;
          g.normals[r + 2] = dv / len;
        }
      }
    for (const [i, j] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const out =
        x(p) + i < 0 || x(p) + i >= sideOf(land) || z(p) + j < 0 || z(p) + j >= sideOf(land);
      const y = out ? rim : heights[moveBy(p,i,j)];
      if (y === h || (!out && y > h)) continue;
      // A cliff belongs to its higher tile. At the outer boundary close
      // the forest lip too, facing back toward a lowered perimeter pond.
      const nx = h > y ? i : -i,
        nz = h > y ? j : -j;
      const q = moveBy(p,i,j);
      const apron = !out && verge(land, p, q);
      const lip = apron ? land[q].h * step : h;
      const depth = Math.abs(lip - y);

      if (apron || (!out && grade(land, p, q))) {
        const low = apron ? lip : y;
        const span = h - low;
        // Two end gussets. Split each triangle at the outer vertical edge
        // to keep both pick faces mapped to the uphill cell.
        for (const side of [-1, 1]) {
          if (join(land, p, i + side * nz, j - side * nx)) continue;
          const u = a + half * (i + side * nz),
            v = c + half * (j - side * nx);
          const apex = [
            u - side * band * nz,
            apron ? lip : (h + low) / 2,
            v + side * band * nx,
          ];
          const mid = [u, (h + low) / 2, v],
            top = [u, h, v],
            bottom = [u, low, v];
          quad(g, p, u, h, v, 0, 0, 0, 0, band / 15, span / 15, nx, nz, span);
          g.positions.splice(
            g.positions.length - 12,
            12,
            ...(side < 0
              ? [mid, top, apex, bottom]
              : [apex, top, mid, bottom]
            ).flat(),
          );
          g.uvs.splice(
            g.uvs.length - 8,
            8,
            ...(side < 0
              ? [0, 0.5, 0, 0, 1, 0.5, 0, 1]
              : [0, 0.5, 1, 0, 1, 0.5, 1, 1]
            ).map((t, k) => (t * (k % 2 ? span : band)) / 15),
          );
        }
        // Retain the submerged liner from the shoreline to the pond bed.
        if (!apron || !depth) continue;
      }
      quad(
        g,
        p,
        a + half * (i - nz),
        Math.max(lip, y),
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
  softenTurf(groups.turf);
  return groups;
}

// Share lighting across duplicated triangle vertices at the crest and
// foot of a slope. Keep all vertical walls hard and the pick mesh intact.
function softenTurf({ positions, normals }: Surface) {
  const joints = new Map<number, number[]>();
  // Turf source vertices lie on a 0.75 m grid, heights in half steps.
  const key = (i: number) =>
    Math.round(positions[i] / band) +
    128 * Math.round(positions[i + 2] / band) +
    16384 * Math.round((2 * positions[i + 1]) / step);
  for (let i = 0; i < normals.length; i += 3) {
    if (normals[i + 1] > 0 && normals[i + 1] < 1) joints.set(key(i), [0, 0, 0]);
  }
  if (!joints.size) return;
  for (let i = 0; i < normals.length; i += 3) {
    if (!normals[i + 1]) continue;
    const sum = joints.get(key(i));
    if (sum) for (let d = 0; d < 3; d++) sum[d] += normals[i + d];
  }
  for (const sum of joints.values()) {
    const length = Math.hypot(...sum);
    for (let d = 0; d < 3; d++) sum[d] /= length;
  }
  for (let i = 0; i < normals.length; i += 3) {
    if (!normals[i + 1]) continue;
    const sum = joints.get(key(i));
    if (sum) for (let d = 0; d < 3; d++) normals[i + d] = sum[d];
  }
}
