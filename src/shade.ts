import type { World } from "./world.ts";
import { near } from "./board.ts";
import { naturalTree } from "./woodland.ts";
import { underBridge } from "./treetop.ts";
import { catalog } from "./fauna.ts";
import type { skyAt } from "./climate.ts";

type Animal = World["animals"][number];
export const shadeLayer = "林蔭避暑";
export function groundAnimal(a: Animal) {
  return catalog[a.species].domain === "陸地" && !a.climb;
}
export function sunnyHeat(
  w: World,
  sky: ReturnType<typeof skyAt> | undefined,
  wave: boolean,
) {
  return (
    !!sky &&
    (wave || sky.temp >= 30) &&
    sky.light === "白晝" &&
    !w.rainUntil &&
    sky.weather !== "暴雨" &&
    sky.weather !== "陣雨" &&
    sky.weather !== "降雪"
  );
}
function crown(w: World, p: number) {
  const c = w.land[p];
  if (c.type === "林木") return c.wood === "針葉" ? 0.65 : 1;
  if (w.canopy?.sites[p] || (w.treetop && underBridge(w, p))) return 0;
  return naturalTree(w, p)?.scale ?? 0;
}
// Relative shade on one ground cell, not a measurement of air temperature.
// Adjacent tree crowns overlap. No RNG, saved map or camera state involved.
export function shadeAt(w: World, p: number) {
  const cell = w.land[p];
  if (cell.type !== "草地" || cell.wingOf !== undefined) return 0;
  let cover = 0.7 * crown(w, p);
  for (const n of near(p, w)) {
    const rise = w.land[n].h - cell.h;
    if (Math.abs(rise) <= 1) cover += crown(w, n) * (rise < 0 ? 0.16 : 0.34);
  }
  return Math.min(1, cover);
}
export const shadeRelief = (cover: number) => 0.5 * cover;

// Reuse the original patrol draw, keeping unshaded exits possible.
export function shadeStep(w: World, pool: number[], roll: number) {
  const weights = pool.map((p) => 1 + 3 * shadeAt(w, p));
  let cursor = roll * weights.reduce((sum, n) => sum + n, 0);
  for (let i = 0; i < weights.length; i++) {
    cursor -= weights[i];
    if (cursor < 0) return pool[i];
  }
  return pool[pool.length - 1];
}
