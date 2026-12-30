import { center, soil } from "./terrain.ts";
import { sampleTree } from "./woodland.ts";
import { x, z, type World } from "./world.ts";

export type CrownSite = {
  position: { x: number; z: number };
  scaling: { y: number };
};
export const flight = 46;
export function leafSeason(region: number, time: number, snow: number) {
  const phase = time % 7200;
  if (
    region === 2 ||
    region === 6 ||
    phase < 3600 ||
    phase >= 6750 ||
    snow >= 150
  )
    return;
  const decay = Math.min(1, (6750 - phase) / 1450, 1 - snow / 150);
  return { elapsed: phase - 3600, limit: Math.min(phase - 3600, 1650 * decay) };
}

// Per-tree streams stay stable across redraws. The landing footprint remains
// inside its own tile, including for off-centre planted trees.
export function leafSites(w: World, trees: ReadonlyMap<number, CrownSite>) {
  const leaves = [];
  for (const [tile, tree] of trees) {
    if (w.land[tile].wood === "針葉") continue;
    const seed = w.expedition?.seed ?? 497;
    for (let n = 0; n < 28; n++) {
      const rand = (i: number) => sampleTree(seed, tile, 100 + n * 10 + i);
      const yaw = rand(0) * Math.PI * 2,
        distance = 0.24 + Math.sqrt(rand(1)) * 0.82;
      const u =
        center(x(tile)) + tree.position.x * 0.64 + Math.cos(yaw) * distance;
      const v =
        center(z(tile)) + tree.position.z * 0.64 + Math.sin(yaw) * distance;
      const start = (n + rand(2)) * 56;
      leaves.push({
        tile,
        u,
        v,
        start,
        yaw: yaw + rand(3) * 3,
        span: 0.076 + 0.049 * rand(4),
        height: (3.05 + rand(5) * 1.5) * tree.scaling.y,
        amber: rand(6),
      });
    }
  }
  return leaves.sort((a, b) => a.start - b.start);
}
type Leaf = ReturnType<typeof leafSites>[number];
// Fold along the midrib and keep the blade tips on the engraved terrain.
const shape = [
  [0, 0],
  [-1, 0],
  [-0.35, -0.51],
  [0.47, -0.42],
  [1, 0],
  [0.47, 0.42],
  [-0.35, 0.51],
];
export const stride = shape.length * 3;
export const triangles = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 1];
export function blade(
  land: World["land"],
  leaf: Leaf,
  elapsed: number,
  wind: number,
  out: Float32Array,
  i: number,
) {
  const t = Math.max(0, 1 - (elapsed - leaf.start) / flight);
  const { span, yaw, height, u, v } = leaf;
  const air = Math.sin(Math.PI * t);
  const flutter = Math.sin(22 * t + yaw);
  const angle = yaw + t * 5 + air * flutter;
  const dx = Math.cos(angle) * span,
    dz = Math.sin(angle) * span;
  const roll = air * flutter * 1.25;
  const lift = t * height + 0.08 * air * Math.sin(t * 15);
  const a = u - 0.46 * t + air * flutter * (0.11 + 0.014 * wind);
  const b = v + air * 0.27 * Math.cos(t * 11 + yaw);
  const ground = soil(land, u, v);
  for (const [along, across] of shape) {
    const xx = a + along * dx - across * dz * Math.cos(roll);
    const zz = b + along * dz + across * dx * Math.cos(roll);
    const y = t > 0.1 ? ground : soil(land, xx, zz);
    out[i++] = xx;
    out[i++] =
      y +
      0.014 +
      lift +
      span *
        (Math.abs(across) * 0.28 +
          across * Math.sin(roll) +
          along * along * 0.11);
    out[i++] = zz;
  }
}
