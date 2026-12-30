import { hold } from "./balloon.ts";
import { prices } from "./gift.ts";
import { waitingLotError } from "./waitingLot.ts";
import { center } from "./terrain.ts";
import {
  breaksIsolation,
  gate,
  near,
  route,
  x,
  z,
  type World,
} from "./world.ts";
import { allocate, openLedger } from "./finance.ts";
import { evacuating } from "./safety.ts";

export const fares = [4, 8, 12],
  capacity = 4,
  buildCost = 360,
  tripCost = 5,
  repairCost = 32,
  wearLimit = 8;
export const board = 12,
  stride = 17,
  lookout = 14;
const limit = 8,
  maxPath = 12;
export type Cruise = {
  pavilion?: number;
  embark?: [number, number][];
  stop: number;
  site: number;
  path: number[];
  mode: "停航" | "候船" | "航行" | "召回" | "風停" | "待修" | "欠費";
  fare: number;
  dwell?: number;
  wear: number;
  elapsed: number;
  queue: { id: number; since: number }[];
  riders: number[];
};
export type Boat = {
  version: 1;
  income: number;
  costs: number;
  trips: number;
  served: number;
  cancelled: number;
  repairs: number;
  builds: number;
  pavilions?: number;
  line?: Cruise;
};
export const active = (l: Cruise) => ["候船", "航行", "召回"].includes(l.mode);
export const duration = (l: Cruise) =>
  2 * (board + (l.path.length - 1) * stride) + lookout;
export const progress = (l: Cruise, t: number) =>
  Math.min(
    l.path.length - 1,
    Math.max(0, (Math.min(t, duration(l) - t) - board) / stride),
  );
