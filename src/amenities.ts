import { near } from "./board.ts";
import { creditFieldTask } from "./shifts.ts";
import { assistedTicks, atCounter, validVendor, type Vendor } from "./vendor.ts";
import { postSite } from "./register.ts";
import {
  edit,
  gate,
  route,
  guestSpeed,
  deliveryPath,
  type World,
} from "./world.ts";
import { compareAccess } from "./brush.ts";
import { discard, cleaningLock } from "./cleaning.ts";
import { closedForRepair, usedFacility } from "./personnel.ts";
import { allocate, openLedger } from "./finance.ts";
import { supplied, invalidateGrid } from "./utilities.ts";
import { prices } from "./gift.ts";
export const services = {
  公廁: { cost: 80, ticks: 24, need: "bladder" },
  飲水站: { cost: 40, ticks: 13, need: "thirst" },
  鮮果攤: { cost: 120, ticks: 20, need: "hunger" },
} as const;
export type Use = keyof typeof services;
type Guest = World["guests"][number];
type Recordings = { served: number; income: number };
export type Station = Recordings & {
  kind: Use;
  open: boolean;
  fee: number;
  limit: number;
  lost: number;
  assisted?: number;
};
export type Amenities = Recordings & {
  version: 1;
  vendor?: Vendor;
  sites: Record<number, Station>;
  retired: Recordings;
  installed: number;
};
export type Detour = { resume?: number; retry: boolean };
export const fees = [0, 2, 4];
export const reservations = (w: World, p: number) =>
  w.guests.filter((g) => g.outing?.detour && g.goal === p).length;
