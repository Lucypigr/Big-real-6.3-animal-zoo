import { gate, links, move, keeperSpeed, type World } from "./world.ts";
import { allocate } from "./finance.ts";
import { crewRoute, crewWay } from "./staffRoad.ts";
import { setShift, closing, onShift, rates, standbyFee, reservePay } from "./shifts.ts";

export type Vendor = {
  site?: number;
  circuit?: true;
  since: number;
  hours: number;
  served: number;
  staff: {
    id: -18;
    p: number;
    t: number;
    path: number[];
    job: number | null;
    work: 0;
  };
};
export const hireFee = 40;
export const assistedTicks = 14;

function reachable(w: World, p: number) {
  return (
    w.amenities?.sites[p]?.kind === "鮮果攤" &&
    crewRoute(w, gate, (n) => n === p)
  );
}
export function hireVendor(w: World, p: number) {
  if (w.amenities?.vendor) return "已有果攤員";
  if (!w.amenities || !reachable(w, p)) return "請先接通鮮果攤道路";
  if (w.cash < hireFee) return "招募資金不足";
  w.cash -= hireFee;
  w.spent += hireFee;
  allocate(w, "wages", hireFee);
  w.amenities.vendor = {
    site: p,
    since: w.time,
    hours: 0,
    served: 0,
    staff: { id: -18, p: gate, t: 0, path: [], job: null, work: 0 },
  };
  return setShift(w, "果攤員", "全天");
}
export function assignVendor(w: World, p?: number) {
  const v = w.amenities?.vendor;
  if (!v) return "請先聘任";
  if (p !== undefined && !reachable(w, p)) return "請先接通鮮果攤道路";
  delete v.circuit;
  if (p === v.site) return "";
  if (p === undefined) delete v.site;
  else v.site = p;
  v.staff.job = null;
  return "";
}
export function atCounter(w: World, p: number) {
  const v = w.amenities?.vendor;
  return (
    v?.site === p &&
    v.staff.job === p &&
    !!w.amenities?.sites[p]?.open &&
    !w.watch?.incident &&
    onShift(w, "果攤員") &&
    !closing(w, "果攤員")
  );
}
export function vendorTick(w: World) {
  const v = w.amenities!.vendor!;
  if (!onShift(w, "果攤員")) return;
  if (!w.shifts?.果攤員?.reserve?.active && ++v.hours % 100 === 0) {
    const pay = rates.果攤員;
    w.cash -= pay;
    w.spent += pay;
    allocate(w, "wages", pay);
  }
  const k = v.staff;
  const goal = closing(w, "果攤員") ? gate : (v.site ?? gate);
  // Finish the current edge when reassigned, then route from the new cell.
  if (!k.path.length && k.p !== goal) {
    const path =
      crewRoute(w, k.p, (n) => n === goal) ??
      crewRoute(w, k.p, (n) => n === gate);
    if (path?.length) k.path.push(path[0]);
  }
  move(k, keeperSpeed);
  k.job = k.p === goal && goal !== gate && !k.path.length ? goal : null;
}
export function validVendor(w: World) {
  const v = w.amenities!.vendor;
  if (v === undefined) return true;
  const k = v?.staff,
    e = w.shifts?.果攤員;
  return (
    !!v &&
    (v.circuit === undefined || v.circuit === true) &&
    !!k &&
    !!e &&
    e.since === v.since &&
    e.base === 0 &&
    e.worked === v.hours &&
    Number.isSafeInteger(v.served) &&
    v.served >= 0 &&
    v.served <= w.amenities!.served &&
    (e.reserve?.completed ?? 0) <= v.served &&
    v.served - (e.reserve?.completed ?? 0) <= v.hours &&
    w.finance!.totals.wages >=
      hireFee + Math.floor(v.hours / 100) * rates.果攤員 +
      (e.reserve ? standbyFee + reservePay(w,"果攤員") : 0) &&
    (v.site === undefined ||
      (Number.isInteger(v.site) &&
        w.amenities!.sites[v.site]?.kind === "鮮果攤")) &&
    k.id === -18 &&
    k.work === 0 &&
    Number.isInteger(k.p) &&
    crewWay(w.land[k.p]?.type) &&
    (k.p === gate || !!crewRoute(w, k.p, (n) => n === gate)) &&
    Array.isArray(k.path) &&
    Number.isFinite(k.t) &&
    (k.path.length === 0
      ? k.t === 0
      : k.path.length === 1 &&
        k.t > 0 &&
        k.t < 1 &&
        links(w, k.p).includes(k.path[0]) &&
        crewWay(w.land[k.path[0]].type)) &&
    (k.job === null ||
      (k.job === v.site &&
        k.p === k.job &&
        !k.path.length &&
        e.on &&
        !e.closing))
  );
}
