import type { World } from "./world.ts";
import type { RideLine } from "./transport.ts";
import type { CableLine } from "./cable.ts";
import { evacuating } from "./safety.ts";
import { weatherHold } from "./hazards.ts";

export type Vehicle = "接駁" | "纜車";
type Line = RideLine | CableLine;
// A permit applies only to a current boarding cycle. Half units preserve
// integer track positions, guest paths and the exact fractional clock on load.
export type Driver = { slow: boolean; permit?: true; half?: true };
export const moving = (l: Line) => l.mode === "行駛" || l.mode === "運行";
export const parked = (l: Line) => l.mode === "候車" || l.mode === "停靠";
export const demand = (l: Line) =>
  l.queue.reduce((n, q) => n + q.length, 0) +
  ("track" in l && l.stops ? l.onboard.length : 0);
export const lineOf = (w: World, id: Vehicle) =>
  id === "接駁" ? w.transport?.line : w.cable?.line;
export type Command = "手動" | "自動" | "放行" | "慢行" | "標準";
export function drive(w: World, id: Vehicle, cmd: Command) {
  const l = lineOf(w, id);
  if (!l) return "尚未建線";
  if (cmd === "自動") {
    delete l.driver;
    return "";
  }
  if (evacuating(w) || weatherHold(w)) return "警報期間由安全系統接管";
  if (!parked(l) && !moving(l))
    return l.mode === "折返" ? "安全折返中" : "請先恢復營運";
  if (cmd === "手動") {
    l.driver ??= { slow: false };
    return "";
  }
  if (!l.driver) return "請先切換手動";
  if (cmd === "放行") {
    if (!parked(l) || !demand(l)) return "需在站內有候車需求才能放行";
    if (l.driver.permit) return "已授權本班";
    l.driver.permit = true;
  } else if (cmd === "慢行" || cmd === "標準") l.driver.slow = cmd === "慢行";
  else return "無效駕駛指令";
  return "";
}
export function validDriver(l: Line) {
  const d = l.driver;
  return (
    d === undefined ||
    !!(
      d &&
      typeof d === "object" &&
      !Array.isArray(d) &&
      Object.keys(d).every((k) => ["slow", "permit", "half"].includes(k)) &&
      typeof d.slow === "boolean" &&
      (moving(l) || parked(l)) &&
      (d.permit === undefined ||
        (d.permit === true && parked(l) && demand(l))) &&
      (d.half === undefined || (d.half === true && moving(l)))
    )
  );
}
export function authorized(l: Line) {
  if (!l.driver) return true;
  if (!l.driver.permit) return false;
  delete l.driver.permit;
  return true;
}
export function travelStep(l: Line) {
  const d = l.driver;
  if (d?.half) {
    delete d.half;
    return true;
  }
  if (!d?.slow) return true;
  d.half = true;
  return false;
}
export function travelPhase(l: Line, f: number, weatherDelay = false) {
  const d = l.driver;
  if (weatherDelay) return d?.half ? 0.5 : 0;
  return d?.half ? (1 + f) / 2 : d?.slow ? f / 2 : f;
}
export const travelTime = (l: Line, n: number) => n * (l.driver?.slow ? 2 : 1);
