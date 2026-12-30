import { onShift, creditFieldTask, reservePay, standbyFee } from "./shifts.ts";
import {
  gate,
  serviceRules,
  move,
  keeperSpeed,
  route,
  links,
  catalog,
  type Species,
  type World,
} from "./world.ts";
import { allocate, openLedger } from "./finance.ts";
import { supplied } from "./utilities.ts";
import { crewRoute, crewWay } from "./staffRoad.ts";
import { lesson } from "./institute.ts";

type Guide = {
  version: 1;
  since: number;
  hours: number;
  duty: boolean;
  stops: number[];
  next: number;
  rest: number;
  circuits: number;
  staff: {
    id: -9;
    p: number;
    t: number;
    path: number[];
    job: number | null;
    work: 0;
  };
  arrived?: number;
  finish?: true;
  extension?: { guest: number; until: number };
  fee: 0 | 6;
  packs: number;
  books: number;
  paid: number;
  income: number;
  trained: boolean;
  taught: Partial<Record<Species, number>>;
  last?: Species;
};
export type GuideService = Guide;
export const attendance = (s: Guide) => 8 + 8 * s.packs - s.books;
export const payrollGuide = (s: Guide) => 100 + Math.floor(s.hours / 100) * 14;
export function guidePayroll(w: World) {
  return payrollGuide(w.docent!) + (w.shifts?.導覽員?.reserve ? standbyFee + reservePay(w,"導覽員") : 0);
}
export const atBase = (s: Guide) =>
  s.staff.p === gate && !s.staff.path.length && s.staff.job === null;
export const dwell = (s: Guide) => (s.trained ? 240 : 180);
function spend(w: World, cost: number, type: "wages" | "research") {
  w.cash -= cost;
  w.spent += cost;
  allocate(w, type, cost);
}
export function recruitGuide(w: World) {
  if (!w.institute) return "請先設置研究站";
  if (w.docent) return "已聘導覽員";
  if (!supplied(w, gate)) return "研究站缺水電";
  if (w.cash < 100) return "招聘需要 $100";
  openLedger(w);
  spend(w, 100, "wages");
  w.docent = {
    version: 1,
    since: w.time,
    hours: 0,
    duty: false,
    stops: [],
    next: 0,
    rest: 0,
    circuits: 0,
    staff: { id: -9, p: gate, t: 0, path: [], job: null, work: 0 },
    fee: 6,
    packs: 0,
    books: 8,
    paid: 0,
    income: 0,
    trained: false,
    taught: {},
  };
  return "";
}
export function lockGuide(w: World, p: number) {
  const s = w.docent;
  return (
    !!s && (s.stops.includes(p) || s.staff.path.includes(p) || s.staff.p === p)
  );
}
export function planGuide(w: World, p: number) {
  const s = w.docent;
  if (!s || s.duty || !atBase(s)) return "停班並回入口後才能更改路線";
  if (!Number.isInteger(p) || w.land[p]?.type !== "觀景臺") return "請選觀景臺";
  if (s.stops.includes(p)) {
    s.stops = s.stops.filter((q) => q !== p);
    return "";
  }
  if (s.stops.length >= 3) return "至多三站，請先移除舊站";
  if (!route(w, gate, false, (q) => q === p)) return "請先接通步道";
  s.stops.push(p);
  return "";
}
export function prepare(w: World, op: "教材" | "訓練" | "改價") {
  const s = w.docent;
  if (!s || !atBase(s)) return "請等導覽員回到入口";
  if (op === "改價") {
    s.fee = s.fee ? 0 : 6;
    return "";
  }
  if (!supplied(w, gate)) return "研究站缺水電，無法裝備";
  if (op === "訓練" && s.trained) return "已完成培訓";
  if (op === "教材" && s.books > 16) return "教材上限 24 份";
  const cost = op === "教材" ? 24 : 65;
  if (w.cash < cost) return "現金不足";
  spend(w, cost, "research");
  if (op === "訓練") s.trained = true;
  else {
    s.packs++;
    s.books += 8;
  }
  return "";
}
export function toggleFinish(w: World) {
  const s = w.docent;
  if (!s || s.duty || !atBase(s)) return "停班並回入口後才能改離站方式";
  if (s.finish) delete s.finish;
  else s.finish = true;
  return "";
}

