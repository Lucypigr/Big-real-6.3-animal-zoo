import { waitingLotError } from "./waitingLot.ts";
import { breaksIsolation, near, scheduled, type World } from "./world.ts";
import { gate, links, route, keeperSpeed, serviceWay } from "./world.ts";
import { stationPlot } from "./amenities.ts";
import { allocate } from "./finance.ts";
import { closedForRepair, usedFacility } from "./personnel.ts";
import { invalidateGrid, supplied } from "./utilities.ts";
import { closing, onShift } from "./shifts.ts";

export type Clinic = {
  pharmacy?: { site: number; reserve: number };
  hatch?: import('./hatch.ts').Hatch;
  site: number;
  auto: boolean;
  since: number;
  loads: number;
  repairs: number;
  bench?: { auto: boolean; uses: number; since: number };
  trip?: { start: number; work: number; tune?: true };
};
const convert = 170,
  shiftTicks = 30;
function approach(
  w: World,
  p: number,
  from: number,
  occupied?: Map<number, number>,
) {
  const ends = links(w, p).filter((n) =>
    ["步道", "棧橋", "員工道"].includes(w.land[n].type),
  );
  return route(
    w,
    from,
    true,
    (n) => ends.includes(n),
    (t, n) => serviceWay(t) && !occupied?.has(n),
  );
}
function pay(
  w: World,
  n: number,
  kind: "construction" | "vet" | "maintenance",
) {
  w.cash -= n;
  w.spent += n;
  allocate(w, kind, n);
}
export function clinicPlan(w: World, p: number) {
  if (!w.vet || w.vet.clinic)
    return { error: "請先聘任獸醫，每園限一站" } as const;
  const q = stationPlot(w, p);
  if (!q.world) return { error: q.error } as const;
  const next = q.world;
  if (!approach(next, p, gate))
    return { error: "需有連通入口的鄰接步道或員工道" } as const;
  if (next.cash < convert) return { error: "診療設備需要 $170" } as const;
  pay(next, convert, "construction");
  next.vet!.clinic = {
    site: p,
    auto: false,
    since: w.time,
    loads: 0,
    repairs: 0,
  };
  invalidateGrid(next);
  return { world: next, cost: next.spent - w.spent } as const;
}
export function fitBench(w: World) {
  const c = w.vet?.clinic;
  if (!c || c.bench || c.trip) return "請選尚未加裝且空閒的診療站";
  if (w.cash < 130) return "整備台需要 $130";
  pay(w, 130, "construction");
  c.bench = { auto: false, uses: 0, since: w.time };
  invalidateGrid(w);
  return "";
}
export const pharmacyCost = 150;
export function pharmacyPlan(w: World, q?: number) {
  const c = w.vet?.clinic;
  if (!c || c.trip || w.watch?.incident)
    return { error: "請先完成站務並解除警報" } as const;
  const next = structuredClone(w);
  const clinic = next.vet!.clinic!;
  if (q === undefined) {
    if (!c.pharmacy || c.pharmacy.reserve)
      return { error: "請先取回所有預留補給" } as const;
    delete next.land[c.pharmacy.site].wingOf;
    delete clinic.pharmacy;
    if (breaksIsolation(next)) return { error: "請先用圍欄隔開不同物種" } as const;
  } else {
    if (c.pharmacy) return { error: "已有備藥庫" } as const;
    if (w.cash < pharmacyCost) return { error: "備藥庫資金不足" } as const;
    if (q === w.land[c.site].front) return { error: "請保留診療站入口" } as const;
    const error = waitingLotError(w, c.site, q);
    if (error) return { error } as const;
    next.land[q].wingOf = c.site;
    clinic.pharmacy = { site: q, reserve: 0 };
    pay(next, pharmacyCost, "construction");
  }
  return { world: next } as const;
}
export function reservePack(w: World, withdraw = false) {
  const c = w.vet?.clinic;
  if (!c?.pharmacy || c.trip || w.watch?.incident) return "請先完成站務並解除警報";
  const tile = w.land[c.site];
  if (withdraw) {
    if (!c.pharmacy.reserve) return "沒有預留補給";
    if (tile.stock > 17 || (scheduled(w, c.site) && tile.stock > 7))
      return "庫位不足，請保留配送空間";
  } else {
    if (c.pharmacy.reserve >= 9) return "備藥庫已滿";
    if (tile.stock < 3) return "站內不足三份補給";
  }
  const delta = withdraw ? -3 : 3;
  tile.stock -= delta;
  c.pharmacy.reserve += delta;
  return "";
}
export function removeClinic(w: World) {
  const v = w.vet,
    c = v?.clinic;
  if (c?.pharmacy) return "請先拆除備藥庫";
  if (c?.hatch?.staff) return '請等復育專員返回入口';
  if (!v || !c || c.trip || c.auto || c.bench?.auto)
    return "請先取消站務並關閉自動補藥與整備";
  const tile = w.land[c.site];
  const total = (tile.priorClinicUses ?? 0) + c.loads + (c.hatch?.uses ?? 0) + (c.bench?.uses ?? 0);
  if (total) tile.priorClinicUses = total;
  delete v.clinic;
  invalidateGrid(w);
  return "";
}
export function serviceClinic(w: World) {
  const c = w.vet?.clinic;
  if (!c || c.loads !== 3 * (c.repairs + 1)) return "每三批才需保養";
  if (w.cash < 25) return "保養需 $25";
  pay(w, 25, "maintenance");
  c.repairs++;
  return "";
}
export function blocked(w: World, tune = false) {
  const v = w.vet,
    c = v?.clinic;
  if (!v || !c) return "尚未設站";
  if (w.watch?.incident) return "安全警報";
  if (!v.duty || !onShift(w, "獸醫") || closing(w, "獸醫")) return "尚未當班";
  if (!tune && c.loads === 3 * (c.repairs + 1)) return "設備待保養";
  if (!supplied(w, c.site)) return "缺水電";
  if (closedForRepair(w, c.site)) return "設施待維修";
  if (tune) {
    if (!c.bench) return "尚未加裝整備台";
    if (!v.wear) return "器材無需保養";
    if (w.land[c.site].stock < 1) return "補給不足";
    return w.cash < 15 ? "整備需要 $15" : "";
  }
  if (w.land[c.site].stock < 3 && !c.pharmacy?.reserve) return "補給不足";
  if (w.cash < 30) return "領藥需要 $30";
  if (v.stock > 3) return "藥箱空間不足";
  return "";
}
export function requestPack(w: World, tune = false) {
  const v = w.vet,
    c = v?.clinic;
  if (!v || !c) return "尚未設站";
  if (v.target !== undefined || v.staff.p !== gate || v.staff.t || c.trip)
    return "請等獸醫回到入口";
  const issue = blocked(w, tune);
  if (issue) return issue;
  if (!approach(w, c.site, gate)) return "通路中斷";
  c.trip = { start: w.time, work: 0, ...(tune ? { tune: true } : {}) };
  v.status = "前往診療站";
  return "";
}
export function recallPack(w: World) {
  const v = w.vet,
    c = v?.clinic;
  if (!v || !c?.trip) return;
  if (c.trip.tune && c.bench) {
    c.bench.auto = false;
    delete c.trip;
    v.status = "整備取消，返回入口";
    return;
  }
  delete c.trip;
  c.auto = false;
  v.status = "領藥取消，返回入口";
}
// Only called on a tile centre. A stop mid-stride always finishes the reserved edge.
export function clinicTick(w: World, occupied: Map<number, number>) {
  const v = w.vet!,
    c = v.clinic!,
    s = v.staff;
  if (!c.trip && c.bench?.auto && v.wear === 4 && w.time % 10 === 0)
    requestPack(w, true);
  if (!c.trip && c.auto && v.stock <= 1 && w.time % 10 === 0 && v.wear < 4)
    requestPack(w);
  const job = c.trip;
  if (!job) return;
  const reason = blocked(w, job.tune);
  const path = approach(w, c.site, s.p, occupied);
  if (
    reason ||
    w.time - job.start > 600 ||
    (!path && !approach(w, c.site, s.p))
  ) {
    delete c.trip;
    v.status =
      (reason || "通路中斷或逾時") + (job.tune ? " · 整備中止" : " · 領藥中止");
    return;
  }
  if (!path) {
    v.status = job.tune ? "整備待讓路" : "領藥待讓路";
    return "busy";
  }
  if (path.length) {
    job.work = 0;
    s.path = [path[0]];
    s.t = keeperSpeed;
    v.status = "前往診療站";
    return "busy";
  }
  v.status = job.tune ? "整備器材" : "站內領藥";
  if (++job.work < shiftTicks) return "busy";
  if (job.tune && c.bench) {
    pay(w, 15, "vet");
    w.land[c.site].stock--;
    usedFacility(w, c.site);
    v.wear = 0;
    v.repairs++;
    c.bench.uses++;
    delete c.trip;
    return "ready";
  }
  pay(w, 30, "vet");
  // Only open a sealed batch on successful collection. Never bill on dispatch.
  if (w.land[c.site].stock < 3 && c.pharmacy) c.pharmacy.reserve -= 3;
  else w.land[c.site].stock -= 3;
  usedFacility(w, c.site);
  v.packs++;
  v.stock += 3;
  c.loads++;
  delete c.trip;
  return "ready";
}
export function validClinic(w: World) {
  const v = w.vet,
    c = v?.clinic;
  if (!v || c === undefined) return true;
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    !c ||
    !nat(c.site) ||
    !nat(c.since) ||
    c.since > w.time ||
    typeof c.auto !== "boolean" ||
    !nat(c.loads) ||
    !nat(c.repairs) ||
    c.loads < 3 * c.repairs ||
    c.loads > 3 * (c.repairs + 1) ||
    c.loads > v.packs ||
    c.loads * shiftTicks > w.time - c.since
  )
    return false;
  const p = c.site,
    t = w.land[p],
    f = w.finance?.totals;
  if (
    !f ||
    f.construction < convert ||
    f.vet < c.loads * 30 ||
    f.maintenance < c.repairs * 25 ||
    t?.type !== "驛站" ||
    t.house ||
    t.queue.length ||
    t.service ||
    w.inns?.sites[p] ||
    w.amenities?.sites[p] ||
    w.guests.some((g) => g.goal === p)
  )
    return false;
  const a = c.pharmacy;
  if (a !== undefined && (!a || !nat(a.site) || !near(p,w).includes(a.site) ||
      t.front === a.site || w.land[a.site]?.wingOf !== p || w.land[a.site].h !== t.h ||
      !nat(a.reserve) || a.reserve > 9 || a.reserve % 3 ||
      f.construction < convert + pharmacyCost)) return false;
  const b = c.bench;
  if (
    b !== undefined &&
    (!b ||
      typeof b.auto !== "boolean" ||
      !nat(b.since) ||
      b.since < c.since ||
      b.since > w.time ||
      !nat(b.uses) ||
      b.uses > v.repairs ||
      b.uses * shiftTicks > w.time - b.since ||
      (b.uses + c.loads) * shiftTicks > w.time - c.since ||
      f.construction < convert + 130 ||
      f.vet < c.loads * 30 + b.uses * 15)
  )
    return false;
  const j = c.trip;
  return (
    j === undefined ||
    (!!j &&
      v.duty &&
      v.target === undefined &&
      (j.tune === undefined
        ? v.stock <= 3
        : j.tune === true && !!b && j.start >= b.since && v.wear > 0) &&
      nat(j.start) &&
      j.start >= c.since &&
      j.start <= w.time &&
      w.time - j.start <= 650 &&
      nat(j.work) &&
      j.work < shiftTicks &&
      j.work <= w.time - j.start + 1 &&
      (!j.work || (!v.staff.t && links(w, p).includes(v.staff.p))))
  );
}
