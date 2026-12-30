import { width as sideOf, shiftTile as moveBy } from "./board.ts";
import { center, step } from "./terrain.ts";
import { N, near, x, z, type World } from "./world.ts";
// Distance to the nearest dry (or different-level) square, including
// diagonal neighbours. Sampling in world space keeps L-shaped joins closed.
export function shoreline(land: World["land"], p: number) {
  const dry: number[][] = [];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const c = land[moveBy(p,i,j)];
      if (
        x(p) + i < 0 ||
        x(p) + i >= sideOf(land) ||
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
      const c = land[moveBy(p,i,j)];
      if (x(p) + i < 0 || x(p) + i >= sideOf(land) || !c || c.h >= land[p].h) continue;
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
// The reservation grid stays square. Only round a corner if both outgoing
// sides are dry. Each arc ends inside its cell, so neighbouring cells use
// the same world-space noise and exactly the same edge elevation.
export function inlet(land: World["land"], p: number) {
  const dist = shoreline(land, p),
    drop = terrace(land, p);
  const cx = center(x(p)),
    cz = center(z(p)),
    h = land[p].h;
  const corners: number[][] = [],
    feeders: number[][] = [];
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) {
      if (dist(i * 1.5, 0) === 0 && dist(0, j * 1.5) === 0) {
        const radius = 1.24 + 0.24 * Math.sin(cx + i + cz * 2 + j * 7);
        corners.push([i, j, radius]);
      }
    }
  }
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const c = land[moveBy(p,i,j)];
      if (x(p) + i >= 0 && x(p) + i < sideOf(land) && c?.type === "食臺" && c.h === h)
        feeders.push([i * 3, j * 3]);
    }
  return (u: number, v: number) => {
    const d = dist(u, v),
      a = cx + u,
      b = cz + v;
    const noise =
      0.55 * Math.sin(1.62 * a + 1.1 * b) +
      0.29 * Math.cos(b * 3 - a * 2.5) +
      0.16 * Math.sin(9 * a - 11 * b);
    const lane = Math.min(Math.abs(u), Math.abs(v));
    const ford = Math.max(0, 1 - lane * 1.85);
    const access = feeders.some(
      ([tx, tz]) => Math.hypot(u - tx, v - tz) < 2.18,
    );
    let margin = d;
    for (const [i, j, r] of corners) {
      const du = u * i - 1.5 + r,
        dv = v * j - 1.5 + r;
      if (du > 0 && dv > 0) margin = Math.min(margin, r - Math.hypot(du, dv));
    }
    const edge = access ? 0 : Math.max(0, 0.25 + 0.17 * noise - 0.31 * ford);
    const crest = 0.104 + 0.045 * noise;
    const rim = drop(u, v),
      toe = drop(u, v, 0.75);
    const fall = Math.max(0, Math.min(1, (d - 0.5) / 0.25));
    const lip = access
      ? -d * 1.36
      : crest - 1.35 * Math.max(0, margin - edge) - ford * 0.21;
    // Match the existing ford, feeding shelf and raised lip. Below them
    // spread the descent across both 25 cm intervals instead of one cliff.
    const mid = Math.max(0, 1 - Math.abs(d - 0.5) * 4);
    const slope = -0.71 + 0.122 * noise + 0.11 * Math.max(0, d - margin);
    const gravel =
      d === 0
        ? 0
        : Math.min(lip, lip * (1 - mid) + slope * mid) * (1 - fall) -
          1.335 * fall;
    const height =
      toe > 0 && d > 0 && !access
        ? Math.max(gravel, crest + 0.025 - (crest + 0.185) * ford) - rim
        : gravel - rim;
    const water = Math.min(0.047, (margin - 0.13) * 0.28) - 2.4 * rim;
    return { d, margin, height, water, noise, fall, access, ford, rim, toe };
  };
}
// Deposit above the structural liner, leaving the ford, feeder approach,
// raised terraces and deep centre intact. Coordinates are in metres.
export function sediment(site: ReturnType<ReturnType<typeof inlet>>) {
  const { d, noise, height, access, toe } = site;
  if (d <= 0.25 || d >= 1.25 || toe || (access && d <= 0.5)) return height;
  const t = d - 0.25;
  const apron =
    -0.07 - 1.265 * t + Math.sin(Math.PI * t) * (0.098 * noise - 0.105);
  return Math.max(height, apron);
}

