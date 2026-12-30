import { postSite } from "./register.ts";
import { gate, route, type World } from "./world.ts";
import { openLedger, allocate } from "./finance.ts";
import { onShift, closing, sitePayDue, siteWages, creditFieldTask } from "./shifts.ts";
import { closedForRepair } from "./personnel.ts";
import { invalidateGrid, supplied } from "./utilities.ts";
type Guest = World["guests"][number];
export const tariffs = [18, 28] as const;
type Rate = (typeof tariffs)[number];
export type Booking = { bed: 0 | 1; rate: Rate; arrived?: number };
type Inn = {
  rate: Rate;
  open: boolean;
  wear: number;
  budget: number;
  premium: number;
  lost: number;
};
export type Inns = {
  sites: Record<number, Inn>;
  builds: number;
  hours: number;
  income: number;
  repairs: number;
  retired: number;
};
export const bill = (s: Inn) => s.budget * 18 + s.premium * 28;
export const residents = (w: World, p: number) =>
  w.guests.filter((g) => g.goal === p && g.outing?.room);
function spend(
  w: World,
  n: number,
  kind: "wages" | "construction" | "maintenance",
) {
  w.cash -= n;
  w.spent += n;
  allocate(w, kind, n);
}
export function upgradeInn(w: World, p: number) {
  const c = w.land[p];
  if (!Number.isInteger(p) || c?.type !== "驛站" || c.house || w.vet?.clinic?.site===p || w.amenities?.sites[p] || w.inns?.sites[p])
    return "請選一般驛站";
  if (!route(w, gate, false, (q) => q === p)) return "請先接通入口步道";
  if (w.cash < 240) return "含房務聘金需要 $240";
  if (w.guests.some((g) => g.goal === p || g.p === p)) return "仍有訪客使用中";
  openLedger(w);
  spend(w, 180, "construction");
  spend(w, 60, "wages");
  postSite(w,"hiring",p,60);
  const s = (w.inns ??= {
    sites: {},
    builds: 0,
    hours: 0,
    income: 0,
    repairs: 0,
    retired: 0,
  });
  s.builds++;
  s.sites[p] = {
    rate: 18,
    open: true,
    wear: 0,
    budget: 0,
    premium: 0,
    lost: 0,
  };
  invalidateGrid(w);
  return "";
}
export function revertInn(w: World, p: number) {
  const s = w.inns?.sites[p];
  if (!s || s.open || residents(w, p).length) return "請先停接，等房客退房";
  w.inns!.retired += bill(s);
  delete w.inns!.sites[p];
  invalidateGrid(w);
  return "";
}
export function priceRoom(w: World, p: number, rate: Rate) {
  const s = w.inns?.sites[p];
  if (!s || !tariffs.includes(rate)) return "請選合法房價";
  s.rate = rate;
  return "";
}
export function repairRoom(w: World, p: number) {
  const s = w.inns?.sites[p];
  if (!s?.wear || residents(w, p).length) return "請等待空房且有耗損";
  if (w.cash < 36) return "整修需 $36";
  spend(w, 36, "maintenance");
  postSite(w,"repairs",p,36);
  s.wear = 0;
  w.inns!.repairs++;
  return "";
}
export function roomTick(w: World) {
  const s = w.inns!;
  if (!onShift(w, "房務員")) return;
  for (const [key, b] of Object.entries(s.sites))
    if ((b.open || residents(w, +key).length) && sitePayDue(w,"房務員",++s.hours))
      spend(w, 4, "wages");
}
export function issue(w: World, p: number) {
  const s = w.inns!.sites[p];
  if (!onShift(w, "房務員")) return "未值班";
  if (!supplied(w, p)) return "缺水電";
  if (closedForRepair(w, p) || s.wear >= 8) return "待整修";
  return "";
}
export function offer(w: World, g: Guest) {
  const o = g.outing!;
  if (
    !g.visit?.views ||
    g.visit.evacuated ||
    w.watch?.incident ||
    !onShift(w, "房務員") ||
    closing(w, "房務員")
  )
    return false;
  // Check-in starts in the afternoon. Tired independent travellers, families and
  // people with a long visit have different willingness to pay.
  if (w.time % 600 < 240 || o.fatigue < 40) return false;
  const ceiling = Math.min(
    g.budget,
    Math.floor(o.fatigue / 3) + (o.kind === "家庭" ? 9 : 4),
  );
  let best:
    | { p: number; price: Rate; way: number[]; bed: 0 | 1; cost: number }
    | undefined;
  for (const [key, s] of Object.entries(w.inns!.sites)) {
    const p = +key;
    if (!s.open || s.rate > ceiling || issue(w, p)) continue;
    const list = residents(w, p);
    if (
      list.length >= 2 ||
      s.wear + list.length >= 8 ||
      w.land[p].stock <=
        list.filter((a) => a.outing!.room!.arrived === undefined).length
    )
      continue;
    const way = route(w, g.p, false, (q) => q === p);
    if (!way) continue;
    const cost = way.length + s.rate / 3;
    if (!best || best.cost > cost)
      best = {
        p,
        way,
        cost,
        price: s.rate,
        bed: list.some((a) => a.outing!.room!.bed === 0) ? 1 : 0,
      };
  }
  if (!best) return false;
  o.room = { bed: best.bed, rate: best.price };
  o.rest = true;
  g.goal = best.p;
  g.path = best.way;
  return true;
}
export const morning = (at: number) =>
  Math.max(at + 120, at - (at % 600) + 640);
