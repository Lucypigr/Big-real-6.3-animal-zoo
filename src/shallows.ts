import { inlet, sediment, toeShift } from "./bank.ts";
import { center, step } from "./terrain.ts";
import { x, z, type World } from "./world.ts";
import type { marsh } from "./marsh.ts";

// Bottom detail belongs to the existing shore batch. Roots lie on sampled
// vertices, clear of swimming lanes, feeding approaches and terrace drops.
export function shallows(
  land: World["land"],
  p: number,
  mesh: ReturnType<typeof marsh>,
) {
  const { positions, colors, indices, ends } = mesh;
  const sample = inlet(land, p),
    level = land[p].h * step;
  let seed = Math.imul(p + 7, 2654435761);
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Interpolate the same two triangles used by banks(), including the
  // displaced horizontal coordinates. Each clump follows its own root.
  const cx = center(x(p)),
    cz = center(z(p));
  const grid = new Map<number, number[]>();
  function vertex(i: number, j: number) {
    const key = i + 13 * j;
    const hit = grid.get(key);
    if (hit) return hit;
    const u = i / 4,
      v = j / 4;
    const site = sample(u, v),
      h = sediment(site);
    const [a, b] = toeShift(cx + u, cz + v, Math.min(-h, site.d * 1.8));
    const point = [a - cx - u, Math.max(h, -1.32), b - cz - v];
    grid.set(key, point);
    return point;
  }
  function anchor(a: number, b: number) {
    const u = (a - cx) * 4,
      v = (b - cz) * 4,
      i = Math.floor(u),
      j = Math.floor(v);
    const s = u - i,
      t = v - j;
    const p = vertex(i, j),
      q = vertex(i + 1, j + 1),
      r = s > t ? vertex(i + 1, j) : vertex(i, j + 1);
    return p.map(
      (x, k) =>
        x * (1 - Math.max(s, t)) +
        q[k] * Math.min(s, t) +
        r[k] * Math.abs(s - t),
    );
  }
  let offset = [0, 0, 0];
  function add(
    u: number,
    h: number,
    v: number,
    r: number,
    g: number,
    b: number,
  ) {
    positions.push(u + offset[0], level + offset[1] + h, v + offset[2]);
    colors.push(r, g, b, 1);
    return positions.length / 3 - 1;
  }
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const u = 0.75 * i,
        v = 0.75 * j;
      const site = sample(u, v);
      if (site.d > 0.8 || site.toe || site.access || site.height > -1.31)
        continue;
      const a = center(x(p)) + u,
        b = center(z(p)) + v;
      // Varied rounded cobbles soften the toe of the submerged slope.

      const scale = 0.11 + 0.18 * rand();
      for (let k = 0; k < 4; k++) {
        const theta = k * 2.4 + rand(),
          r = scale * (k ? 0.38 + 0.32 * rand() : 1);
        const ox = a + Math.cos(theta) * (k ? scale : 0),
          oz = b + Math.sin(theta) * (k ? scale : 0);
        offset = anchor(ox, oz);
        const h = r * (0.51 + rand() * 0.63);
        const shade = 0.71 + 0.64 * rand();
        const start = positions.length / 3;
        for (let ring = 0; ring < 3; ring++) {
          for (let m = 0; m < 7; m++) {
            const t = (m * 2 * Math.PI) / 7 + 0.14 * ring;
            const radius = r * [1, 0.86, 0.49][ring] * (0.9 + rand() * 0.19);
            const light = shade * (0.38 + ring * 0.34 + 0.15 * rand());
            const id = add(
              ox + radius * Math.cos(t),
              ring === 0
                ? Math.min(-r * 1.7, -1.345 - offset[1])
                : h * (ring === 1 ? 0.54 : 0.94),
              oz + radius * Math.sin(t) * 0.81,
              0.31 * light,
              0.38 * light,
              0.33 * light,
            );
            const next = m === 6 ? id - 6 : id + 1;
            if (ring) indices.push(id - 7, id, next, id - 7, next, next - 7);
            if (ring === 2 && m >= 2) indices.push(start + 14, id - 1, id);
          }
        }
      }
      ends.push(indices.length);
      if (rand() < 0.28) continue;
      for (let k = 0; k < 13; k++) {
        const t = k * 2.4 + rand(),
          dx = Math.cos(t),
          dz = Math.sin(t);
        const h = 0.28 + 0.5 * rand(),
          lean = 0.08 + 0.16 * rand();
        for (let m = 0; m <= 5; m++) {
          const f = m / 5,
            width = 0.031 * (1.03 - f * f);
          const wave = 0.047 * Math.sin(f * 7 + t) + f * 0.052;
          const length = 0.12 + f * lean;
          if (m === 0) offset = anchor(a + dx * length + wave, b + dz * length);
          for (const side of [-1, 1]) {
            const light = (0.24 + 0.76 * f) * (side > 0 ? 1 : 0.68);
            const id = add(
              a + dx * length + dz * width * side + wave,
              m === 0 ? -0.105 : f * h,
              b + dz * length - dx * width * side,
              0.25 * light,
              0.55 * light,
              0.27 * light,
            );
            if (m && side === 1)
              indices.push(id - 3, id - 1, id - 2, id - 2, id - 1, id);
          }
        }
      }
      ends.push(indices.length);
    }
}
