import { x as gridX, z as gridZ } from "./board.ts";
import {detour,amenityTick,type Detour} from "./amenities.ts";
import { offer, stay, type Booking } from "./inn.ts";
import { usedFacility, closedForRepair } from "./personnel.ts";
import {
  gate,
  route,
  serviceRules,
  guestSpeed,
  N,
  type World,
} from "./world.ts";
import { supplied } from "./utilities.ts";
import { skyAt } from "./climate.ts";
type Guest = World["guests"][number];
const kinds = ["獨行", "家庭", "朋友", "研習", "探險"] as const;
export type Outing = {
  party: number;
  kind: (typeof kinds)[number];
  size: number;
  fatigue: number;
  thirst: number;
  hunger: number;
  bladder: number;
  comfort: number;
  rest?: boolean;
  room?: Booking;
  detour?:Detour;
  regroup?: number;
  waited: number;
};
export function arriving(w: World, index = w.time / 26) {
  const kind = kinds[index % kinds.length];
  const size = kind === "獨行" ? 1 : kind === "研習" ? 3 : 2;
  return { kind, size, party: w.next };
}
export function outing(id: number, group: ReturnType<typeof arriving>): Outing {
  return {
    ...group,
    fatigue: 15 + ((id * 13) % 35),
    thirst: 20 + ((id * 11) % 32),
    hunger: 12 + ((id * 23) % 33),
    bladder: 10 + ((id * 17) % 43),
    comfort: 100,
    waited: 0,
  };
}
const cap = (x: number) => Math.max(0, Math.min(100, x));
export function needs(w: World, g: Guest) {
  const a = g.outing;
  if (!a || !g.visit || g.visit.evacuated || a.room?.arrived!==undefined) return;
  const hot = w.climate && skyAt(w.climate, w.time).temp >= 30;
  a.fatigue = cap(
    a.fatigue + (g.path.length ? 0.14 : 0.06) * (a.kind === "探險" ? 0.75 : 1),
  );
  a.thirst = cap(a.thirst + (hot ? 0.28 : 0.17));
  a.hunger = cap(a.hunger + 0.11);
  a.bladder = cap(a.bladder + 0.13);
  const queue = w.land[g.p].queue;
  const strain =
    Number(Math.max(a.fatigue, a.thirst, a.hunger, a.bladder) > 78) +
    Number(queue.length >= 5) +
    Number(!!w.rainUntil && g.path.length > 0);
  a.comfort = cap(a.comfort - 0.22 * strain);
}
export function refreshment(g: Guest) {
  const a = g.outing;
  if (!a) return;
  a.thirst = 0;
  a.bladder = cap(a.bladder + 22);
  a.hunger = cap(a.hunger - 8);
}
function lounge(w: World, g: Guest, exclude = -1) {
  let best: number[] | undefined,
    score = Infinity;
  for (const [p, c] of w.land.entries()) {
    if (w.inns?.sites[p]||w.amenities?.sites[p]||w.vet?.clinic?.site===p) continue;
    if (c.type !== "驛站" || p === exclude || closedForRepair(w, p) || !supplied(w, p) || !c.stock)
      continue;
    const booked = w.guests.filter(
      (b) => b.outing?.rest && b.goal === p,
    ).length;
    if (booked >= Math.min(serviceRules.驛站.limit, c.stock)) continue;
    const path = route(w, g.p, false, (d) => d === p);
    if (!path) continue;
    const cost = path.length / guestSpeed + booked * serviceRules.驛站.ticks;
    if (cost < score) {
      score = cost;
      best = path;
    }
  }
  if (!best) return false;
  g.goal = best.at(-1) ?? g.p;
  g.path = best;
  g.outing!.rest = true;
  return true;
}
function leave(w: World, g: Guest) {
  const a = g.outing!;
  delete a.rest;
  g.goal = gate;
  g.path = route(w, g.p, false, (d) => d === gate) ?? [];
  if (a.size > 1 && g.p !== gate) a.regroup = w.time + 85;
  if (g.visit)
    g.visit.discomfort ||=
      a.comfort < 65 || Math.max(a.bladder, a.hunger, a.fatigue, a.thirst) > 87;
}
export function finalStop(w: World, g: Guest) {
  const a = g.outing;
  if (a && w.amenities && g.phase===1) {detour(w,g);return}
  if (!a || g.phase !== 2) return;
  if (w.inns && offer(w,g)) return;
  if (w.amenities && detour(w,g)) return;
  if (Math.max(a.bladder, a.hunger, a.fatigue, a.thirst) >= 48 && lounge(w, g))
    return;
  leave(w, g);
}
export function together(w: World, g: Guest) {
  const a = g.outing;
  if (!a?.regroup) return false;
  if (
    w.time < a.regroup &&
    w.guests.some(
      (b) => b.outing?.party === a.party && (b.phase < 2 || b.outing.rest),
    )
  ) {
    a.waited++;
    return true;
  }
  delete a.regroup;
  return false;
}
export function restTick(w: World, g: Guest) {
  const a = g.outing;
  if (!a?.rest) return false;
  if (a.detour) {
    const state=amenityTick(w,g);
    if(state==="離開"||(state==="失敗"&&!lounge(w,g,g.p)))leave(w,g);
    return true;
  }
  if (a.room) {
    const state=stay(w,g);
    if(state==="退房" || (state==="失敗"&&!lounge(w,g,g.p))) leave(w,g);
    return true;
  }
  const c = w.land[g.p];
  const failed =
    !c.stock ||
    closedForRepair(w, g.p) || !supplied(w, g.p) ||
    (c.queue.length >= 4 && !c.queue.includes(g.id)) ||
    g.wait >= 150;
  if (!failed) {
    if (!c.queue.includes(g.id)) c.queue.push(g.id);
    g.wait++;
    if (c.queue[0] !== g.id) {
      a.waited++;
      return true;
    }
    if (++c.service < serviceRules.驛站.ticks) return true;
    c.stock--;
    c.rested = (c.rested ?? 0) + 1;
    if (w.personnel) usedFacility(w, g.p);
    a.bladder = 0;
    a.hunger = 0;
    a.thirst = 0;
    a.fatigue = 0;
    a.comfort = cap(a.comfort + 35);
    if (g.visit) g.visit.rested = true;
  }
  if (c.queue[0] === g.id) c.service = 0;
  c.queue = c.queue.filter((id) => id !== g.id);
  g.wait = 0;
  if (!failed || !lounge(w, g, g.p)) leave(w, g);
  return true;
}
export function validOutings(w: World) {
  if (w.parties !== undefined && w.parties !== true) return false;
  const map = new Map<number, Outing>();
  for (const g of w.guests) {
    const o = g.outing;
    if (o === undefined) continue;
    if (
      !o ||
      !g.visit ||
      !kinds.includes(o.kind) ||
      !Number.isSafeInteger(o.party) ||
      o.party < 1 ||
      g.id < o.party ||
      g.id >= o.party + o.size ||
      o.size !== (o.kind === "獨行" ? 1 : o.kind === "研習" ? 3 : 2) ||
      ![o.thirst, o.bladder, o.fatigue, o.hunger, o.comfort].every(
        (n) => Number.isFinite(n) && n >= 0 && n <= 100,
      ) ||
      !Number.isSafeInteger(o.waited) ||
      o.waited < 0 ||
      o.waited > w.time ||
      (o.rest !== undefined &&
        (o.rest !== true ||
          (g.phase !== 2 && !(g.phase===1&&o.detour)) ||
          w.land[g.goal].type !== "驛站" ||
          (!!w.inns?.sites[g.goal]!==!!o.room) ||
          g.visit.rested ||
          g.visit.evacuated)) ||
      (o.regroup !== undefined &&
        (!Number.isSafeInteger(o.regroup) ||
          g.phase !== 2 ||
          g.goal !== gate ||
          o.regroup < w.time ||
          o.regroup > w.time + 85))
    )
      return false;
    const first = map.get(o.party);
    if (first && first.kind !== o.kind) return false;
    map.set(o.party, o);
  }
  for (const [p, c] of w.land.entries()) {
    if (c.type !== "驛站") {
      if (c.rested !== undefined) return false;
      continue;
    }
    if (
      (c.rested !== undefined &&
        (!Number.isSafeInteger(c.rested) ||
          c.rested < 0 ||
          c.rested > w.time / 30)) ||
      c.service >= 30 ||
      c.queue.length > 4 ||
      (!c.queue.length && c.service) ||
      c.queue.some(
        (id) =>
          !w.guests.find((g) => g.id === id && g.goal === p && g.outing?.rest),
      )
    )
      return false;
  }
  return true;
}
export function outingReport(w: World) {
  const groups = w.guests.flatMap((g) => (g.outing ? [g.outing] : []));
  const avg = (k: "fatigue" | "bladder" | "hunger" | "thirst" | "comfort") =>
    groups.length
      ? Math.round(groups.reduce((a, g) => a + g[k], 0) / groups.length)
      : "—";
  return [
    "分組遊園 · " +
      (w.parties ? "開放" : "關閉") +
      "　" +
      new Set(groups.map((o) => o.party)).size +
      " 組 " +
      groups.length +
      " 人",
    kinds
      .map((k) => k + " " + groups.filter((o) => o.kind === k).length)
      .join("　"),
    "平均疲勞 " +
      avg("fatigue") +
      "　口渴 " +
      avg("thirst") +
      "　飢餓 " +
      avg("hunger") +
      "\n如廁需求 " +
      avg("bladder") +
      "　舒適 " +
      avg("comfort") +
      "　等同伴 " +
      groups.filter((a) => a.regroup).length,
    "建造 → 遊客服務設施 → 驛站。每次免費休息、飲水、點心及如廁消耗一份補給，滿四人時改道。",
    ...w.land.flatMap((c, p) =>
      c.type === "驛站" && !w.inns?.sites[p] && !w.amenities?.sites[p] && w.vet?.clinic?.site!==p
        ? [
            "(" +
              (gridX(p) + 1) +
              "," +
              (gridZ(p) + 1) +
              ") " +
              (!route(w, gate, false, (d) => d === p)
                ? "未連通"
                : closedForRepair(w, p) ? "故障 · 請至員工管理" : !supplied(w, p)
                  ? "停水電"
                  : !c.stock
                    ? "待補給"
                    : "服務中") +
              " · 庫存 " +
              c.stock +
              " · 排隊 " +
              c.queue.length +
              " · 已服務 " +
              (c.rested ?? 0),
          ]
        : [],
    ),
  ].join("\n");
}
