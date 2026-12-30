import { shiftTile } from "./board.ts";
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
  const edge = near(p, w).some(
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
          shiftTile(p, Math.round((dx * k) / steps), Math.round((dz * k) / steps)),
        );
    }
  });
  return gaps;
}

// Reproduce the legacy per-cell grass seed, without consulting neighbours,
// habitat membership, breeches or the simulation RNG. A removed tree is a
// persistent exception, so rebuilding back to grass cannot respawn it.
export function nativeOak(p:number) {
  let seed=(Math.imul(7919,p)+321)>>>0;
  seed=(Math.imul(seed,129736385)+1378274160)>>>0;
  const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  if (!(((x(p)<3 || x(p)>11 || z(p)>11) && next()<(p<225?.22:.055+.045*Math.cos(x(p)*.7+z(p)*.43))) || p===153 || p===79)) return;
  return {scale:.64+next()*.59,yaw:next()*6};
}
export function naturalTree(w:World,p:number) {
  const c=w.land[p];
  if(c?.wingOf!==undefined||c?.type!=="草地" || c.clearedOak)return;
  return nativeOak(p);
}
export function treeLoss(w:World,next:World) {
  return w.land.flatMap((c,p)=>{
    const after=next.land[p];
    if(c.type==="林木" && (after.type!=="林木"||c.wood!==after.wood))return [p];
    if(naturalTree(w,p) && (!naturalTree(next,p)||next.enrichment?.[p]&&!w.enrichment?.[p]))return [p];
    return [];
  });
}
