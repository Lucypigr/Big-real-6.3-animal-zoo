import { width as sideOf, tileAt } from "./board.ts";
import { ease } from "./motion.ts";
import { center, step } from "./terrain.ts";
import { N, type World } from "./world.ts";
import type { inlet } from "./bank.ts";

type Margins = Map<number, ReturnType<typeof inlet>>;
type Surface = { height: number; weight: number };
// All water effects sample the connected bank, including a lowered lip.
// Leave clearance for the warped shoreline, not just the square plot edge.
export function openWater(
  land: World["land"],
  margins: Margins,
  x: number,
  z: number,
): Surface | undefined {
  const col = Math.round((x - center(0)) / 3),
    row = Math.round((z - center(0)) / 3);
  if (col < 0 || col >= sideOf(land) || row < 0 || row >= sideOf(land)) return;
  const p = tileAt(col,row);
  const t = margins.get(p)?.(x - center(col), z - center(row));
  if (!t || t.rim || t.margin <= 0.26 || t.height >= t.water) return;
  return {
    height: land[p].h * step + t.water,
    weight: ease((t.margin - 0.26) / 0.33),
  };
}
// Use the actual distance to the waterline. Food poses stop the body short
// of the goal centre, so normalised path progress alone can lift it too early.
export function wetProgress(
  start: boolean,
  end: boolean,
  distanceToWetCenter: number,
) {
  const wet = Math.max(0, Math.min(1, 1 - distanceToWetCenter / 3));
  return end ? wet : start ? 1 - wet : 0;
}
const steps = 16;
export const wakeVertices = 4 * (steps + 1) * 2;
export function wakeIndices() {
  const indices = [];
  for (let band = 0; band < 4; band++)
    for (let i = 0; i < steps; i++) {
      const a = 2 * (band * (steps + 1) + i);
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  return indices;
}
// Two tapered wavefronts per flank, emitted at the shoulder and widened
// downstream. The simulation clock freezes all ripple phases on pause.
export function bowWave(
  land: World["land"],
  margins: Margins,
  x: number,
  y: number,
  z: number,
  yaw: number,
  size: number,
  time: number,
  positions: Float32Array,
  colors: Float32Array,
) {
  const dx = -Math.cos(yaw),
    dz = Math.sin(yaw);
  let n = 0,
    visible = false;
  for (const side of [-1, 1])
    for (let band = 0; band < 2; band++) {
      for (let j = 0; j <= steps; j++) {
        const t = j / steps,
          phase = 12 * t - time * 0.41 + band + side;
        const along = 1.38 - 2.73 * t + 0.048 * Math.cos(phase);
        const spread =
          0.155 +
          0.54 * Math.sqrt(t) +
          0.18 * t +
          band * (0.08 + 0.11 * t) +
          0.039 * Math.sin(phase);
        for (const edge of [-1, 1]) {
          const across =
            side * (spread + edge * (0.026 + 0.015 * Math.sin(phase + 1)));
          const a = x + size * (along * dx - across * dz),
            b = z + size * (along * dz + across * dx);
          const surface = openWater(land, margins, a, b);
          const alpha = surface
            ? surface.weight *
              ease((surface.height - y - 0.06 * size) / (0.19 * size)) *
              Math.sin(Math.PI * t) *
              (0.54 + 0.21 * Math.sin(phase)) *
              (band ? 0.53 : 1)
            : 0;
          visible ||= alpha > 0.01;
          positions[n * 3] = a;
          positions[n * 3 + 1] = (surface?.height ?? y) + 0.014;
          positions[n * 3 + 2] = b;
          colors[n * 4 + 3] = alpha;
          n++;
        }
      }
    }
  return visible;
}

// Shoreline mouths lie close to the tile centre lines. Interpolate the
// displaced ground triangles, including the short downslope at each bank.
// Search the nearest triangle pair first; a warped seam can shift the bin.
export function waterSheet(
  vertices: ArrayLike<number>,
  indices: ArrayLike<number>,
  base: number,
) {
  const n = 12;
  return (x: number, z: number) => {
    const col = Math.max(0, Math.min(n - 1, Math.floor((x + 1.5) * 4)));
    const row = Math.max(0, Math.min(n - 1, Math.floor((1.5 - z) * 4)));
    for (let ring = 0; ring <= 1; ring++) {
      for (
        let i = Math.max(0, row - ring);
        i <= Math.min(n - 1, row + ring);
        i++
      )
        for (
          let j = Math.max(0, col - ring);
          j <= Math.min(n - 1, col + ring);
          j++
        ) {
          if (ring && i === row && j === col) continue;
          for (let k = 0; k < 2; k++) {
            const t = (i * n + j) * 6 + k * 3,
              a = indices[t] * 3,
              b = indices[t + 1] * 3,
              c = indices[t + 2] * 3;
            const u = vertices[b] - vertices[a],
              v = vertices[b + 2] - vertices[a + 2],
              s = vertices[c] - vertices[a],
              r = vertices[c + 2] - vertices[a + 2];
            const det = u * r - v * s;
            if (Math.abs(det) < 1e-9) continue;
            const dx = x - vertices[a],
              dz = z - vertices[a + 2],
              f = (dx * r - dz * s) / det,
              g = (dz * u - dx * v) / det;
            if (f >= -1e-6 && g >= -1e-6 && f + g <= 1.000001)
              return (
                base +
                vertices[a + 1] * (1 - f - g) +
                vertices[b + 1] * f +
                vertices[c + 1] * g
              );
          }
        }
    }
  };
}

export function contactPulse(
  gap: number,
  margin: number,
  phase: number,
  span: number,
) {
  if (gap >= 0.025 || margin < 0.047) return;
  const pulse = phase - Math.floor(phase);
  const diameter = Math.min(margin * 1.76, span * (0.32 + 0.62 * pulse));
  const opacity =
    0.87 * ease((0.025 - gap) / 0.029) * Math.sin(Math.PI * pulse);
  if (opacity <= 0.01) return;
  return { diameter, opacity };
}
