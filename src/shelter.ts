import { waitingLotError } from "./waitingLot.ts";
import {
  breaksIsolation,
  invalidate,
  near,
  gate,
  publicWay,
  route,
  type World,
} from "./world.ts";
import { submerged } from "./hazards.ts";
import { openLedger, allocate } from "./finance.ts";

export const capacity = 4,
  radiusOptions = [2, 5, 10],
  price = 140;
export const entryTicks = 15;
type Site = { radius: number; open: boolean; lot?: number };
export type Shelters = {
  version: 1;
  sites: Record<number, Site>;
  builds: number;
  sheltered: number;
  diverted: number;
};
type Guest = World["guests"][number];
export function available(w: World, p: number) {
  if (
    !Number.isSafeInteger(p) ||
    w.land[p]?.type !== "步道" ||
    !route(w, p, false, (n) => n === gate)
  )
    return "請選連通入口的步道";
  if (
    w.transport?.line?.track.includes(p) ||
    w.cable?.line?.stops.includes(p) ||
    w.boat?.line?.stop === p ||
    w.balloon?.line?.stop === p
  )
    return "請避開交通站台與接駁車道";
  return "";
}
export function buildShelter(w: World, p: number, radius = 5, lot?: number) {
  if (!w.watch || w.watch.incident) return "請先聘請保全並等警報解除";
  if (w.shelters?.sites[p] || !radiusOptions.includes(radius))
    return "已有避難處或範圍無效";
  const msg = available(w, p);
  if (msg) return msg;
  if (submerged(w, p)) return "請先排除積水";
  if (w.cash < price) return "建造資金不足";
  if (lot !== undefined) {
    const error = waitingLotError(w, p, lot);
    if (error) return error;
  }
  openLedger(w);
  const h = (w.shelters ??= {
    version: 1,
    sites: {},
    builds: 0,
    sheltered: 0,
    diverted: 0,
  });
  h.sites[p] = { radius, open: true };
  if (lot !== undefined) reserveLot(w, p, lot);
  h.builds++;
  w.cash -= price;
  w.spent += price;
  allocate(w, "construction", price);
  return "";
}
function reserveLot(w: World, p: number, q: number) {
  w.shelters!.sites[p].lot = q;
  w.land[q].wingOf = p;
  invalidate(w, q);
}
export function relocateShelter(w: World, p: number, q: number) {
  const site = w.shelters?.sites[p];
  if (!site || w.watch?.incident) return "請先結案";
  if (site.lot !== undefined) return "已有獨立避難用地";
  if (submerged(w, p)) return "請先排除積水";
  const error = waitingLotError(w, p, q);
  if (error) return error;
  reserveLot(w, p, q);
  return "";
}
export function dismissShelter(w: World, p: number) {
  const h = w.shelters;
  if (!h?.sites[p] || w.watch?.incident) return "請先結案";
  if (w.cash < 10) return "拆除費不足";
  const q = h.sites[p].lot;
  if (q !== undefined) {
    const probe = structuredClone(w);
    delete probe.land[q].wingOf;
    if (breaksIsolation(probe)) return "請先用圍欄隔開不同物種";
    delete w.land[q].wingOf;
    invalidate(w, q);
  }
  w.cash -= 10;
  w.spent += 10;
  allocate(w, "construction", 10);
  delete h.sites[p];
  return "";
}
export function setRadius(w: World, p: number, radius: number) {
  const s = w.shelters?.sites[p];
  if (!s || !radiusOptions.includes(radius) || w.watch?.incident)
    return "警報解除後才能調整範圍";
  s.radius = radius;
  return "";
}
export function toggleShelter(w: World, p: number) {
  const s = w.shelters?.sites[p],
    e = w.watch?.incident;
  if (!s || (e && e.stage !== "清場")) return "現場隔離中，請先結案";
  s.open = !s.open;
  if (e) checkRoutes(w);
  return "";
}
export function status(w: World, p: number) {
  if (!w.shelters?.sites[p]?.open) return "停用";
  if (w.watch?.incident?.outside === p) return "故障門封鎖";
  if (submerged(w, p)) return "積水封鎖";
  return "";
}
// Keep the public route at the road. Only reserved guests cross the threshold.
// A closure or a new assignment reverses the same crossing before public travel.
export function threshold(w: World, g: Guest) {
  if (!w.shelters || g.t) return false;
  const lot = w.shelters.sites[g.p]?.lot;
  if (lot === undefined) return false;
  if (g.refuge === g.p && !g.path.length) {
    g.entryStep = Math.min(entryTicks, (g.entryStep ?? 0) + 1);
    return true;
  }
  if (g.entryStep) {
    if (--g.entryStep === 0) delete g.entryStep;
    return true;
  }
  return false;
}
export function sheltered(w: World, g: Guest) {
  return (
    g.refuge !== undefined &&
    g.p === g.refuge &&
    (w.shelters?.sites[g.p]?.lot === undefined || g.entryStep === entryTicks) &&
    !g.t &&
    !g.path.length &&
    !w.boat?.line?.riders.includes(g.id) &&
    !w.balloon?.line?.riders.includes(g.id)
  );
}
function start(g: Guest) {
  return g.t ? g.path[0] : g.p;
}
function walk(g: Guest, goal: number, path: number[]) {
  g.path = g.t ? [g.path[0], ...path] : path;
  g.goal = goal;
  if (goal === gate) delete g.refuge;
  else g.refuge = goal;
}
function exit(w: World, g: Guest) {
  const from = start(g);
  const path =
    route(
      w,
      from,
      true,
      (n) => n === gate,
      (t, p) => publicWay(t) && !submerged(w, p),
    ) ?? route(w, from, false, (n) => n === gate)!;
  walk(g, gate, path);
}
// Preserve progress on the current edge; only change the itinerary beyond it.
export function escapePath(w: World, from: number, p: number) {
  const s = w.shelters?.sites[p];
  if (
    !s ||
    from === gate ||
    !w.land[from] ||
    !publicWay(w.land[from].type) ||
    status(w, p)
  )
    return;
  const path = route(
    w,
    from,
    true,
    (n) => n === p,
    (t, i) =>
      publicWay(t) &&
      i !== gate &&
      i !== w.watch?.incident?.outside &&
      !submerged(w, i),
  );
  if (path && path.length <= s.radius) return path;
}
function assign(w: World, g: Guest) {
  const from = start(g);
  let best: { p: number; path: number[] } | undefined;
  for (const p of Object.keys(w.shelters!.sites).map(Number)) {
    if (w.guests.filter((v) => v.refuge === p).length >= capacity) continue;
    const path = escapePath(w, from, p);
    if (path && (!best || path.length < best.path.length)) best = { p, path };
  }
  if (best) walk(g, best.p, best.path);
  else exit(w, g);
}
export function beginEvacuation(w: World) {
  const h = w.shelters;
  if (!h) return;
  h.sheltered = 0;
  h.diverted = 0;
  for (const g of w.guests) assign(w, g);
}
export function checkRoutes(w: World) {
  const h = w.shelters;
  if (!h || w.watch?.incident?.stage !== "清場") return;
  for (const g of w.guests) {
    const p = g.refuge;
    if (p === undefined) continue;
    if (
      !status(w, p) &&
      !g.path.some((n, i) => (!g.t || i > 0) && submerged(w, n))
    )
      continue;
    delete g.refuge;
    assign(w, g);
    h.diverted++;
  }
}
export function releaseShelters(w: World) {
  if (!w.shelters) return;
  w.shelters.sheltered = w.guests.filter((g) => sheltered(w, g)).length;
  for (const g of w.guests) if (g.refuge !== undefined) exit(w, g);
}
export function validShelters(w: World) {
  const h = w.shelters,
    e = w.watch?.incident;
  if (h === undefined)
    return w.guests.every(
      (g) => g.refuge === undefined && g.entryStep === undefined,
    );
  if (
    !h ||
    h.version !== 1 ||
    !w.watch ||
    !h.sites ||
    typeof h.sites !== "object" ||
    Array.isArray(h.sites) ||
    ![h.builds, h.sheltered, h.diverted].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    !h.builds ||
    (e && e.stage !== "返回" && h.sheltered !== 0) ||
    h.sheltered > (e?.visitors ?? w.watch.report?.count ?? 0)
  )
    return false;
  const keys = Object.keys(h.sites);
  if (
    h.builds < keys.length ||
    price * h.builds + (h.builds - keys.length) * 10 >
      (w.finance?.totals.construction ?? 0)
  )
    return false;
  for (const k of keys) {
    const p = Number(k),
      s = h.sites[p];
    if (
      String(p) !== k ||
      available(w, p) ||
      !s ||
      (s.lot !== undefined &&
        (!near(p, w).includes(s.lot) ||
          w.land[s.lot].wingOf !== p ||
          w.land[s.lot].h !== w.land[p].h)) ||
      !radiusOptions.includes(s.radius) ||
      typeof s.open !== "boolean" ||
      w.guests.filter((g) => g.refuge === p).length > capacity
    )
      return false;
  }
  for (const g of w.guests) {
    const p = g.refuge;
    if (
      g.entryStep !== undefined &&
      (!Number.isSafeInteger(g.entryStep) ||
        g.entryStep < 1 ||
        g.entryStep > entryTicks ||
        !e ||
        g.t ||
        g.phase !== 2 ||
        h.sites[g.p]?.lot === undefined ||
        (p !== g.p && e.stage !== "清場" && e.stage !== "返回"))
    )
      return false;
    if (p === undefined) continue;
    if (
      !e ||
      e.stage === "返回" ||
      !Number.isSafeInteger(p) ||
      !h.sites[p]?.open ||
      p === e.outside ||
      g.goal !== p ||
      g.phase !== 2 ||
      (g.path.at(-1) ?? g.p) !== p ||
      g.path.length > h.sites[p].radius + 1 ||
      g.path.some((n) => !publicWay(w.land[n].type)) ||
      (e.stage !== "清場" && !sheltered(w, g))
    )
      return false;
  }
  return true;
}