// Only the guest already observing at the deadline can finish. The next
// visitor may start on the same tick as checkout and must not extend again.
function finishing(w: World, s: Guide) {
  if (!s.finish || s.staff.job === null) return false;
  const c = w.land[s.staff.job];
  if (!s.extension) {
    const g = w.guests.find(g=>g.id===c.queue[0]);
    if (!c.service || !g?.visit || g.visit.learned || g.budget < s.fee) return false;
    s.extension = { guest:g.id, until:w.time-1+serviceRules.觀景臺.ticks-c.service };
  }
  return s.extension.until >= w.time && c.queue[0] === s.extension.guest;
}
function back(w: World, s: Guide) {
  const k = s.staff;
  if (k.job !== null) {
    const from = k.t ? k.path[0] : k.p;
    const rest = crewRoute(w, from, (p) => p === gate)!;
    k.path = k.t ? [from, ...rest] : rest;
    k.job = null;
    delete s.arrived;
  }
  delete s.extension;
  s.next = 0;
}
export function duty(w: World) {
  const s = w.docent;
  if (!s) return "尚未聘任";
  if (s.duty) {
    s.duty = false;
    back(w, s);
    return "";
  }
  if (!s.stops.length) return "請先選擇導覽站";
  if (!s.books) return "教材已用完";
  if (!atBase(s)) return "請等待返程";
  if (w.watch?.incident) return "警報尚未解除";
  s.duty = true;
  return "";
}
export function guideTick(w: World) {
  const s = w.docent!,
    k = s.staff;
  if (w.watch?.incident || !s.books) {
    s.duty = false;
    back(w, s);
  }
  if (!onShift(w,"導覽員")) { if(s.rest)s.rest--; return; }
  if (!s.duty && atBase(s)) return;
  if (!w.shifts?.導覽員?.reserve?.active && ++s.hours % 100 === 0) spend(w, 14, "wages");
  if (k.path.length) {
    move(k, keeperSpeed);
    if (!k.path.length && k.job !== null) s.arrived = w.time;
    return;
  }
  if (!s.duty) return;
  if (s.rest) {
    s.rest--;
    return;
  }
  if (s.arrived !== undefined) {
    if (w.time - s.arrived <= dwell(s) || finishing(w,s)) return;
    delete s.extension;
    if (++s.next >= s.stops.length) {
      s.circuits++;
      s.rest = 30;
      back(w, s);
      return;
    }
  }
  const p = s.stops[s.next],
    path = crewRoute(w, k.p, (q) => q === p);
  if (!path) {
    s.duty = false;
    back(w, s);
    return;
  }
  k.path = path;
  k.job = p;
  delete s.arrived;
}
export function liveGuide(w: World, p: number, guest?: number) {
  const s = w.docent;
  return (
    !!s?.duty &&
    s.books > 0 &&
    s.staff.job === p &&
    (!s.extension || s.extension.guest === guest) &&
    !w.watch?.incident &&
    s.arrived !== undefined
  );
}
// The class shares the front guest's regular lookout service. A guide arriving
// midway cannot bill a whole encounter. Unlike a powered exhibit, a printed
// field lesson can finish during a blackout.
export function guided(w: World, g: World["guests"][number], n: Species) {
  const s = w.docent,
    v = g.visit;
  if (
    !s ||
    !v ||
    v.learned ||
    !v.views ||
    !liveGuide(w, g.p, g.id) ||
    w.land[g.p].queue[0] !== g.id ||
    w.land[g.p].service !== serviceRules.觀景臺.ticks ||
    w.time - s.arrived! + 1 < serviceRules.觀景臺.ticks ||
    g.budget < s.fee
  )
    return false;
  if (!lesson(w, n, true)) return false;
  s.books--;
  creditFieldTask(w,"導覽員");
  s.last = n;
  s.taught[n] = (s.taught[n] ?? 0) + 1;
  if (s.fee) {
    s.paid++;
    g.budget -= s.fee;
    s.income += s.fee;
    w.cash += s.fee;
  }
  v.learned = true;
  v.guided = n;
  return true;
}
export function validGuide(w: World) {
  const s = w.docent;
  const reserve = w.shifts?.導覽員?.reserve;
  const visits = [
    ...w.reviews,
    ...w.guests.flatMap((g) => (g.visit ? [g.visit] : [])),
  ];
  if (s === undefined) return visits.every((v) => v.guided === undefined);
  const nat = (x: number) => Number.isSafeInteger(x) && x >= 0;
  if (
    !s ||
    s.version !== 1 ||
    !w.institute ||
    !w.finance ||
    ![
      s.since,
      s.hours,
      s.next,
      s.circuits,
      s.rest,
      s.packs,
      s.books,
      s.paid,
      s.income,
    ].every(nat) ||
    s.since + s.hours + (reserve?.worked ?? 0) > w.time ||
    s.rest > 30 ||
    s.books > 24 ||
    s.paid > attendance(s) ||
    s.income !== s.paid * 6 ||
    ![0, 6].includes(s.fee) ||
    typeof s.trained !== "boolean" ||
    typeof s.duty !== "boolean" ||
    !s.taught ||
    typeof s.taught !== "object" ||
    Array.isArray(s.taught) ||
    !Array.isArray(s.stops) ||
    s.stops.length > 3 ||
    new Set(s.stops).size !== s.stops.length ||
    !s.stops.every((p) => nat(p) && w.land[p]?.type === "觀景臺") ||
    (s.duty && !s.stops.length) ||
    s.next >= Math.max(1, s.stops.length) ||
    w.finance.totals.wages < guidePayroll(w) ||
    w.finance.totals.research < s.packs * 24 + Number(s.trained) * 65
  )
    return false;
  let sum = 0;
  for (const [n, c] of Object.entries(s.taught)) {
    if (
      !Object.hasOwn(catalog, n) ||
      !nat(c) ||
      !c ||
      c > (w.institute.cases.find((e) => e.species === n)?.lessons ?? 0) ||
      c < visits.filter((v) => v.guided === n).length
    )
      return false;
    sum += c;
  }
  if (
    sum !== attendance(s) ||
    (reserve?.completed ?? 0) > sum ||
    (reserve?.completed ?? 0) * serviceRules.觀景臺.ticks > (reserve?.worked ?? 0) ||
    (sum - (reserve?.completed ?? 0)) * serviceRules.觀景臺.ticks > s.hours ||
    sum > w.views ||
    (sum === 0
      ? s.last !== undefined
      : !s.last || !Object.hasOwn(s.taught, s.last)) ||
    visits.some(
      (v) =>
        v.guided !== undefined &&
        (!v.learned || !Object.hasOwn(s.taught, v.guided)),
    )
  )
    return false;
  const k = s.staff,
    access = (p: number) => nat(p) && w.land[p] && crewWay(w.land[p].type);
  if (
    !k ||
    k.id !== -9 ||
    k.work !== 0 ||
    !access(k.p) ||
    !Array.isArray(k.path) ||
    k.path.length >= w.land.length ||
    !Number.isFinite(k.t) ||
    k.t < 0 ||
    k.t >= 1 ||
    (!k.path.length && k.t !== 0) ||
    !k.path.every(
      (p, i) => access(p) && links(w, i ? k.path[i - 1] : k.p).includes(p),
    )
  )
    return false;
  if (s.finish !== undefined && s.finish !== true) return false;
  if (s.extension !== undefined) {
    const e = s.extension;
    if (!e || !s.finish || k.job===null || s.arrived===undefined ||
      !nat(e.guest) || !e.guest || !nat(e.until) || e.until<w.time ||
      w.time<=s.arrived+dwell(s) || e.until>=s.arrived+dwell(s)+serviceRules.觀景臺.ticks)
      return false;
    const c=w.land[k.p];
    if (e.until>w.time && (c.queue[0]!==e.guest ||
        c.service+e.until-w.time!==serviceRules.觀景臺.ticks)) return false;
    if (e.until===w.time && c.queue[0]===e.guest) return false;
  }
  if (k.job === null)
    return (
      s.next === 0 && s.arrived === undefined && (k.path.at(-1) ?? k.p) === gate
    );
  if (!s.duty || s.rest || k.job !== s.stops[s.next]) return false;
  if (k.path.length) return s.arrived === undefined && k.path.at(-1) === k.job;
  return (
    k.job === k.p &&
    s.arrived !== undefined &&
    nat(s.arrived) &&
    s.arrived > s.since &&
    w.time - s.arrived >= 0 &&
    (w.time - s.arrived <= dwell(s) || !!s.extension)
  );
}
