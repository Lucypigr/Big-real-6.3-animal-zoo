import { N, near, x, z, visibleAnimals, type World } from "./world.ts";
import { canopyCell } from "./climb.ts";

export const formations = ["混合林", "針葉林", "闊葉林", "濱岸林"] as const;
export type Wood = "針葉" | "闊葉";
export type Planting = {
  formation?: (typeof formations)[number];
  density?: 1 | 2 | 3;
  pattern?: number;
  protectViews?: boolean;
};
export const isWood = (v: unknown): v is Wood => v === "針葉" || v === "闊葉";
export function validPlanting(b: Planting) {
  const pattern = b.pattern ?? 0;
  return (
    formations.includes(b.formation ?? "混合林") &&
    [1, 2, 3].includes(b.density ?? 2) &&
    Number.isSafeInteger(pattern) &&
    pattern >= 0 &&
    pattern <= 99 &&
    (b.protectViews === undefined || typeof b.protectViews === "boolean")
  );
}
// Use local samples so changing the selection cannot reshuffle the overlap
// or advance the park's simulation RNG.
export function sampleTree(seed: number, p: number, stream: number) {
  let value =
    seed ^ Math.imul(p + 1, 0x9e3779b1) ^ Math.imul(stream + 1, 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}
export function planting(w: World, p: number, b: Planting): Wood | undefined {
  const c = w.land[p];
  if (c.type !== "草地" || w.enrichment?.[p]) return;
  const edge = near(p).some(
    (i) => w.land[i].type === "池塘" && Math.abs(w.land[i].h - c.h) <= 1,
  );
  if (b.formation === "濱岸林" && !edge) return;
  const seed = (w.expedition?.seed ?? 497) ^ Math.imul(b.pattern ?? 0, 7919);
  const patch =
    Math.sin(x(p) * 0.97 + sampleTree(seed, 0, 1) * 6.28) +
    Math.cos(z(p) * 1.13 + sampleTree(seed, 0, 2) * 6.28);
  if (
    sampleTree(seed, p, 3) >
    [0, 0.25, 0.49, 0.74][b.density ?? 2] + 0.11 * patch
  )
    return;
  if (b.formation === "針葉林") return "針葉";
  if (b.formation === "闊葉林" || b.formation === "濱岸林") return "闊葉";
  return sampleTree(seed, p, 4) <
    0.48 + c.h * 0.12 - (edge ? 0.34 : 0) + patch * 0.12
    ? "針葉"
    : "闊葉";
}
// Protect current sight lines only. A later move can change visibility.
export function viewingGaps(w: World) {
  const gaps = new Set<number>();
  w.land.forEach((c, p) => {
    if (c.type !== "觀景臺") return;
    for (const animal of visibleAnimals(w, p)) {
      const target = canopyCell(animal),
        dx = x(target) - x(p),
        dz = z(target) - z(p);
      const steps = Math.max(Math.abs(dx), Math.abs(dz));
      for (let k = 1; k < steps; k++)
        gaps.add(
          p + Math.round((dx * k) / steps) + N * Math.round((dz * k) / steps),
        );
    }
  });
  return gaps;
}
