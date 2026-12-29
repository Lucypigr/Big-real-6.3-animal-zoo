import {nearRope} from "./balloon.ts";
import {prices} from "./gift.ts";
import { authorized,demand,travelStep,travelTime,validDriver,type Driver } from "./drive.ts";
import { allocate } from "./finance.ts";
import { weatherHold } from "./hazards.ts";
import { evacuating } from "./safety.ts";
import { gate, guestSpeed, N, route, x, z, type World } from "./world.ts";

type Guest = World["guests"][number];
type Pair<T> = [T, T];
type Booking = { id: number; since: number };
type Station = 0 | 1;
const both = [0, 1] as const;
export const cabinSeats = 3,
  queueSpace = 6,
  wearLimit = 18,
  serviceCost = 58,
  runCost = 4;
export const cableFares = [6, 10, 14],
  dwellTimes = [8, 16, 28];
export type CableLine = {
  driver?: Driver;
  stops: Pair<number>;
  fare: number;
  dwell: number;
  wear: number;
  wait: number;
  // Both counterbalanced cabins start and finish together. side is the
  // physical berth of the blue cabin while stopped; elapsed is in ticks.
  side: Station;
  elapsed: number;
  mode: "停駛" | "候車" | "運行" | "折返" | "待修" | "欠費" | "風停";
  queue: Pair<Booking[]>;
  riders: Pair<number[]>;
};
export type Cable = {
  version: 1;
  income: number;
  costs: number;
  trips: number;
  completed: number;
  cancelled: number;
  services: number;
  line?: CableLine;
};
const other = (i: Station): Station => (i === 0 ? 1 : 0);
const span = (a: number, b: number) => Math.hypot(x(a) - x(b), z(a) - z(b));
export const distance = (l: CableLine) => span(...l.stops) * 3;
export const duration = (l: CableLine) => Math.ceil(distance(l) * 1.35) + 12;
const quote = (a: number, b: number) => 420 + Math.ceil(21 * span(a, b));
export function survey(w: World, a: number, b: number) {
  if (![a, b].every((p) => Number.isInteger(p) && w.land[p]?.type === "步道"))
    return { error: "纜車塔須設在步道上" } as const;
  if(w.shelters?.sites[a]||w.shelters?.sites[b])return {error:"站位須避開避難處"} as const;
  if(w.balloon?.line&&nearRope(w.balloon.line.site,a,b))return {error:"纜線須避開繫留氣球"} as const;
  const length = span(a, b);
  if (length < 3) return { error: "兩站直線距離至少 9 公尺" } as const;
  if (![a, b].every((p) => route(w, gate, false, (d) => d === p)))
    return { error: "兩站都要有返回入口的步行備援路線" } as const;
  return { metres: Math.round(3 * length), cost: quote(a, b) } as const;
}
export function scenicSpan(w: World) {
  const stops = w.land.flatMap((c, p) =>
    c.type === "步道" && !w.shelters?.sites[p] && route(w, gate, false, (d) => d === p) ? [p] : [],
  );
  let best: Pair<number> | undefined,
    max = 0;
  for (const a of stops)
    for (const b of stops) {
      const d = span(a, b);
      if (b > a && d >= 3 && d > max && !(w.balloon?.line&&nearRope(w.balloon.line.site,a,b))) {
        max = d;
        best = [a, b];
      }
    }
  return best;
}
function pay(w: World, n: number) {
  w.spent += n;
  w.cash -= n;
  w.cable!.costs += n;
  allocate(w, "transport", n);
}
export function buildCable(w: World, a: number, b: number) {
  if (evacuating(w) || weatherHold(w)) return "警戒期間不可架設纜線";
  if (w.cable?.line) return "已有纜車，改線請先拆除";
  const plan = survey(w, a, b);
  if (plan.cost === undefined) return plan.error;
  if (w.cash < plan.cost) return "尚缺 $" + (plan.cost - w.cash);
  w.cable ??= {
    version: 1,
    costs: 0,
    income: 0,
    completed: 0,
    cancelled: 0,
    services: 0,
    trips: 0,
  };
  pay(w, plan.cost);
  w.cable.line = {
    stops: [a, b],
    fare: 6,
    dwell: 8,
    wear: 0,
    wait: 0,
    side: 0,
    elapsed: 0,
    mode: "停駛",
    queue: [[], []],
    riders: [[], []],
  };
  return "";
}
export const live = (l: CableLine) =>
  l.mode === "候車" || l.mode === "運行" || l.mode === "折返";
