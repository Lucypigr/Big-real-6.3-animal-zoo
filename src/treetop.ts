import { x as gridX, z as gridZ, shiftTile as gridMove } from "./board.ts";
import {nativeOak} from "./woodland.ts";
import { N, type World } from "./world.ts";
import {
  canClimb,
  canopyAt,
  canopyPrices,
  platformHeight,
} from "./climbingFrame.ts";
import { inUse } from "./flight.ts";
import { safetyLock } from "./safety.ts";
import { inUse as servicing } from "./personnel.ts";
import { construction } from "./journal.ts";
import { allocate, openLedger } from "./finance.ts";

export const bridgeLife = 18,
  landing = 1.25,
  deckX = -0.83;
export type Walkway = {
  from: number;
  to: number;
  open: boolean;
  uses: number;
  serviced: number;
};
export type Treetop = {
  version: 1;
  lines: Walkway[];
  short: number;
  long: number;
  repairs: number;
};
export type Job = "搭建" | "停用" | "啟用" | "維護" | "拆除";
const gap = (a: number, b: number) => gridX(a)===gridX(b)?Math.abs(gridZ(a)-gridZ(b)):Infinity;
export const price = (a: number, b: number, op: Job = "搭建") =>
  op === "搭建"
    ? 100 * (gap(a, b) - 1)
    : op === "維護"
      ? 30
      : op === "拆除"
        ? 10
        : 0;
export const bridgeRemaining = (l: Walkway) => bridgeLife - l.uses + l.serviced;
export const sag = (t: number) => -0.48 * t * (1 - t);
export function bridgeY(from: number, to: number, t: number) {
  const d = gap(from, to) * 3;
  return (
    platformHeight +
    sag(Math.min(1, Math.max(0, (d * t - landing) / (d - 2 * landing))))
  );
}
export function bridgeAt(w: World, from: number, to: number) {
  return w.treetop?.lines.find(
    (l) => l.from === Math.min(from, to) && l.to === Math.max(from, to),
  );
}
export function underBridge(w: World, p: number) {
  return w.treetop?.lines.find(
    (l) => gridX(p)===gridX(l.from)&&gridZ(p)>gridZ(l.from)&&gridZ(p)<gridZ(l.to),
  );
}
export function linked(w: World, p: number) {
  return !!w.treetop?.lines.some((l) => l.from === p || l.to === p);
}
export function bridgesFrom(w: World, p: number): number[] {
  if (!w.treetop || !canClimb(w, p)) return [];
  const out: number[] = [];
  for (const l of w.treetop.lines) {
    if (!l.open || !bridgeRemaining(l)) continue;
    const q = l.from === p ? l.to : l.to === p ? l.from : undefined;
    if (q !== undefined && canClimb(w, q)) out.push(q);
  }
  return out;
}
export function wearBridge(w: World, from: number, to: number) {
  const l = bridgeAt(w, from, to);
  if (l?.open && bridgeRemaining(l) > 0) l.uses++;
}
export function buildBridge(w: World, from: number, to: number) {
  return changeBridge(w, from, to, "搭建");
}
function validEnds(w: World, a: number, b: number) {
  return (
    Number.isSafeInteger(a) &&
    Number.isSafeInteger(b) &&
    [2, 3].includes(gap(a, b)) &&
    !!canopyAt(w, a) &&
    !!canopyAt(w, b) &&
    w.land[a]?.type === "草地" &&
    w.land[b]?.type === "草地" &&
    w.land[a].h === w.land[b].h
  );
}
function points(a: number, b: number) {
  return Array.from(
    { length: gap(a, b) + 1 },
    (_, i) => gridMove(Math.min(a,b),0,i),
  );
}
function clear(w: World, a: number, p: number) {
  return (
    w.land[p]?.type === "草地" &&
    w.land[p].h === w.land[a].h &&
    !canopyAt(w, p) &&
    !w.enrichment?.[p]
  );
}
export const crossing = (w: World, p: number) =>
  w.animals.some((a) => a.climb?.cross?.to === p || a.climb?.site === p);