export function banks(land: World["land"], natural = false) {
  const depth: number[] = [];
  const positions: number[] = [],
    indices: number[] = [],
    uvs: number[] = [],
    colors: number[] = [];
  // Weld before normal generation, even when UVs later split by face axis.
  const shared = new Map<string, number>();
  land.forEach(({ h, type }, p) => {
    if (type !== "池塘") return;
    const dist = shoreline(land, p),
      sample = inlet(land, p),
      y = h * step;
    const grid = new Int32Array(169).fill(-1);
    const at = (k: number) => {
      if (grid[k] >= 0) return grid[k];
      const u = ((k % 13) - 6) * 0.25,
        v = (Math.floor(k / 13) - 6) * 0.25;
      const a = center(x(p)) + u,
        b = center(z(p)) + v;
      const site = sample(u, v);
      const { d, margin, noise } = site;
      const height = natural ? sediment(site) : site.height;
      const fall = natural
        ? Math.min(1, Math.max(0, (-height - 0.42) / 0.91))
        : site.fall;
      const seam = natural && (Math.abs(u) === 1.5 || Math.abs(v) === 1.5);
      const key = seam ? [a, b, h].join("/") : "";
      if (seam) {
        const existing = shared.get(key);
        if (existing !== undefined) return (grid[k] = existing);
        shared.set(key, positions.length / 3);
      }
      // Exposed gravel shares the bed texture. Avoid multiplying its
      // shadows by the full underwater tint at the top of a steep bank.
      const wetBand = natural
        ? 1 + Math.max(0, 1 - 4 * d) * (0.12 + noise * 0.12)
        : 1;
      const value =
        wetBand * (0.92 + 0.21 * noise) * Math.max(0.52, 1 - d * 0.68);
      const moss =
        Math.max(0, Math.min(1, 0.77 - 2.3 * margin + noise * 0.24)) *
        (natural ? Math.min(1, 0.29 + d * 2.84) : 1);
      grid[k] = positions.length / 3;
      const [sx, sz] = natural
        ? toeShift(a, b, Math.min(-height, d * 1.8))
        : [a, b];
      positions.push(sx, y + height, sz);
      depth.push(fall);
      // Blend the deep edge into the floor using the bed/soil colour ratio.
      colors.push(
        value * (1.15 - 0.47 * moss) * (1 - fall) + (80 / 233) * fall,
        value * (1 - fall) + (124 / 213) * fall,
        value * (0.79 - 0.5 * moss) * (1 - fall) + (121 / 181) * fall,
        1,
      );
      uvs.push(a / 15, b / 15);
      return grid[k];
    };
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        if (dist((i - 5.5) * 0.25, (j - 5.5) * 0.25) > (natural ? 1.43 : 0.88))
          continue;
        const k = j * 13 + i;
        const a = at(k),
          b = at(k + 1),
          c = at(k + 14),
          d = at(k + 13);
        indices.push(a, b, c, a, c, d);
      }

    if (!natural) return;
    // Extend the SAME mesh onto level turf. Reuse the wet edge so the
    // normals remain continuous. Ends tuck beneath the ground before
    // reaching a corner, even when two banks meet on the same dry plot.
    for (const q of near(p, land)) {
      if (land[q].type !== "草地" || land[q].h !== h) continue;
      const dx = x(q) - x(p),
        dz = z(q) - z(p);
      let previous: number[] = [];
      for (let k = -5; k <= 5; k++) {
        const u = 1.5 * dx - (k * dz) / 4,
          v = 1.5 * dz + (k * dx) / 4;
        const site = sample(u, v);
        if (site.access || site.toe || site.height !== 0) {
          previous = [];
          continue;
        }
        const a = center(x(p)) + u,
          b = center(z(p)) + v;
        const grain =
          0.5 + 0.5 * Math.sin(a * 46.8 + b * 37.4 + 3 * site.noise);
        const width =
          (0.129 + 0.058 * site.noise + 0.048 * grain) *
          (Math.abs(k) === 5 ? 0.25 : 1);
        const row = [at(6 + u * 4 + 13 * (6 + v * 4))];
        for (const outer of [false, true]) {
          const reach = width * (outer ? 1 : 0.44);
          const px = a + dx * reach,
            pz = b + dz * reach;
          const lift = outer ? -0.006 : 0.004 + 0.005 * grain;
          const tone = (outer ? 0.68 : 0.93) + 0.17 * grain;
          row.push(positions.length / 3);
          positions.push(px, y + lift, pz);
          depth.push(0);
          colors.push(tone * 1.03, tone, tone * (outer ? 0.53 : 0.74), 1);
          uvs.push(px / 15, pz / 15);
        }
        if (previous.length)
          for (let r = 0; r < 2; r++) {
            indices.push(
              previous[r],
              previous[r + 1],
              row[r + 1],
              previous[r],
              row[r + 1],
              row[r],
            );
          }
        previous = row;
      }
    }
  });
  return { positions, indices, uvs, colors, depth };
}

