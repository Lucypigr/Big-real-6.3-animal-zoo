import {
  gate,
  links,
  route,
  keeperSpeed,
  type World,
  type Tile,
} from "./world.ts";
import { allocate } from "./finance.ts";
import { invalidateGrid, supplied } from "./utilities.ts";
import { closedForRepair, usedFacility, shifts } from "./personnel.ts";

export type Hatch = {
  shift?: (typeof shifts)[number];
  since: number;
  uses: number;
  staff?: {
    id: -16;
    p: number;
    t: number;
    path: number[];
    job: number | null;
    work: number;
    attempt: number;
  };
};
const way = (t: Tile) =>
  t === "入口" || t === "步道" || t === "棧橋" || t === "員工道";
function path(w: World, from: number, job: number | null) {
  const ends =
    job === null
      ? [gate]
      : links(w, job).filter((p) => p !== gate && way(w.land[p].type));
  return route(w, from, true, (p) => ends.includes(p), way);
}
export function hatchExit(w: World) {
  const k = w.vet?.clinic?.hatch?.staff;
  return !k || !!path(w, k.p, null);
}
export const hatchPrice = 190;
export function fitHatch(w: World) {
  const c = w.vet?.clinic;
  if (!w.institute) return "請先在圖鑑與研究設置研究站";
  if (!c || c.trip || c.hatch) return "需要空閒且尚未加裝的診療站";
  if (!path(w, gate, c.site)) return "需連通入口的步道、棧橋或員工道";
  if (w.cash < hatchPrice) return "培育室需要 $190";
  w.cash -= hatchPrice;
  w.spent += hatchPrice;
  allocate(w, "construction", hatchPrice);
  c.hatch = { since: w.time, uses: 0 };
  invalidateGrid(w);
  return "";
}
export function hatchBlock(w: World) {
  const c = w.vet?.clinic;
  if (!c?.hatch) return "請先在園區診療站加裝培育室";
  if (w.watch?.incident) return "安全警報";
  if (!supplied(w, gate) || !supplied(w, c.site))
    return "研究站或培育室水電中斷";
  if (closedForRepair(w, c.site)) return "診療站待維修";
  if (w.land[c.site].stock < 1) return "診療站缺補給";
  return "";
}
export function canDispatch(w: World) {
  const c = w.vet?.clinic;
  return (
    hatchBlock(w) ||
    (c?.hatch?.staff
      ? "請等專員返回入口"
      : !path(w, gate, c!.site)
        ? "培育室通路中斷"
        : "")
  );
}
// The shift governs dispatch only. Once en route, the contract runs through
// return to the gate, even if the player closes the shift in the meantime.
export function hatchWait(w: World, time = w.time) {
  const h = w.vet?.clinic?.hatch, k = h?.staff;
  if (!h || !k || k.job === null || k.p !== gate || k.t) return 0;
  if (h.shift === "停班") return Infinity;
  const t = time % 600;
  return h.shift === "晚班" && t < 300 ? 300 - t :
    h.shift === "早班" && t >= 300 ? 600 - t : 0;
}
export function hatchStatus(w: World) {
  const h = w.vet?.clinic?.hatch,
    k = h?.staff;
  if (!k) return "";
  if (k.job === null) return "復育專員返程";
  const delay = hatchWait(w);
  if (delay) return delay === Infinity ? "復育專員停班 · 請改班或轉回入口培育" :
    "復育專員候班 · " + Math.ceil(delay / 10) + " 秒後上班";
  return (
    hatchBlock(w) ||
    (!path(w, k.p, k.job)
      ? "培育室通路中斷"
      : k.work
        ? "專員在培育室作業"
        : "復育專員前往培育室")
  );
}
export function recallHatch(w: World) {
  const k = w.vet?.clinic?.hatch?.staff;
  if (!k || k.job === null) return "沒有園內培育委託";
  k.job = null;
  k.work = 0;
  return "";
}
// Jobs pause their existing countdown while the specialist travels. Always
// finish a reserved step even if the player recalls the specialist mid-edge.
export function specialistTick(w: World) {
  const h = w.vet?.clinic?.hatch,
    k = h?.staff;
  if (!h || !k) return false;
  if (!k.t) {
    if (k.job === null && k.p === gate) {
      delete h.staff;
      return false;
    }
    if (k.job !== null) {
      // Schedule the interval just elapsed, matching the ordinary staff clock.
      if (hatchWait(w, w.time - 1)) return false;
      if (hatchBlock(w)) return false;
    }
    const r = path(w, k.p, k.job);
    if (!r) return false;
    if (!r.length) {
      k.work++;
      return true;
    }
    k.path = [r[0]];
  }
  k.t += keeperSpeed;
  if (k.t >= 1) {
    k.p = k.path.shift()!;
    k.t = 0;
  }
  return false;
}
export function finishHatch(w: World) {
  const c = w.vet!.clinic!,
    h = c.hatch!;
  w.land[c.site].stock--;
  usedFacility(w, c.site);
  h.uses++;
  w.institute!.incubations = (w.institute!.incubations ?? 0) + 1;
  recallHatch(w);
}
export function validHatch(w: World) {
  const s = w.institute,
    c = w.vet?.clinic,
    h = c?.hatch;
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    s?.incubations !== undefined &&
    (!nat(s.incubations) || s.incubations > s.attempts)
  )
    return false;
  if (h === undefined) return true;
  if (
    !h ||
    !s ||
    !c ||
    (h.shift !== undefined && !shifts.includes(h.shift)) ||
    !nat(h.since) ||
    h.since < c.since ||
    h.since > w.time ||
    !nat(h.uses) ||
    h.uses > (s.incubations ?? 0) ||
    h.uses * 57 > w.time - h.since ||
    !w.finance ||
    w.finance.totals.construction < hatchPrice + 170
  )
    return false;
  const k = h.staff;
  if (k === undefined) return true;
  if (
    !k ||
    k.id !== -16 ||
    !nat(k.p) ||
    !w.land[k.p] ||
    !way(w.land[k.p].type) ||
    !Array.isArray(k.path) ||
    k.path.length > 1 ||
    !Number.isFinite(k.t) ||
    k.t < 0 ||
    k.t >= 1 ||
    !!k.t !== !!k.path.length ||
    !nat(k.work) ||
    !nat(k.attempt) ||
    !k.attempt ||
    k.attempt > s.attempts
  )
    return false;
  if (
    k.t &&
    (!links(w, k.p).includes(k.path[0]) || !way(w.land[k.path[0]].type))
  )
    return false;
  if (k.job === null) return k.work === 0;
  const a = s.current;
  return (
    k.job === c.site &&
    a?.phase === "培育" &&
    a.attempt === k.attempt &&
    a.due !== undefined &&
    k.work + a.due - w.time <= 150 &&
    (!k.work || (!k.t && k.p !== gate && links(w, k.p).includes(c.site)))
  );
}
