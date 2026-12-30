import { prices } from "./gift.ts";
import {
  edit,
  gate,
  near,
  route,
  x,
  z,
  toolCost,
  type World,
} from "./world.ts";
import { allocate, openLedger } from "./finance.ts";
import { compareAccess } from "./brush.ts";
import { evacuating } from "./safety.ts";
import { weatherHold, submerged } from "./hazards.ts";
import { skyAt } from "./climate.ts";
export const fares = [8, 12, 16],
  wearLimit = 9,
  reelCost = 6,
  repairCost = 44,
  capacity = 3;
export const boarding = 8,
  ascent = 30,
  loiter = 24,
  flight = boarding + ascent * 2 + loiter + boarding;
const dwell = 20,
  limit = 6;
export type Mooring = {
  site: number;
  stop: number;
  mode: "停航" | "候乘" | "升空" | "回收" | "風停" | "待修" | "欠費";
  fare: number;
  wear: number;
  elapsed: number;
  queue: { id: number; since: number }[];
  riders: number[];
};
export type Balloon = {
  version: 1;
  income: number;
  costs: number;
  trips: number;
  served: number;
  cancelled: number;
  repairs: number;
  builds: number;
  line?: Mooring;
};
export const operating = (l: Mooring) =>
  ["候乘", "升空", "回收"].includes(l.mode);
