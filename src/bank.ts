import { center, step } from "./terrain.ts";
import { N, x, z, type World } from "./world.ts";
// Distance to the nearest dry (or different-level) square, including
// diagonal neighbours. Sampling in world space keeps L-shaped joins closed.
export function shoreline(land: World["land"], p: number) {
  const dry: number[][] = [];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const c = land[p + i + j * N];
      if (
        x(p) + i < 0 ||
        x(p) + i >= N ||
        c?.type !== "池塘" ||
        c.h !== land[p].h
      )
        dry.push([i * 3, j * 3]);
    }
  return (u: number, v: number) => {
    let square = 2.25;
    for (const [dx, dz] of dry) {
      const a = Math.max(0, Math.abs(u - dx) - 1.5),
        b = Math.max(0, Math.abs(v - dz) - 1.5);
      square = Math.min(square, a * a + b * b);
    }
    return Math.sqrt(square);
  };
}
// The outside of an elevated pool meets the actual ground at its rim.
// Use world-space distances to neighbouring squares so diagonal corners
// agree when sampled from either side of a shared pool edge.
export function terrace(land: World["land"], p: number) {
  const lower: number[][] = [];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const c = land[p + i + j * N];
      if (x(p) + i < 0 || x(p) + i >= N || !c || c.h >= land[p].h) continue;
      lower.push([3 * i, 3 * j, step * (land[p].h - c.h)]);
    }
  return (u: number, v: number, reach = 0.5) => {
    let drop = 0;
    for (const [dx, dz, depth] of lower) {
      const d = Math.hypot(
        Math.max(0, Math.abs(u - dx) - 1.5),
        Math.max(0, Math.abs(v - dz) - 1.5),
      );
      drop = Math.max(drop, depth * Math.max(0, 1 - d / reach));
    }
    return drop;
  };
}
export function banks(land: World["land"]) {
  const positions: number[] = [],
    indices: number[] = [],
    uvs: number[] = [],
    colors: number[] = [];
  const feeders = land.flatMap((c, i) =>
    c.type === "食臺" ? [[center(x(i)), center(z(i)), c.h]] : [],
  );
  land.forEach(({ h, type }, p) => {
    if (type !== "池塘") return;
    const dist = shoreline(land, p),
      drop = terrace(land, p),
      y = h * step;
    const grid = new Int32Array(169).fill(-1);
    const at = (k: number) => {
      if (grid[k] >= 0) return grid[k];
      const u = ((k % 13) - 6) * 0.25,
        v = (Math.floor(k / 13) - 6) * 0.25;
      const a = center(x(p)) + u,
        b = center(z(p)) + v;
      const d = dist(u, v);
      const noise =
        0.46 * Math.sin(3 * a + b) +
        0.29 * Math.cos(b * 5 - a * 2) +
        0.25 * Math.sin(9 * a - 11 * b);
      const edge = 0.29 + 0.25 * noise;
      const crest = 0.082 + 0.037 * noise;
      // The bank must enter the bed before its last triangle, including
      // at diagonal corners. Keep an open approach in front of the feeder.
      const access = feeders.some(
        ([tx, tz, level]) => h === level && Math.hypot(a - tx, b - tz) < 2.18,
      );
      const ford = Math.max(0, 1 - Math.min(Math.abs(u), Math.abs(v)) * 2);
      const lip = access
        ? -d * 1.36
        : crest - 0.98 * Math.max(0, d - edge) - ford * 0.2;
      const fall = Math.max(0, Math.min(1, (d - 0.25) / 0.46));
      const rim = drop(u, v);
      const toe = drop(u, v, 0.75);
      const gravel = d === 0 ? 0 : lip * (1 - fall) - 1.335 * fall;
      // A raised pool has an earthen apron. Its outer two sample rings
      // hide the skirt of the water mesh but leave the channel submerged.
      const height =
        toe > 0 && d > 0 && !access
          ? Math.max(gravel, crest + 0.025 - (crest + 0.185) * ford) - rim
          : gravel - rim;
      const value = (0.94 + 0.15 * noise) * Math.max(0.53, 1 - d * 0.68);
      grid[k] = positions.length / 3;
      positions.push(a, y + height, b);
      colors.push(
        value * 1.15 * (1 - fall) + 0.353 * fall,
        value * (1 - fall) + 0.46 * fall,
        value * 0.79 * (1 - fall) + 0.47 * fall,
        1,
      );
      uvs.push(a / 15, b / 15);
      return grid[k];
    };
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        if (dist((i - 5.5) * 0.25, (j - 5.5) * 0.25) > 0.88) continue;
        const k = j * 13 + i;
        const a = at(k),
          b = at(k + 1),
          c = at(k + 14),
          d = at(k + 13);
        indices.push(a, b, c, a, c, d);
      }
  });
  return { positions, indices, uvs, colors };
}
