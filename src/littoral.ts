import { center, step } from "./terrain.ts";
import { near, x, z, type World } from "./world.ts";
import { inlet } from "./bank.ts";
import type { marsh } from "./marsh.ts";

// Sample the same 25 cm perimeter stations as the bank. Work before the
// common coastline warp so a stone and its contact point move together.
export function littoral(land: World["land"], mesh: ReturnType<typeof marsh>) {
  const { positions, indices, colors, ends } = mesh;
  const distant = new Map<number, number[]>(),
    roots = [];
  function vert(a: number, y: number, b: number, c: number[], light: number) {
    positions.push(a, y, b);
    colors.push(c[0] * light, c[1] * light, c[2] * light, 1);
    return positions.length / 3 - 1;
  }
  for (const [p, cell] of land.entries()) {
    if (cell.type !== "池塘") continue;
    const sample = inlet(land, p),
      h = cell.h * step;
    for (const q of near(p, land)) {
      if (land[q].h !== cell.h || !["草地", "圍欄"].includes(land[q].type))
        continue;
      const dx = x(q) - x(p),
        dz = z(q) - z(p);
      let state = Math.imul(229 * p + q + 1, 2654435761);
      const random = () =>
        (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
      for (const side of [-1, 1]) {
        const far: number[] = [],
          start = indices.length;
        const foliage = random() > 0.32;
        for (let k = 3; k <= 5; k++) {
          const offset = (side * k) / 4,
            u = 1.5 * dx - offset * dz,
            v = 1.5 * dz + offset * dx;
          const site = sample(u, v);
          if (site.access || site.toe || site.height !== 0) continue;
          const a = center(x(p)) + u,
            b = center(z(p)) + v;
          roots.push({ p, q, u, v });
          const r = 0.09 + random() * 0.125,
            tone = 0.55 + random() * 0.65;
          const stone = [0.49, 0.45, 0.32];
          const peak = vert(
            a + 0.13 * r,
            h + r * (0.23 + random() * 0.37),
            b,
            stone,
            tone,
          );
          for (let i = 0; i < 7; i++) {
            const theta = (i * Math.PI * 2) / 7,
              span = r * (0.72 + 0.4 * random());
            const along = Math.cos(theta) * span,
              across = Math.sin(theta) * span * 0.79;
            const id = vert(
              a + dx * across - dz * along,
              h - 0.02,
              b + dz * across + dx * along,
              stone,
              tone * (0.38 + random() * 0.36),
            );
            indices.push(peak, id, i === 6 ? peak + 1 : id + 1);
          }
          if (!foliage || k === 4) continue;
          const height = 0.14 + random() * 0.21;
          for (let j = 0; j < 12; j++) {
            const phi = j * 2.4 + random() * 0.64,
              s = Math.sin(phi),
              c = Math.cos(phi);
            const lean = 0.07 + random() * 0.18,
              length =
                height * (1.35 - (0.85 * lean) / 0.25) * (0.7 + 0.5 * random());
            const shade = [
              0.36 + 0.19 * random(),
              0.54 + 0.17 * random(),
              0.15,
            ];
            const root = vert(
              a + 0.04 * c,
              h - 0.025,
              b + 0.04 * s,
              shade,
              0.27,
            );
            for (const sign of [-1, 1])
              vert(
                a + 0.39 * lean * c + 0.015 * sign * s,
                h + length * 0.59,
                b + 0.39 * lean * s - 0.015 * sign * c,
                shade,
                sign === 1 ? 0.83 : 0.55,
              );
            vert(a + lean * c, h + length, b + lean * s, shade, 1.2);
            indices.push(
              root,
              root + 1,
              root + 2,
              root + 2,
              root + 1,
              root + 3,
            );
            if (j % 4 === 0) far.push(root, root + 1, root + 3);
          }
        }
        if (indices.length > start) {
          distant.set(ends.length, far);
          ends.push(indices.length);
        }
      }
    }
  }
  return { distant, roots };
}