export function changeBridge(w: World, a: number, b: number, op: Job) {
  if (
    !["搭建", "停用", "啟用", "維護", "拆除"].includes(op) ||
    !validEnds(w, a, b)
  )
    return "限同高、同列南北相隔 2 或 3 格的兩座攀爬架";
  const l = bridgeAt(w, a, b),
    physical = op !== "停用" && op !== "啟用",
    tiles = points(a, b);
  if (op === "搭建") {
    if (l) return "兩端已有棧道";
    if (tiles.slice(1, -1).some((p) => !clear(w, a, p) || underBridge(w, p)))
      return "中間需同高空草地，不可跨越水域、圍欄、棧道或富化設施";
  } else {
    if (!l) return "找不到這段棧道";
    if (op === "維護" && l.serviced === l.uses) return "目前無需維護";
    if (op === "啟用" && !bridgeRemaining(l)) return "請先維護棧道";
    if ((op === "停用" && !l.open) || (op === "啟用" && l.open))
      return "狀態未變更";
  }
  if (crossing(w, a) || crossing(w, b)) return "動物正使用棧道或兩端攀爬架";
  if (w.watch?.incident) return "請先完成現場救援";
  if (
    physical &&
    tiles.some(
      (p) =>
        w.animals.some((g) => inUse(g, p) || g.path.includes(p)) ||
        w.keeper?.p === p ||
        w.keeper?.path.includes(p) ||
        w.vet?.staff.p === p ||
        w.vet?.staff.path.includes(p) ||
        (w.personnel && servicing(w, p)) ||
        (w.watch && safetyLock(w, p)),
    )
  )
    return "動物或員工將通過，請稍候";
  const cost = price(a, b, op);
  if (cost && w.cash < cost) return "資金不足";
  if (!physical) {
    l!.open = op === "啟用";
    return "";
  }
  openLedger(w);
  const t = (w.treetop ??= {
    version: 1,
    lines: [],
    short: 0,
    long: 0,
    repairs: 0,
  });
  if (op === "搭建") {
    for(const p of tiles) if(nativeOak(p))w.land[p].clearedOak=true;
    t[gap(a, b) === 2 ? "short" : "long"]++;
    t.lines.push({
      from: Math.min(a, b),
      to: Math.max(a, b),
      open: true,
      uses: 0,
      serviced: 0,
    });
  } else if (op === "維護") {
    t.repairs++;
    l!.serviced = l!.uses;
  } else t.lines.splice(t.lines.indexOf(l!), 1);
  for (const p of tiles) construction(w, p);
  w.cash -= cost;
  w.spent += cost;
  allocate(w, op === "維護" ? "maintenance" : "construction", cost);
  return "";
}
export function validTreetop(w: World) {
  const h = w.treetop;
  if (h === undefined) return true;
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    !h ||
    h.version !== 1 ||
    !Array.isArray(h.lines) ||
    h.lines.length > w.land.length ||
    ![h.short, h.long, h.repairs].every(nat) ||
    (!h.short && !h.long)
  )
    return false;
  const used = new Set<number>();
  let short = 0,
    long = 0,
    repairs = 0;
  for (const l of h.lines) {
    if (
      !l ||
      !validEnds(w, l.from, l.to) ||
      l.from >= l.to ||
      typeof l.open !== "boolean" ||
      !nat(l.uses) ||
      l.uses > w.time ||
      !nat(l.serviced) ||
      l.serviced > l.uses ||
      bridgeRemaining(l) < 0
    )
      return false;
    for (const p of points(l.from, l.to).slice(1, -1)) {
      if (used.has(p) || !clear(w, l.from, p)) return false;
      used.add(p);
    }
    if (gap(l.from, l.to) === 2) short++;
    else long++;
    repairs += Math.ceil(l.serviced / bridgeLife);
  }
  if (w.animals.some((a) => a.passage && [...used].some((p) => inUse(a, p))))
    return false;
  const f = w.canopy;
  if (!f?.sites) return false;
  const frameCost =
    f.builds * canopyPrices.搭建 +
    (f.builds - Object.keys(f.sites).length) * canopyPrices.拆除;
  const removed = h.short + h.long - h.lines.length;
  const cost = h.short * 100 + h.long * 200 + removed * 10;
  return (
    h.short >= short &&
    h.long >= long &&
    h.repairs >= repairs &&
    cost + frameCost <= (w.finance?.totals.construction ?? 0) &&
    h.repairs * 30 + f.repairs * canopyPrices.維護 <=
      (w.finance?.totals.maintenance ?? 0)
  );
}
