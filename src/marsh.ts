import { shallows } from "./shallows.ts";
import { inlet } from "./bank.ts";
import { center, step } from "./terrain.ts";
import { x, z, type World } from "./world.ts";

// One opaque, double-sided batch. Use local seeds so a change on one
// shoreline never rearranges the other ponds in a saved park.
export function marsh(land: World["land"]) {
  const ends: number[] = [];
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  function point(
    a: number,
    y: number,
    b: number,
    r: number,
    g: number,
    blue: number,
  ) {
    positions.push(a, y, b);
    colors.push(r, g, blue, 1);
    return positions.length / 3 - 1;
  }
  land.forEach((cell, p) => {
    if (cell.type !== "池塘") return;
    shallows(land, p, { positions, indices, colors, ends });
    const sample = inlet(land, p),
      cx = center(x(p)),
      cz = center(z(p)),
      level = cell.h * step;
    let state = (Math.imul(104729, p) + 32717) >>> 0;
    const rand = () =>
      (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const u = i * (1 + Math.round(rand()) * 0.25),
          v = j * (1 + Math.round(rand()) * 0.25);
        const site = sample(u, v);
        if (
          site.d > 0.51 ||
          site.access ||
          site.rim > 0 ||
          site.height < -0.22 ||
          rand() < 0.16
        )
          continue;
        const a = cx + u,
          b = cz + v,
          base = level + site.height - 0.075;
        const size = 0.32 + rand() * 0.47;
        for (let l = 0; l < 22; l++) {
          const angle = l * 2.4 + rand() * 0.38,
            dx = Math.cos(angle),
            dz = Math.sin(angle);
          const length = size * (0.34 + rand() * 0.87),
            lean = (1.15 - (length / size) * 0.55) * (0.26 + rand() * 0.29);
          const width = 0.012 + rand() * 0.024,
            r = rand() * 0.17;
          const a0 = a + dx * rand() * 0.21,
            b0 = b + dz * rand() * 0.21;
          for (let k = 0; k < 4; k++) {
            const t = k / 3,
              spread = lean * t * t,
              w = width * (1.02 - t * t);
            const y = base + length * (t * 1.55 - 0.57 * t * t) - 0.28 * spread;
            for (const side of [-1, 1]) {
              const f = (0.24 + 0.76 * t) * (side === 1 ? 1 : 0.84);
              point(
                a0 + dx * spread + side * w * dz,
                y,
                b0 + dz * spread - side * w * dx,
                (0.23 + r + 0.23 * t) * f,
                (0.47 + r + 0.18 * t) * f,
                (0.095 + 0.09 * t) * f,
              );
            }
            const n = positions.length / 3;
            if (k) indices.push(n - 4, n - 2, n - 3, n - 3, n - 2, n - 1);
          }
        }
        // Cattail inflorescences taper at both ends, sharing the stem's slight lean.
        if (size > 0.59)
          for (let c = 0; c < 3; c++) {
            const tx = a + rand() * 0.28 - 0.14,
              tz = b + rand() * 0.28 - 0.14;
            const height = size * (1 + rand() * 0.44),
              slope = rand() * 0.22 - 0.11;
            let ring = 0;
            for (const [t, r, gold] of [
              [0, 0.009, 0],
              [0.77, 0.009, 0],
              [0.79, 0.025, 1],
              [0.97, 0.024, 1],
              [1, 0.005, 1],
            ]) {
              for (let h = 0; h < 5; h++) {
                const angle = h * Math.PI * 0.4;
                point(
                  tx + t * slope + Math.cos(angle) * r,
                  base + height * t,
                  tz + r * Math.sin(angle),
                  gold ? 0.4 : 0.34,
                  gold ? 0.18 : 0.45,
                  gold ? 0.062 : 0.1,
                );
              }
              const n = positions.length / 3 - 5;
              if (ring++)
                for (let h = 0; h < 5; h++) {
                  const left = n + h,
                    right = n + ((h + 1) % 5);
                  indices.push(
                    left - 5,
                    left,
                    right,
                    right,
                    right - 5,
                    left - 5,
                  );
                }
            }
          }
        ends.push(indices.length);
        // A few floating pads on sheltered shallows. Keep the centre lanes
        // and the mouth of each feeding station clear.
        if (rand() > 0.54) continue;
        for (let k = 0; k < 5; k++) {
          const du = i * (0.54 + rand() * 0.57),
            dv = j * (0.54 + rand() * 0.57),
            water = sample(du, dv);
          if (
            water.access ||
            water.margin < 0.47 ||
            water.toe > 0 ||
            water.height > 0
          )
            continue;
          const ox = cx + du,
            oz = cz + dv,
            rotation = rand() * 6.28,
            R = 0.086 + rand() * 0.124;
          const y = level + 0.055 + 0.003 * k;
          const n = point(ox, y, oz, 0.14, 0.31, 0.094);
          for (let q = 0; q <= 14; q++) {
            const angle = rotation + q * 0.42;
            const tone = 0.78 + 0.22 * rand();
            point(
              ox + Math.cos(angle) * R,
              y + 0.012 + rand() * 0.008,
              oz + Math.sin(angle) * R * 0.88,
              0.38 * tone,
              0.61 * tone,
              0.15 * tone,
            );
            if (q) indices.push(n, n + q, n + q + 1);
          }
        }
        if (indices.length !== ends.at(-1)) ends.push(indices.length);
      }
  });
  return { positions, colors, indices, ends };
}