export function stationPlot(w: World, p: number) {
  const c = w.land[p];
  if (
    !Number.isSafeInteger(p) ||
    !c ||
    w.vet?.clinic?.site===p ||
    !["草地", "驛站"].includes(c.type) ||
    c.house ||
    w.inns?.sites[p] ||
    w.amenities?.sites[p]
  )
    return { error: "請選空地或一般驛站，旅宿和模組建築不可改裝" } as const;
  if (
    w.guests.some((g) => g.p === p || g.goal === p || g.path.includes(p)) ||
    [
      w.keeper,
      w.personnel?.staff, w.personnel?.partner?.staff,
      w.cleaning?.staff,
      w.docent?.staff, w.amenities?.vendor?.staff,
      w.vet?.staff,
      w.watch?.officer,
    ].some((k) => k && (k.p === p || k.path.includes(p))) ||
    w.keeper?.job === p ||
    w.personnel?.staff.job === p || w.personnel?.partner?.staff.job === p
  )
    return { error: "仍有訪客或員工使用中" } as const;
  const next = structuredClone(w);
  openLedger(next);
  if (c.type === "草地") {
    const entrance=near(p,w).find(q=>["步道","入口"].includes(w.land[q].type)&&Math.abs(c.h-w.land[q].h)<=1&&route(w,gate,false,n=>n===q));
    if(w.land.length>225&&entrance!==undefined)next.land[p].front=entrance;
    else if(w.land.length>225)return {error:"請在連通入口的步道旁設站"} as const;
    const error = edit(next, p, "驛站") || compareAccess(w, next);
    if (error) return { error } as const;
  }
  if (!route(next, gate, false, (n) => n === p) || !deliveryPath(next, gate, p))
    return { error: "需銜接入口及補給路線" } as const;
  return {world:next} as const;
}
export function amenityPlan(w: World, p: number, kind: Use) {
  if (!Object.hasOwn(services, kind)) return {error:"請選有效設施"} as const;
  const q=stationPlot(w,p);
  if(!q.world)return {error:q.error} as const;
  const next=q.world;
  const cost = services[kind].cost;
  if (next.cash < cost) return { error: "安裝資金不足" } as const;
  const a = (next.amenities ??= {
    version: 1,
    sites: {},
    income: 0,
    served: 0,
    installed: 0,
    retired: { income: 0, served: 0 },
  });
  a.installed += cost;
  a.sites[p] = {
    kind,
    fee: kind === "公廁" ? 0 : kind === "鮮果攤" ? 4 : 2,
    limit: 4,
    open: true,
    income: 0,
    served: 0,
    lost: 0,
  };
  next.cash -= cost;
  next.spent += cost;
  allocate(next, "construction", cost, p);
  invalidateGrid(next);
  return { world: next, cost: next.spent - w.spent } as const;
}
export function revert(w: World, p: number) {
  const a = w.amenities,
    s = a?.sites[p];
  if (!a || !s || s.open || reservations(w, p) || w.land[p].queue.length)
    return "請先暫停服務並等待使用者離開";
  if (w.cleaning) {
    const why = cleaningLock(w, p);
    if (why) return why;
  }
  const v=a.vendor;
  if(v && (v.site===p || v.staff.p===p || v.staff.path.includes(p))) return "請先召回果攤員並等待離開";
  a.retired.income += s.income;
  a.retired.served += s.served;
  delete a.sites[p];
  invalidateGrid(w);
  return "";
}
export function configure(w: World, p: number, fee: number, limit: number) {
  const s = w.amenities?.sites[p];
  if (!s || !fees.includes(fee) || ![2, 4].includes(limit))
    return "請選有效費用與容量";
  if (reservations(w, p)) return "已有人預訂，請等候或暫停服務";
  s.fee = fee;
  s.limit = limit;
  return "";
}
export function problem(w: World, p: number) {
  const s = w.amenities?.sites[p];
  if (!s?.open) return "暫停服務";
  if (!supplied(w, p)) return "停水電";
  if (closedForRepair(w, p)) return "待維修";
  if (!w.land[p].stock) return "缺料";
  if ((w.cleaning?.sites[p]?.loose ?? 0) >= 4) return "待清掃";
  return "";
}
// Incoming bookings count toward both available stock and the advertised line limit.
export function detour(w: World, g: Guest, exclude = -1) {
  const o = g.outing!;
  if (!w.amenities || o.room || o.regroup || g.visit?.evacuated) return false;
  const resume = g.phase === 1 ? (o.detour?.resume ?? g.goal) : undefined;
  const shop = resume !== undefined ? w.land[resume].gift : undefined;
  const reserved = resume === undefined ? 0 : shop ? prices[shop.product] : 12;
  let best: { p: number; score: number; path: number[] } | undefined;
  for (const [id, s] of Object.entries(w.amenities.sites)) {
    const p = +id,
      rule = services[s.kind],
      need = o[rule.need];
    if (
      p === exclude ||
      need < 48 ||
      g.budget < s.fee + reserved ||
      problem(w, p)
    )
      continue;
    if (resume !== undefined && s.kind !== "飲水站") continue;
    const n = reservations(w, p);
    if (n >= Math.min(s.limit, w.land[p].stock)) continue;
    const path = route(w, g.p, false, (d) => d === p);
    if (!path) continue;
    const score =
      path.length / guestSpeed + (n + 1) * (atCounter(w,p)?assistedTicks:rule.ticks) + s.fee * 5 - need * 2;
    if (!best || best.score > score) best = { score, path, p };
  }
  if (!best) return false;
  o.detour = {
    retry: exclude !== -1,
    ...(resume !== undefined ? { resume } : {}),
  };
  o.rest = true;
  g.goal = best.p;
  g.path = best.path;
  return true;
}
export function amenityTick(w: World, g: Guest) {
  const a = w.amenities!,
    o = g.outing!,
    request = o.detour!,
    p = g.p,
    c = w.land[p],
    s = a.sites[p],
    rule = services[s.kind];
  const fail =
    !!problem(w, p) ||
    g.wait >= 125 ||
    g.budget < s.fee ||
    (!c.queue.includes(g.id) && c.queue.length >= s.limit);
  if (!fail) {
    if (!c.queue.includes(g.id)) c.queue.push(g.id);
    g.wait++;
    if (c.queue[0] !== g.id) {
      o.waited++;
      return "等待";
    }
    const assisted=atCounter(w,p);
    if (++c.service < (assisted?assistedTicks:rule.ticks)) return "等待";
    if (assisted) {
      a.vendor!.served++;
      creditFieldTask(w,"果攤員");
      s.assisted=(s.assisted??0)+1;
    }
    c.stock--;
    c.amenityUses = (c.amenityUses ?? 0) + 1;
    s.served++;
    a.served++;
    s.income += s.fee;
    a.income += s.fee;
    g.budget -= s.fee;
    w.cash += s.fee;
    if (s.fee) postSite(w, "amenities", p, s.fee);
    if (w.personnel) usedFacility(w, p);
    if (w.cleaning) discard(w, p);
    o[rule.need] = 0;
    if (s.kind === "飲水站") o.bladder = Math.min(100, o.bladder + 12);
    o.comfort = Math.min(100, o.comfort + 14);
  } else s.lost++;
  if (c.queue[0] === g.id) c.service = 0;
  c.queue = c.queue.filter((id) => g.id !== id);
  g.wait = 0;
  if (fail && !request.retry && detour(w, g, p)) return "改道";
  delete o.rest;
  delete o.detour;
  if (request.resume !== undefined) {
    const n = request.resume,
      path = route(w, p, false, (d) => d === n);
    if (path && ["茶屋", "禮品店"].includes(w.land[n].type)) {
      g.path = path;
      g.goal = n;
      return "回程";
    }
    g.phase = 2;
  }
  if (!fail && g.visit) g.visit.rested = true;
  return fail ? "失敗" : "離開";
}
const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
const valid = (r: Recordings) =>
  !!r &&
  nat(r.income) &&
  nat(r.served) &&
  r.income <= 4 * r.served &&
  r.income % 2 === 0;