function access(w: World, stop: number, site: number) {
  return (
    Number.isSafeInteger(stop) &&
    Number.isSafeInteger(site) &&
    !w.shelters?.sites[stop] &&
    w.land[stop]?.type === "步道" &&
    w.land[site]?.type === "池塘" &&
    w.land[site].h === w.land[stop].h &&
    near(stop, w).includes(site) &&
    !!route(w, gate, false, (n) => n === stop)
  );
}
// Freeze the actual itinerary at construction, even when players later dig shortcuts.
export function waterway(w: World, site: number, end: number) {
  if (w.land[site]?.type !== "池塘" || w.land[end]?.type !== "池塘") return;
  const path = route(
    w,
    site,
    true,
    (n) => n === end,
    (t, p) => t === "池塘" && w.land[p].h === w.land[site].h,
  );
  if (path && path.length >= 2 && path.length < maxPath) return [site, ...path];
}
function charge(w: World, amount: number, build = false) {
  w.boat!.costs += amount;
  w.cash -= amount;
  w.spent += amount;
  allocate(w, build ? "construction" : "transport", amount);
}
export const pavilionCost = 60;
export function pavilionPlan(w: World, q?: number) {
  const line = w.boat?.line;
  if (!line || active(line) || evacuating(w))
    return { error: "請先靠岸停航並解除警報" } as const;
  const old = line.pavilion;
  if (q === undefined && old === undefined)
    return { error: "尚無候船廊" } as const;
  if (q !== undefined) {
    if (old !== undefined) return { error: "請先拆除既有候船廊" } as const;
    if (w.cash < pavilionCost) return { error: "候船廊資金不足" } as const;
    const error = waitingLotError(w, line.stop, q);
    if (error) return { error } as const;
  }
  const world = structuredClone(w);
  const t = world.boat!,
    l = t.line!;
  if (q === undefined) {
    delete world.land[old!].wingOf;
    delete l.pavilion;
    if (breaksIsolation(world))
      return { error: "請先用圍欄隔開不同物種" } as const;
  } else {
    openLedger(world);
    world.land[q].wingOf = l.stop;
    l.pavilion = q;
    t.pavilions = (t.pavilions ?? 0) + 1;
    charge(world, pavilionCost, true);
  }
  return { world } as const;
}
export function boatPlan(
  w: World,
  stop: number,
  site: number,
  end: number,
  remove = false,
) {
  const l = w.boat?.line;
  const cost = remove ? 10 : buildCost;
  if (remove) {
    if (
      !l ||
      active(l) ||
      l.site !== site ||
      l.stop !== stop ||
      l.path.at(-1) !== end
    )
      return { error: "請先靠岸停航" } as const;
  } else if (l) return { error: "請先拆除既有碼頭" } as const;
  if (!access(w, stop, site))
    return { error: "碼頭須緊鄰連通入口的同高步道" } as const;
  const reason = hold(w, stop);
  if (reason) return { error: reason } as const;
  const path = remove ? l?.path : waterway(w, site, end);
  if (!path)
    return {
      error: "請選同高相連的池塘，含碼頭需 3 至 12 格，不穿越棧橋",
    } as const;
  if (w.cash < cost) return { error: "建造資金不足" } as const;
  const next = structuredClone(w);
  openLedger(next);
  const t = (next.boat ??= {
    version: 1,
    income: 0,
    costs: 0,
    trips: 0,
    served: 0,
    cancelled: 0,
    repairs: 0,
    builds: 0,
  });
  if (remove) {
    const q = l?.pavilion;
    if (q !== undefined) {
      delete next.land[q].wingOf;
      if (breaksIsolation(next))
        return { error: "請先用圍欄隔開不同物種" } as const;
    }
    delete t.line;
  } else {
    t.builds++;
    t.line = {
      site,
      stop,
      path,
      mode: "停航",
      fare: 8,
      wear: 0,
      elapsed: 0,
      queue: [],
      riders: [],
    };
  }
  charge(next, cost, true);
  return { world: next } as const;
}
function releaseQueue(w: World, l: Cruise) {
  if (l.pavilion !== undefined) {
    const ids = new Set(l.queue.map((q) => q.id));
    for (const g of w.guests) if (ids.has(g.id)) delete g.walk;
  }
  l.queue = [];
}
function close(w: World, mode: Cruise["mode"]) {
  const t = w.boat!,
    l = t.line!;
  t.cancelled += l.queue.length + l.riders.length;
  releaseQueue(w, l);
  delete l.embark;
  l.riders = [];
  l.elapsed = 0;
  l.mode = mode;
}
export function recallBoat(w: World) {
  const l = w.boat?.line;
  if (!l || !active(l) || l.mode === "召回") return;
  if (!l.riders.length) {
    close(w, hold(w, l.stop) ? "風停" : "停航");
    return;
  }
  w.boat!.cancelled += l.queue.length;
  releaseQueue(w, l);
  // A double-ended launch reverses its motor. Reflect the clock, not its pose.
  l.elapsed = Math.max(l.elapsed, duration(l) - l.elapsed);
  l.mode = "召回";
}
export function dispatchBoat(w: World) {
  const l = w.boat?.line;
  if (!l) return "尚無碼頭";
  if (l.mode === "召回") return "返航中";
  if (active(l)) {
    recallBoat(w);
    return "";
  }
  const reason = hold(w, l.stop);
  if (reason) return reason;
  if (l.wear >= wearLimit) return "請先檢修船機";
  if (w.cash < tripCost) return "航費不足";
  l.mode = "候船";
  return "";
}
export const dwellOptions = [20, 60];
export function sailingWait(w: World, dwell: number) {
  const l = w.boat?.line;
  if (!l || active(l)) return "請先停航";
  if (!dwellOptions.includes(dwell)) return "候客時間無效";
  l.dwell = dwell;
  return "";
}
export function boatFare(w: World, fare: number) {
  const l = w.boat?.line;
  if (!l || active(l)) return "請先停航";
  if (!fares.includes(fare)) return "船票無效";
  l.fare = fare;
  return "";
}
export function repairBoat(w: World) {
  const l = w.boat?.line;
  if (!l || active(l)) return "請先停航";
  if (!l.wear) return "無需檢修";
  if (w.cash < repairCost) return "檢修費不足";
  const reason = hold(w, l.stop);
  if (reason) return reason;
  charge(w, repairCost);
  w.boat!.repairs++;
  l.wear = 0;
  l.mode = "停航";
  return "";
}
export function boatTick(w: World, road?: Set<number>, lift?: Set<number>) {
  const t = w.boat!,
    l = t.line!;
  if (!active(l)) return;
  if (hold(w, l.stop)) recallBoat(w);
  const held = new Set(l.riders),
    air = w.balloon?.line;
  if (l.elapsed && ++l.elapsed === duration(l)) {
    if (l.mode === "召回") {
      close(
        w,
        l.wear === wearLimit ? "待修" : hold(w, l.stop) ? "風停" : "停航",
      );
      return held;
    }
    for (const id of l.riders) {
      const g = w.guests.find((g) => g.id === id)!;
      g.budget -= l.fare;
      w.cash += l.fare;
      t.income += l.fare;
      t.served++;
      if (g.outing)
        g.outing.comfort = Math.min(100, g.outing.comfort + 8 + l.path.length);
    }
    delete l.embark;
    l.riders = [];
    l.elapsed = 0;
    l.mode = "候船";
    if (l.wear === wearLimit) {
      close(w, "待修");
      return held;
    }
  }
  if (l.mode !== "候船" && l.mode !== "航行") return held;
  for (const q of l.queue) held.add(q.id);
  for (const g of w.guests) {
    if (l.queue.length >= limit || l.wear >= wearLimit) break;
    if (
      g.p !== l.stop ||
      g.t ||
      g.phase > 1 ||
      g.wait ||
      !g.path.length ||
      g.outing?.regroup ||
      g.outing?.detour ||
      g.boatPass ||
      road?.has(g.id) ||
      lift?.has(g.id) ||
      air?.riders.includes(g.id) ||
      air?.queue.some((q) => q.id === g.id)
    )
      continue;
    const shop = g.phase === 1 ? w.land[g.goal]?.gift : undefined;
    const appeal =
      7 +
      ((g.id * 13) % 9) +
      (g.outing?.kind === "家庭" ? 4 : 0) +
      l.path.length -
      l.queue.length * 2;
    if (
      g.budget < l.fare + (shop ? prices[shop.product] : 12) ||
      appeal < l.fare
    )
      continue;
    g.boatPass = true;
    held.add(g.id);
    l.queue.push({ id: g.id, since: w.time });
  }
  if (
    l.mode === "候船" &&
    l.queue.length &&
    (l.queue.length >= capacity || w.time - l.queue[0].since >= (l.dwell ?? 20))
  ) {
    if (w.cash < tripCost) {
      close(w, "欠費");
      return held;
    }
    l.riders = l.queue.splice(0, capacity).map((q) => q.id);
    if (l.pavilion !== undefined)
      l.embark = l.riders.map((id) => {
        const walk = w.guests.find((g) => g.id === id)?.walk;
        return walk ? [walk.x, walk.z] : [center(x(l.stop)), center(z(l.stop))];
      });
    l.mode = "航行";
    l.elapsed = 1;
    l.wear++;
    t.trips++;
    charge(w, tripCost);
  }
  return held;
}
export function validBoat(w: World) {
  const t = w.boat;
  if (
    w.guests.some(
      (g) => g.boatPass !== undefined && (!t || g.boatPass !== true),
    )
  )
    return false;
  if (t === undefined) return true;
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
    (t.pavilions !== undefined && !nat(t.pavilions)) ||
    t.costs !==
      t.builds * buildCost +
        (t.pavilions ?? 0) * pavilionCost +
        (t.builds - Number(!!t.line)) * 10 +
        t.trips * tripCost +
        t.repairs * repairCost ||
    t.costs > w.spent ||
    t.served > capacity * t.trips ||
    t.income < 4 * t.served ||
    t.income > 12 * t.served ||
    t.income % 4 ||
    t.repairs > t.trips
  )
    return false;
  const l = t.line;
  if (l === undefined) return true;
  if (
    !l ||
    !access(w, l.stop, l.site) ||
    (l.pavilion !== undefined &&
      (!t.pavilions ||
        !nat(l.pavilion) ||
        !near(l.stop, w).includes(l.pavilion) ||
        w.land[l.pavilion].wingOf !== l.stop ||
        w.land[l.stop].rear === l.pavilion ||
        w.land[l.pavilion].h !== w.land[l.stop].h)) ||
    !Array.isArray(l.path) ||
    l.path[0] !== l.site ||
    l.path.length < 3 ||
    l.path.length > maxPath ||
    new Set(l.path).size !== l.path.length ||
    l.path.some(
      (p, i) =>
        !nat(p) ||
        w.land[p]?.type !== "池塘" ||
        w.land[p].h !== w.land[l.site].h ||
        (i > 0 && !near(l.path[i - 1], w).includes(p)),
    ) ||
    (l.dwell !== undefined && !dwellOptions.includes(l.dwell)) ||
    !fares.includes(l.fare) ||
    !["停航", "候船", "航行", "召回", "風停", "待修", "欠費"].includes(
      l.mode,
    ) ||
    !nat(l.elapsed) ||
    l.elapsed >= duration(l) ||
    !nat(l.wear) ||
    l.wear > Math.min(wearLimit, t.trips) ||
    !Array.isArray(l.queue) ||
    l.queue.length > limit ||
    !Array.isArray(l.riders) ||
    l.riders.length > capacity ||
    (l.embark !== undefined &&
      (l.pavilion === undefined ||
        !l.riders.length ||
        !Array.isArray(l.embark) ||
        l.embark.length !== l.riders.length ||
        l.embark.some(
          (pair) =>
            !Array.isArray(pair) ||
            pair.length !== 2 ||
            !pair.every(Number.isFinite) ||
            Math.hypot(
              pair[0] - center(x(l.stop)),
              pair[1] - center(z(l.stop)),
            ) > 5,
        ))) ||
    !!l.riders.length !== !!l.elapsed ||
    !!l.elapsed !== (l.mode === "航行" || l.mode === "召回") ||
    (l.elapsed && !l.wear) ||
    (l.mode === "召回" && l.elapsed < duration(l) / 2) ||
    (l.queue.length && !["航行", "候船"].includes(l.mode)) ||
    (l.mode === "待修") !== (l.wear === wearLimit && !l.elapsed) ||
    (evacuating(w) && active(l) && l.mode !== "召回")
  )
    return false;
  const used = new Set<number>();
  function claim(id: number) {
    const g = w.guests.find((g) => g.id === id),
      bus = w.transport?.line,
      cable = w.cable?.line,
      air = w.balloon?.line;
    if (
      !g ||
      !g.boatPass ||
      g.t ||
      g.p !== l!.stop ||
      g.budget < l!.fare ||
      used.has(id) ||
      (g.phase > 1 && l!.mode !== "召回") ||
      bus?.onboard.includes(id) ||
      bus?.queue.some((q) => q.some((r) => r.id === id)) ||
      cable?.riders.some((q) => q.includes(id)) ||
      cable?.queue.some((q) => q.some((r) => r.id === id)) ||
      air?.riders.includes(id) ||
      air?.queue.some((q) => q.id === id)
    )
      return false;
    used.add(id);
    return true;
  }
  return (
    l.riders.every(claim) &&
    l.queue.every(
      (r, i) =>
        r &&
        nat(r.since) &&
        r.since <= w.time &&
        (!i || l.queue[i - 1].since <= r.since) &&
        w.time - r.since < duration(l) * 3 &&
        claim(r.id),
    )
  );
}