// UV islands per dominant face axis. Keep smooth shared normals at seams.
// Do this after warping the bank, so even narrow curved inlets retain scale.
export function projectBank(g: ReturnType<typeof banks>, normals: number[]) {
  const depth: number[] = [];
  const positions: number[] = [],
    uvs: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    smooth: number[] = [];
  const cache = new Map<number, number>();
  const pos = g.positions;
  for (let i = 0; i < g.indices.length; i += 3) {
    const a = g.indices[i] * 3,
      b = g.indices[i + 1] * 3,
      c = g.indices[i + 2] * 3;
    const ex = pos[b] - pos[a],
      ey = pos[b + 1] - pos[a + 1],
      ez = pos[b + 2] - pos[a + 2];
    const fx = pos[c] - pos[a],
      fy = pos[c + 1] - pos[a + 1],
      fz = pos[c + 2] - pos[a + 2];
    const nx = Math.abs(ey * fz - ez * fy),
      ny = Math.abs(ez * fx - ex * fz),
      nz = Math.abs(ex * fy - ey * fx);
    const plane = ny >= nx && ny >= nz ? 1 : nx > nz ? 0 : 2;
    for (let k = i; k < i + 3; k++) {
      const vertex = g.indices[k],
        key = 3 * vertex + plane;
      let id = cache.get(key);
      if (id === undefined) {
        id = positions.length / 3;
        cache.set(key, id);
        const j = vertex * 3,
          x = pos[j],
          y = pos[j + 1],
          z = pos[j + 2];
        positions.push(x, y, z);
        depth.push(g.depth[vertex]);
        colors.push(...g.colors.slice(vertex * 4, vertex * 4 + 4));
        smooth.push(normals[j], normals[j + 1], normals[j + 2]);
        uvs.push((plane === 0 ? z : x) / 15, (plane === 1 ? z : y) / 15);
      }
      indices.push(id);
    }
  }
  return { positions, uvs, colors, indices, normals: smooth, depth };
}

// Keep the pickable surface, ford and lip intact. Break up the straight
// submerged toe with one continuous displacement in world coordinates.
export function toeShift(a: number, b: number, depth: number) {
  const t = Math.min(1, Math.max(0, (depth - 0.38) / 0.93));
  return [
    a + t * (0.081 * Math.sin(b * 3.6 + a) + 0.05 * Math.cos(a * 6 - b * 2)),
    b + t * (0.092 * Math.cos(a * 4.1 - b) + 0.036 * Math.sin(a + b * 7)),
  ];
}

// Underwater vertex pigments use a ratio relative to the exposed gravel.
// Only the submerged component changes when looking down on small fish.
export const schoolBed = [104,166,158] as const;
export function bankOptics(colors:number[],depth:number[]){
  const tinted=new Float32Array(colors);
  for(let i=0;i<depth.length;i++){
    const wet=depth[i];
    tinted[4*i]+=wet*(schoolBed[0]-80)/233;
    tinted[4*i+1]+=wet*(schoolBed[1]-124)/213;
    tinted[4*i+2]+=wet*(schoolBed[2]-121)/181;
  }
  return tinted;
}
