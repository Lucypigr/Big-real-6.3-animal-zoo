import { nursery } from "./growth.ts";
import { catalog, keeperSpeed, type Species } from "./world.ts";
import type { Escort } from "./transfer.ts";

// Sizes follow the same independent-feeding stage used by the animal meshes.
export function vehicle(n: Species) {
  const c = catalog[n],
    length = c.length * nursery[n].size;
  if (c.domain === "水生") return "水槽車";
  if (length > 1.85) return "長軸車";
  if (length > 0.65 || c.domain === "飛行" || n === "亞洲黑熊")
    return "通風籠車";
  return "提箱";
}
export const handover = { 提箱: 20, 通風籠車: 30, 水槽車: 40, 長軸車: 50 };
export type Vehicle = keyof typeof handover;
// Saves from 0.2.56 finish the original dispatch with the original timings.
export function equipment(e: Escort): Vehicle {
  return e.cargo ? vehicle(e.cargo) : "提箱";
}
export function escortPace(e: Escort) {
  const v = equipment(e);
  return v === "提箱"
    ? keeperSpeed
    : e.delivered
      ? 0.05
      : v === "長軸車"
        ? 0.032
        : v === "水槽車"
          ? 0.04
          : 0.05;
}