export function height(t: number) {
  const r = Math.min(
    1,
    Math.max(0, (Math.min(t, flight - t) - boarding) / ascent),
  );
  return 9 * r * r * (3 - 2 * r);
}
export function hold(w: World, stop: number) {
  if (evacuating(w)) return "緊急撤離";
  if (weatherHold(w) || submerged(w, stop)) return "風災或積水";
  if (w.climate) {
    const sky = skyAt(w.climate, w.time);
    if (sky.wind >= 11 || ["暴雨", "降雪", "晨霧"].includes(sky.weather))
      return "強風或低能見度";
  }
  return "";
}
export function nearRope(p: number, a: number, b: number) {
  const dx = x(b) - x(a),
    dz = z(b) - z(a),
    t = Math.min(
      1,
      Math.max(
        0,
        ((x(p) - x(a)) * dx + (z(p) - z(a)) * dz) / (dx * dx + dz * dz || 1),
      ),
    );
  return Math.hypot(x(p) - x(a) - t * dx, z(p) - z(a) - t * dz) < 1.35;
}
function access(w: World, site: number, stop: number) {
  return (
    Number.isSafeInteger(site) &&
    Number.isSafeInteger(stop) &&
    near(site, w).includes(stop) &&
    !w.shelters?.sites[stop] &&
    w.land[stop]?.type === "步道" &&
    w.land[site]?.h === w.land[stop].h &&
    !!route(w, gate, false, (n) => n === stop) &&
    !(w.cable?.line && nearRope(site, ...w.cable.line.stops))
  );
}
export function groundPlan(
  w: World,
  site: number,
  stop: number,
  remove = false,
) {
  const current = w.balloon?.line;
  const error = hold(w, stop);
  if (error) return { error } as const;
  if (remove) {
    if (
      !current ||
      current.site !== site ||
      current.stop !== stop ||
      operating(current)
    )
      return { error: "請先降落停航" } as const;
  } else {
    if (current) return { error: "請先拆除既有繫留坪" } as const;
    if (w.land[site]?.type !== "草地" || !access(w, site, stop))
      return { error: "需緊鄰入口連通的同高步道，並避開纜線" } as const;
  }
  const next = structuredClone(w);
  openLedger(next);
  const t = (next.balloon ??= {
    version: 1,
    income: 0,
    costs: 0,
    trips: 0,
    served: 0,
    cancelled: 0,
    repairs: 0,
    builds: 0,
  });
  if (remove) delete t.line;
  else {
    t.builds++;
    t.line = {
      site,
      stop,
      mode: "停航",
      fare: 12,
      elapsed: 0,
      wear: 0,
      queue: [],
      riders: [],
    };
  }
  const tool = remove ? "拆除" : "繫留坪";
  const reason = edit(next, site, tool) || compareAccess(w, next);
  if (reason) return { error: reason } as const;
  t.costs += toolCost(tool);
  return { world: next } as const;
}
function charge(w: World, amount: number) {
  w.balloon!.costs += amount;
  w.cash -= amount;
  w.spent += amount;
  allocate(w, "transport", amount);
}
function clear(w: World, mode: Mooring["mode"]) {
  const t = w.balloon!,
    l = t.line!;
  t.cancelled += l.queue.length + l.riders.length;
  l.queue = [];
  l.riders = [];
  l.elapsed = 0;
  l.mode = mode;
}
export function land(w: World) {
  const t = w.balloon,
    l = t?.line;
  if (!t || !l || !operating(l) || l.mode === "回收") return;
  if (!l.riders.length) {
    clear(w, hold(w, l.stop) ? "風停" : "停航");
    return;
  }
  t.cancelled += l.queue.length;
  l.queue = [];
  // Reflect the ascent clock for a continuous descent; never bill interrupted flights.
  l.elapsed = Math.max(l.elapsed, flight - l.elapsed);
  l.mode = "回收";
}
export function dispatch(w: World) {
  const l = w.balloon?.line;
  if (!l) return "尚無繫留坪";
  if (l.mode === "回收") return "降落中";
  if (operating(l)) {
    land(w);
    return "";
  }
  const reason = hold(w, l.stop);
  if (reason) return reason;
  if (l.wear >= wearLimit) return "請先檢修絞盤";
  if (w.cash < reelCost) return "起飛經費不足";
  l.mode = "候乘";
  return "";
}
export function terms(w: World, fare: number) {
  const l = w.balloon?.line;
  if (!l || operating(l)) return "請先停航";
  if (!fares.includes(fare)) return "票價無效";
  l.fare = fare;
  return "";
}
export function repair(w: World) {
  const l = w.balloon?.line;
  if (!l || operating(l)) return "請先停航";
  if (!l.wear) return "無需維修";
  if (w.cash < repairCost) return "檢修費不足";
  const reason = hold(w, l.stop);
  if (reason) return reason;
  charge(w, repairCost);
  w.balloon!.repairs++;
  l.wear = 0;
  l.mode = "停航";
  return "";
}
export function balloonTick(w: World, road?: Set<number>, lift?: Set<number>) {
  const t = w.balloon!,
    l = t.line!;
  if (!operating(l)) return;
  if (hold(w, l.stop)) land(w);
  const held = new Set(l.riders);
  if (l.riders.length && ++l.elapsed === flight) {
    if (l.mode === "回收") {
      clear(
        w,
        l.wear >= wearLimit ? "待修" : hold(w, l.stop) ? "風停" : "停航",
      );
      return held;
    }
    for (const id of l.riders) {
      const g = w.guests.find((g) => g.id === id)!;
      g.budget -= l.fare;
      w.cash += l.fare;
      t.income += l.fare;
      t.served++;
      if (g.outing) g.outing.comfort = Math.min(100, g.outing.comfort + 12);
    }
    l.riders = [];
    l.elapsed = 0;
    l.mode = "候乘";
    if (l.wear >= wearLimit) {
      clear(w, "待修");
      return held;
    }
  }
  if (l.mode !== "候乘" && l.mode !== "升空") return held;
  for (const q of l.queue) held.add(q.id);
  for (const g of w.guests) {
    if (l.queue.length >= limit || l.wear >= wearLimit) break;
    if(g.boatPass&&(w.boat?.line?.riders.includes(g.id)||w.boat?.line?.queue.some(q=>q.id===g.id)))continue;
    if (
      g.p !== l.stop ||
      g.t ||
      g.phase > 1 ||
      g.wait ||
      !g.path.length ||
      g.outing?.regroup ||
      g.outing?.detour ||
      g.skyPass ||
      road?.has(g.id) ||
      lift?.has(g.id)
    )
      continue;
    const value =
      10 +
      ((g.id * 7) % 11) +
      (g.outing?.kind === "探險" ? 6 : 0) -
      l.queue.length * 2;
    const shop = g.phase === 1 ? w.land[g.goal]?.gift : undefined;
    if (
      g.budget < l.fare + (shop ? prices[shop.product] : 12) ||
      value < l.fare
    )
      continue;
    g.skyPass = true;
    held.add(g.id);
    l.queue.push({ id: g.id, since: w.time });
  }
  if (
    l.mode === "候乘" &&
    l.queue.length &&
    (l.queue.length >= capacity || w.time - l.queue[0].since >= dwell)
  ) {
    if (w.cash < reelCost) {
      clear(w, "欠費");
      return held;
    }
    l.riders = l.queue.splice(0, capacity).map((q) => q.id);
    l.mode = "升空";
    l.elapsed = 1;
    l.wear++;
    t.trips++;
    charge(w, reelCost);
  }
  return held;
}
export function validBalloon(w: World) {
  const t = w.balloon,
    pads = w.land.flatMap((c, p) => (c.type === "繫留坪" ? [p] : []));
  if (
    !w.guests.every(
      (g) => g.skyPass === undefined || (g.skyPass === true && !!t),
    )
  )
    return false;
  if (t === undefined) return !pads.length;
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    !t ||
    t.version !== 1 ||
    ![
      t.builds,
      t.costs,
      t.income,
      t.trips,
      t.served,
      t.repairs,
      t.cancelled,
    ].every(nat) ||
    !t.builds ||
    t.costs !==
      t.builds * toolCost("繫留坪") +
        (t.builds - Number(!!t.line)) * toolCost("拆除") +
        t.trips * reelCost +
        t.repairs * repairCost ||
    t.costs > w.spent ||
    t.served > capacity * t.trips ||
    t.income < 8 * t.served ||
    t.income > 16 * t.served ||
    t.income % 4 ||
    t.repairs > t.trips
  )
    return false;
  const l = t.line;
  if (l === undefined) return !pads.length;
  if (
    !l ||
    pads.length !== 1 ||
    pads[0] !== l.site ||
    !access(w, l.site, l.stop) ||
    !fares.includes(l.fare) ||
    !["停航", "候乘", "升空", "回收", "風停", "待修", "欠費"].includes(
      l.mode,
    ) ||
    !nat(l.elapsed) ||
    l.elapsed >= flight ||
    !nat(l.wear) ||
    l.wear > Math.min(wearLimit, t.trips) ||
    !Array.isArray(l.queue) ||
    l.queue.length > limit ||
    !Array.isArray(l.riders) ||
    l.riders.length > capacity ||
    !!l.riders.length !== !!l.elapsed ||
    !!l.elapsed !== (l.mode === "升空" || l.mode === "回收") ||
    (l.mode === "回收" && l.elapsed < flight / 2) ||
    (l.queue.length && !["升空", "候乘"].includes(l.mode)) ||
    (l.mode === "待修") !== (l.wear === wearLimit && !l.elapsed) ||
    (evacuating(w) && operating(l) && l.mode !== "回收")
  )
    return false;
  const used = new Set<number>();
  function claim(id: number) {
    const g = w.guests.find((g) => g.id === id),
      bus = w.transport?.line,
      cable = w.cable?.line;
    if (
      !g ||
      !g.skyPass ||
      g.t ||
      g.p !== l!.stop ||
      g.budget < l!.fare ||
      used.has(id) ||
      (g.phase > 1 && l!.mode !== "回收") ||
      bus?.onboard.includes(id) ||
      bus?.queue.some((q) => q.some((r) => r.id === id)) ||
      cable?.riders.some((a) => a.includes(id)) ||
      cable?.queue.some((q) => q.some((r) => r.id === id))
    )
      return false;
    used.add(id);
    return true;
  }
  return (
    l.riders.every(claim) &&
    l.queue.every(
      (r) =>
        r &&
        nat(r.since) &&
        r.since <= w.time &&
        w.time - r.since < flight * 3 &&
        claim(r.id),
    )
  );
}