export function validAmenities(w: World) {
  const a = w.amenities;
  if (a === undefined)
    return (
      w.land.every((c) => c.amenityUses === undefined) &&
      !w.guests.some((g) => g.outing?.detour !== undefined)
    );
  if (
    !a ||
    !w.finance ||
    a.version !== 1 ||
    !valid(a) ||
    !valid(a.retired) ||
    !nat(a.installed) ||
    !a.installed ||
    a.installed % 40 ||
    a.installed > w.finance.totals.construction ||
    !a.sites ||
    typeof a.sites !== "object" ||
    Array.isArray(a.sites)
  )
    return false;
  // Wear survives a conversion back to an ordinary lodge. Keep its actual
  // usage count until the physical structure is demolished.
  let retained = 0;
  for (const c of w.land)
    if (c.amenityUses !== undefined) {
      if (
        c.type !== "驛站" ||
        !nat(c.amenityUses) ||
        !c.amenityUses ||
        c.amenityUses * 13 > w.time
      )
        return false;
      retained += c.amenityUses;
    }
  if (retained > a.served) return false;
  let assisted=0;
  let income = a.retired.income,
    served = a.retired.served,
    cost = 0;
  for (const [id, s] of Object.entries(a.sites)) {
    const p = +id,
      c = w.land[p];
    if (
      !nat(p) ||
      String(p) !== id ||
      c?.type !== "驛站" ||
      w.inns?.sites[p] ||
      c.house ||
      !valid(s) ||
      !nat(s.lost) ||
      (s.assisted!==undefined && (s.kind!=="鮮果攤" || !nat(s.assisted) || !s.assisted || s.assisted>s.served)) ||
      !Object.hasOwn(services, s.kind) ||
      !fees.includes(s.fee) ||
      ![2, 4].includes(s.limit) ||
      typeof s.open !== "boolean" ||
      s.served * services[s.kind].ticks > w.time + (s.kind==="鮮果攤" ? Math.min(s.served,a.vendor?.served??0)*(services.鮮果攤.ticks-assistedTicks) : 0) ||
      s.served > (c.amenityUses ?? 0) ||
      c.queue.length > s.limit ||
      c.service >= services[s.kind].ticks ||
      reservations(w, p) > s.limit
    )
      return false;
    income += s.income;
    assisted+=s.assisted??0;
    served += s.served;
    cost += services[s.kind].cost;
  }
  if (assisted>(a.vendor?.served??0) || !validVendor(w)) return false;
  if (cost > a.installed || income !== a.income || served !== a.served)
    return false;
  for (const g of w.guests) {
    const o = g.outing,
      d = o?.detour,
      s = a.sites[g.goal];
    if (d === undefined) {
      if (o?.rest && s) return false;
      continue;
    }
    if (
      !d ||
      !s ||
      !o?.rest ||
      o.room ||
      typeof d.retry !== "boolean" ||
      g.budget < s.fee
    )
      return false;
    if (
      d.resume !== undefined
        ? !nat(d.resume) ||
          !w.land[d.resume] ||
          g.phase !== 1 ||
          s.kind !== "飲水站"
        : g.phase !== 2
    )
      return false;
  }
  return true;
}
