import type { World } from "./world.ts";
import { gate, links, route, keeperSpeed, serviceWay } from "./world.ts";
import { stationPlot } from "./amenities.ts";
import { allocate } from "./finance.ts";
import { closedForRepair, usedFacility } from "./personnel.ts";
import { invalidateGrid, supplied } from "./utilities.ts";
import { closing, onShift } from "./shifts.ts";

export type Clinic = {
  site: number;
  auto: boolean;
  since: number;
  loads: number;
  repairs: number;
  trip?: { start: number; work: number };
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
export function removeClinic(w: World) {
  const v = w.vet,
    c = v?.clinic;
  if (!v || !c || c.trip || c.auto) return "請先取消領藥並關閉自動補藥";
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
export function blocked(w: World) {
  const v = w.vet,
    c = v?.clinic;
  if (!v || !c) return "尚未設站";
  if (w.watch?.incident) return "安全警報";
  if (!v.duty || !onShift(w, "獸醫") || closing(w, "獸醫")) return "尚未當班";
  if (c.loads === 3 * (c.repairs + 1)) return "設備待保養";
  if (!supplied(w, c.site)) return "缺水電";
  if (closedForRepair(w, c.site)) return "設施待維修";
  if (w.land[c.site].stock < 3) return "補給不足";
  if (w.cash < 30) return "領藥需要 $30";
  if (v.stock > 3) return "藥箱空間不足";
  return "";
}
export function requestPack(w: World) {
  const v = w.vet,
    c = v?.clinic;
  if (!v || !c) return "尚未設站";
  if (v.target !== undefined || v.staff.p !== gate || v.staff.t || c.trip)
    return "請等獸醫回到入口";
  const issue = blocked(w);
  if (issue) return issue;
  if (!approach(w, c.site, gate)) return "通路中斷";
  c.trip = { start: w.time, work: 0 };
  v.status = "前往診療站";
  return "";
}
export function recallPack(w: World) {
  const v = w.vet,
    c = v?.clinic;
  if (!v || !c?.trip) return;
  delete c.trip;
  c.auto = false;
  v.status = "領藥取消，返回入口";
}
// Only called on a tile centre. A stop mid-stride always finishes the reserved edge.
export function clinicTick(w: World, occupied: Map<number, number>) {
  const v = w.vet!,
    c = v.clinic!,
    s = v.staff;
  if (!c.trip && c.auto && v.stock <= 1 && w.time % 10 === 0 && v.wear < 4)
    requestPack(w);
  const job = c.trip;
  if (!job) return;
  const reason = blocked(w);
  const path = approach(w, c.site, s.p, occupied);
  if (
    reason ||
    w.time - job.start > 600 ||
    (!path && !approach(w, c.site, s.p))
  ) {
    delete c.trip;
    v.status = (reason || "通路中斷或逾時") + " · 領藥中止";
    return;
  }
  if (!path) {
    v.status = "領藥待讓路";
    return "busy";
  }
  if (path.length) {
    job.work = 0;
    s.path = [path[0]];
    s.t = keeperSpeed;
    v.status = "前往診療站";
    return "busy";
  }
  v.status = "站內領藥";
  if (++job.work < shiftTicks) return "busy";
  pay(w, 30, "vet");
  w.land[c.site].stock -= 3;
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
  const j = c.trip;
  return (
    j === undefined ||
    (!!j &&
      v.duty &&
      v.target === undefined &&
      v.stock <= 3 &&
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