export function cancelRoom(w: World, g: Guest) {
  if (!g.outing?.room) return;
  w.inns!.sites[g.goal].lost++;
  delete g.outing.room;
  delete g.outing.rest;
}
export function stay(w: World, g: Guest) {
  const o = g.outing!,
    b = o.room!,
    s = w.inns!,
    p = g.p,
    h = s.sites[p],
    c = w.land[p];
  if (
    !h ||
    issue(w, p) ||
    g.budget < b.rate ||
    (!c.stock && b.arrived === undefined)
  ) {
    cancelRoom(w, g);
    return "失敗";
  }
  if (b.arrived === undefined) {
    b.arrived = w.time;
    c.stock--;
  }
  if (w.time < morning(b.arrived)) return "住宿";
  g.budget -= b.rate;
  w.cash += b.rate;
  s.income += b.rate;
  creditFieldTask(w,"房務員");
  postSite(w,"rooms",p,b.rate);
  if (b.rate === 18) h.budget++;
  else h.premium++;
  h.wear++;
  g.visit!.lodged = b.rate;
  g.visit!.rested = true;
  delete o.room;
  o.hunger = o.thirst = o.bladder = o.fatigue = 0;
  o.comfort = 100;
  return "退房";
}
const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
export function validInns(w: World) {
  const s = w.inns;
  const receipts = [
    ...w.reviews,
    ...w.guests.flatMap((g) => (g.visit ? [g.visit] : [])),
  ].reduce((n, v) => n + (v.lodged ?? 0), 0);
  if (!s)
    return (
      s === undefined &&
      !receipts &&
      !w.guests.some((g) => g.outing?.room !== undefined)
    );
  if (
    !w.finance ||
    ![s.builds, s.hours, s.income, s.retired, s.repairs].every(nat) ||
    !s.builds ||
    !s.sites ||
    typeof s.sites !== "object" ||
    Array.isArray(s.sites) ||
    Object.keys(s.sites).length > s.builds ||
    s.hours > s.builds * w.time ||
    receipts > s.income ||
    s.retired % 2 ||
    s.builds * 180 > w.finance.totals.construction ||
    s.builds * 60 + siteWages(w,"房務員") > w.finance.totals.wages ||
    s.repairs * 36 > w.finance.totals.maintenance
  )
    return false;
  let total = s.retired;
  for (const [key, h] of Object.entries(s.sites)) {
    const p = +key,
      c = w.land[p];
    if (
      !h ||
      !nat(p) ||
      String(p) !== key ||
      c?.type !== "驛站" ||
      c.house || w.amenities?.sites[p] ||
      !tariffs.includes(h.rate) ||
      typeof h.open !== "boolean" ||
      ![h.wear, h.budget, h.premium, h.lost].every(nat) ||
      h.wear > Math.min(8, h.budget + h.premium) ||
      h.budget + h.premium > Math.floor(w.time / 120) * 2
    )
      return false;
    total += bill(h);
    const list = residents(w, p);
    if (
      list.length > 2 ||
      new Set(list.map((g) => g.outing!.room!.bed)).size !== list.length
    )
      return false;
  }
  if (total !== s.income || total > Math.floor(s.hours / 120) * 56)
    return false;
  for (const g of w.guests) {
    const b = g.outing?.room;
    if (b === undefined) continue;
    if (
      !b ||
      !g.outing!.rest ||
      !g.visit?.views ||
      g.visit.lodged ||
      !s.sites[g.goal] ||
      ![0, 1].includes(b.bed) ||
      !tariffs.includes(b.rate) ||
      g.budget < b.rate ||
      g.wait ||
      w.land[g.goal].queue.includes(g.id) ||
      (b.arrived !== undefined &&
        (!nat(b.arrived) ||
          b.arrived < g.visit.entered ||
          b.arrived > w.time ||
          morning(b.arrived) <= w.time ||
          g.p !== g.goal ||
          g.path.length ||
          g.t))
    )
      return false;
  }
  return true;
}
