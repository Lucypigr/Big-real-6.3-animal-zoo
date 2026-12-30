import { x, z, type World } from "./world.ts";
import { center, soil } from "./terrain.ts";
import { sampleTree } from "./woodland.ts";
import type { marsh } from "./marsh.ts";
import type { coast } from "./coast.ts";
import type { Patch } from "./habitat.ts";

// Share the reed material, depth pass and occlusion groups. Keep traversable
// axes open. Plants are sampled locally so painting a neighbour never moves one.
export function undergrowth(
  w: World,
  mesh: ReturnType<typeof marsh>,
  shift: ReturnType<typeof coast>["shift"],
  patches: Patch[],
  distant: Map<number, number[]>,
) {
  const { positions, colors, indices, ends } = mesh;
  for (const [p, c] of w.land.entries()) {
    if (!c.bush) continue;
    const fern = c.bush === "山蕨",
      bloom = c.bush === "白花灌木";
    let stream = 20;
    const rand = () => sampleTree(w.expedition?.seed ?? 497, p, stream++);
    const start = Math.floor(rand() * 4);
    const hue = fern
      ? [0.31, 0.58, 0.17]
      : bloom
        ? [0.18, 0.43, 0.16]
        : [0.68, 0.65, 0.18];
    for (let clump = 0; clump < 2; clump++) {
      const corner = (start + clump * (1 + Math.floor(rand() * 3))) % 4;
      const [u, v] = shift(
        center(x(p)) + (corner & 1 ? 1 : -1) * (0.68 + 0.42 * rand()),
        center(z(p)) + (corner & 2 ? 1 : -1) * (0.68 + 0.42 * rand()),
      );
      const base = soil(w.land, u, v);
      const radius = (0.52 + rand() * 0.22) * (clump ? 0.78 : 1);
      patches.push({ u, v, r: radius * 1.42, tint: "24,54,21", opacity: 0.72 });
      const far: number[] = [];
      function point(
        a: number,
        b: number,
        d: number,
        rgb: number[],
        tone: number,
      ) {
        positions.push(u + radius * a, base + radius * b, v + radius * d);
        colors.push(rgb[0] * tone, rgb[1] * tone, rgb[2] * tone, 1);
        return positions.length / 3 - 1;
      }
      // Creased ovate leaves with lighter midrib and curved tips.
      function leaf(
        a: number,
        h: number,
        b: number,
        angle: number,
        length: number,
        width: number,
        lift: number,
        rgb: number[],
        light: number,
        visible: boolean,
      ) {
        const dx = Math.cos(angle),
          dz = Math.sin(angle);
        const m = a + dx * length * 0.48,
          n = b + dz * length * 0.48,
          y = h + lift * 0.68;
        const k = point(a, h, b, rgb, light * 0.53);
        point(m - dz * width, y, n + dx * width, rgb, light * 0.8);
        point(m, y + width * 0.52, n, rgb, light * 1.21);
        point(m + dz * width, y, n - dx * width, rgb, light * 0.94);
        point(a + dx * length, h + lift, b + dz * length, rgb, light);
        indices.push(
          k,
          k + 1,
          k + 2,
          k,
          k + 2,
          k + 3,
          k + 1,
          k + 4,
          k + 2,
          k + 2,
          k + 4,
          k + 3,
        );
        if (visible) far.push(k, k + 1, k + 4, k, k + 4, k + 3);
      }
      const phase = rand() * Math.PI * 2;
      for (let j = 0; j < 9; j++) {
        const angle = phase + j * 2.39996;
        const dx = Math.cos(angle),
          dz = Math.sin(angle);
        const spread = (0.97 - j * 0.075) * (0.85 + 0.2 * rand());
        const high = (fern ? 0.4 : 0.66) + j * 0.073 + rand() * 0.21;
        const light = 0.87 + rand() * 0.48;
        const top = (t: number) =>
          -0.07 + high * t + (fern ? 0.96 : 0.39) * t * (1 - t);
        let prev = -1;
        for (let level = 0; level <= 5; level++) {
          const t = level / 5,
            a = dx * spread * t,
            b = dz * spread * t,
            h = top(t);
          const r = (fern ? 0.014 : 0.029) * (1 - 0.76 * t);
          const k = point(a - dz * r, h, b + dx * r, [0.39, 0.32, 0.12], 0.91);
          point(a + dz * r, h, b - dx * r, [0.42, 0.48, 0.18], 1);
          if (prev >= 0) indices.push(prev, prev + 1, k, k, k - 1, k + 1);
          prev = k;
          if (!level) continue;
          for (const sign of [-1, 1]) {
            const length = fern ? 0.39 * (1 - t * 0.63) : 0.37 + rand() * 0.17;
            leaf(
              a,
              h,
              b,
              angle + sign * (fern ? 1.18 : 1.01 + rand() * 0.83),
              length,
              length * (fern ? 0.27 : 0.49),
              fern ? 0.055 : 0.13 + rand() * 0.14,
              hue,
              light * (0.65 + t * 0.42),
              level !== 2,
            );
          }
        }
        leaf(
          dx * spread,
          top(1),
          dz * spread,
          angle,
          0.23,
          0.088,
          fern ? -0.056 : 0.18,
          hue,
          light,
          true,
        );
        if (bloom && j % 2 === 0) {
          for (let l = 0; l < 5; l++)
            leaf(
              dx * spread,
              top(1) + 0.03,
              dz * spread,
              angle + l * 1.25664,
              0.138,
              0.067,
              0.075,
              [1, 0.94, 0.72],
              1.19,
              true,
            );
        }
      }
      distant.set(ends.length, far);
      ends.push(indices.length);
    }
  }
}