export function cableBooked(l: CableLine, id: number) {
  return both.some(
    (i) => l.riders[i].includes(id) || l.queue[i].some((q) => q.id === id),
  );
}
function abandon(t: Cable, reason: CableLine["mode"]) {
  const l = t.line!;
  for (const i of both) {
    t.cancelled += l.queue[i].length + l.riders[i].length;
    l.queue[i] = [];
    l.riders[i] = [];
  }
  delete l.driver;
  l.mode = reason;
  l.wait = l.elapsed = 0;
}
export function suspendCable(w: World) {
  const t = w.cable,
    l = t?.line;
  if (!t || !l || !live(l)) return;
  // No fare is collected on an interrupted journey. At any instant a
  // passenger's fallback walking itinerary remains anchored at the origin.
  delete l.driver;
  if (!l.elapsed) {
    abandon(t, weatherHold(w) ? "風停" : "停駛");
    return;
  }
  l.mode = "折返";
  for (const i of both) {
    t.cancelled += l.queue[i].length;
    l.queue[i] = [];
  }
}
export function switchCable(w: World) {
  const l = w.cable?.line;
  if (!l) return "請先架設纜線";
  if (l.mode === "折返") return "等車廂平安返站後才能重新啟動";
  if (live(l)) {
    suspendCable(w);
    return "";
  }
  if (evacuating(w) || weatherHold(w)) return "撤離或強風期間禁航";
  if (l.wear >= wearLimit) return "先檢修鋼索";
  if (w.cash < runCost) return "尚缺發車費";
  l.mode = "候車";
  return "";
}
export function cableTerms(w: World, fare: number, dwell: number) {
  const l = w.cable?.line;
  if (!l || live(l)) return "請先停駛";
  if (!cableFares.includes(fare) || !dwellTimes.includes(dwell))
    return "無效的營運設定";
  l.fare = fare;
  l.dwell = dwell;
  return "";
}
export function maintainCable(w: World) {
  const l = w.cable?.line;
  if (!l || live(l)) return "請先停駛";
  if (!l.wear) return "鋼索不需保養";
  if (w.cash < serviceCost) return "保養資金不足";
  if (weatherHold(w)) return "風災期間禁止登塔";
  pay(w, serviceCost);
  w.cable!.services++;
  l.wear = 0;
  l.mode = "停駛";
  return "";
}
export function dismantleCable(w: World) {
  const t = w.cable;
  if (!t?.line || live(t.line)) return "請先安全停駛";
  if (weatherHold(w)) return "風災期間禁止登塔";
  delete t.line;
  return "";
}
function approach(w: World, l: CableLine, i: Station, g: Guest) {
  if (
    g.t ||
    g.wait ||
    g.outing?.regroup ||
    g.outing?.detour ||
    g.path.length < 3 ||
    g.p !== l.stops[i] ||
    g.budget < l.fare + (g.outing?.room?.rate ?? 0) + (g.phase === 1 ? (w.land[g.goal]?.gift ? prices[w.land[g.goal].gift!.product] : 12) : 0)
  )
    return;
  const lastLeg = route(w, l.stops[other(i)], false, (p) => p === g.goal);
  if (!lastLeg) return;
  // Compare the existing trip to a direct aerial cut plus its last-mile walk.
  const saved = (g.path.length - lastLeg.length) / guestSpeed;
  const span = travelTime(l, duration(l));
  const wait =
    l.mode === "運行" ? travelTime(l, duration(l) - l.elapsed) + l.dwell : l.wait || l.dwell;
  const next = l.queue[i].length >= cabinSeats ? span + l.dwell : 0;
  const scenic = g.outing?.kind === "探險" ? 18 : 0;
  return saved + scenic > span + wait + next + l.fare * (1 + (g.id % 4));
}
export function cableTick(w: World, shuttle?: Set<number>) {
  const t = w.cable!,
    l = t.line!;
  if (!live(l)) return;
  if (weatherHold(w) || evacuating(w)) suspendCable(w);
  if (!live(l)) return;
  const reserved = new Set<number>(),
    guests = new Map(w.guests.map((g) => [g.id, g]));
  for (const i of both) for (const id of l.riders[i]) reserved.add(id);
  if (l.mode === "折返") {
    if (--l.elapsed === 0)
      abandon(
        t,
        weatherHold(w) ? "風停" : l.wear >= wearLimit ? "待修" : "停駛",
      );
    return reserved;
  }
  if (l.mode === "運行" && travelStep(l) && ++l.elapsed === duration(l)) {
    for (const i of both) {
      const dest = l.stops[other(i)];
      for (const id of l.riders[i]) {
        const g = guests.get(id)!;
        g.p = dest;
        g.path = route(w, dest, false, (d) => d === g.goal)!;
        delete g.walk;
        g.budget -= l.fare;
        t.completed++;
        w.cash += l.fare;
        t.income += l.fare;
        if (g.outing) {
          g.outing.fatigue = Math.max(0, g.outing.fatigue - 12);
          g.outing.comfort = Math.min(100, g.outing.comfort + 5);
        }
      }
      l.riders[i] = [];
    }
    l.side = other(l.side);
    l.elapsed = 0;
    l.mode = "候車";
    if (l.wear >= wearLimit) {
      abandon(t, "待修");
      return reserved;
    }
  }
  const released = new Set<number>();
  for (const i of both)
    l.queue[i] = l.queue[i].filter((q) => {
      if (w.time - q.since >= 110) {
        released.add(q.id);
        t.cancelled++;
        return false;
      }
      reserved.add(q.id);
      return true;
    });
  if (l.driver && !demand(l)) delete l.driver.permit;
  for (const g of w.guests) {
    if(g.boatPass&&(w.boat?.line?.riders.includes(g.id)||w.boat?.line?.queue.some(q=>q.id===g.id)))continue;
    if(g.skyPass&&(w.balloon?.line?.riders.includes(g.id)||w.balloon?.line?.queue.some(q=>q.id===g.id)))continue;
    if (shuttle?.has(g.id) || reserved.has(g.id) || released.has(g.id))
      continue;
    for (const i of both)
      if (l.queue[i].length < queueSpace && approach(w, l, i, g)) {
        reserved.add(g.id);
        l.queue[i].push({ id: g.id, since: w.time });
        break;
      }
  }
  if (l.mode === "候車" && (l.queue[0].length || l.queue[1].length)) {
    if (!l.wait) l.wait = l.dwell;
    if (l.wait === 1 && !authorized(l)) return reserved;
    if (--l.wait === 0) {
      if (w.cash < runCost) {
        abandon(t, "欠費");
        return reserved;
      }
      pay(w, runCost);
      l.wear++;
      t.trips++;
      l.mode = "運行";
      for (const i of both)
        l.riders[i] = l.queue[i].splice(0, cabinSeats).map((a) => a.id);
    }
  } else l.wait = 0;
  return reserved;
}
const nat = (x: number) => Number.isSafeInteger(x) && x >= 0;
const pair = (a: unknown) => Array.isArray(a) && a.length === 2;
export function validCable(w: World) {
  const t = w.cable;
  if (t === undefined) return true;
  if (
    !t ||
    t.version !== 1 ||
    ![t.costs, t.income, t.completed, t.cancelled, t.services, t.trips].every(
      nat,
    ) ||
    t.costs > w.spent ||
    t.services > t.trips ||
    t.completed > 2 * cabinSeats * t.trips ||
    t.income < 6 * t.completed ||
    t.income > 14 * t.completed ||
    (t.income - 6 * t.completed) % 4
  )
    return false;
  const l = t.line;
  if (l !== undefined && (!l || !pair(l.stops) || !survey(w, ...l.stops).cost))
    return false;
  if (
    t.costs <
    (l ? quote(...l.stops) : 483) + runCost * t.trips + serviceCost * t.services
  )
    return false;
  if (l === undefined) return true;
  if (
    !["運行", "折返", "停駛", "候車", "待修", "欠費", "風停"].includes(
      l.mode,
    ) ||
    ![0, 1].includes(l.side) ||
    !cableFares.includes(l.fare) ||
    !dwellTimes.includes(l.dwell) ||
    !nat(l.wear) ||
    l.wear > Math.min(wearLimit, t.trips) ||
    !nat(l.elapsed) ||
    l.elapsed >= duration(l) ||
    !nat(l.wait) ||
    l.wait >= l.dwell ||
    (l.wait && l.mode !== "候車") ||
    (l.elapsed && l.mode !== "運行" && l.mode !== "折返") ||
    (!l.elapsed && l.mode === "折返") ||
    (l.mode === "待修" && l.wear < wearLimit) ||
    (l.mode === "候車" && l.wear === wearLimit) ||
    (evacuating(w) && live(l) && l.mode !== "折返") ||
    !pair(l.queue) ||
    !pair(l.riders)
  )
    return false;
  const seen = new Set<number>();
  const bus = w.transport?.line;
  const claim = (i: Station, id: number) => {
    if (
      !nat(id) ||
      seen.has(id) ||
      bus?.onboard.includes(id) ||
      bus?.queue.some((q) => q.some((r) => r.id === id))
    )
      return false;
    seen.add(id);
    const g = w.guests.find((g) => g.id === id);
    return (
      !!g &&
      g.p === l.stops[i] &&
      !g.t &&
      !g.wait &&
      g.budget >= l.fare &&
      g.path.at(-1) === g.goal
    );
  };
  let seats = 0;
  for (const i of both) {
    const q = l.queue[i],
      r = l.riders[i];
    if (
      !Array.isArray(q) ||
      q.length > queueSpace ||
      !Array.isArray(r) ||
      r.length > cabinSeats ||
      (r.length && l.mode !== "運行" && l.mode !== "折返") ||
      (q.length && l.mode !== "候車" && l.mode !== "運行")
    )
      return false;
    let prev = -1;
    for (const a of q) {
      if (
        !a ||
        !claim(i, a.id) ||
        !nat(a.since) ||
        a.since < prev ||
        a.since > w.time ||
        w.time - a.since >= 110
      )
        return false;
      prev = a.since;
    }
    for (const id of r) if (!claim(i, id)) return false;
    seats += r.length;
  }
  return (
    validDriver(l) &&
    (l.mode === "運行" || l.mode === "折返") === !!seats &&
    t.completed + seats <= 2 * cabinSeats * t.trips
  );
}
