import {validMeal} from "./nutrition.ts";
import { forgetCheck } from "./rounds.ts";
import {detach} from "./bonds.ts";
import { catalog, type World } from "./world.ts";
import { nursery, seniorAt } from "./growth.ts";
import { allocate } from "./finance.ts";
import { limit, logEvent, validJournal } from "./journal.ts";
import { cancelFollowUp, revoke } from "./vet.ts";
import { vigor } from "./family.ts";

type Animal = World["animals"][number];
type Reason = "高齡" | "病危";
// The original park clock and journal stay at the first archived departure.
// A transferred record's local at is the time its index reached this park.
export type Origin = {
  park: number;
  id: number;
  at: number;
  reason: Reason;
  criticalSince?: number;
};
export type Memorial = {
  origin?: Origin;
  at: number;
  reason: Reason;
  animal: Animal;
  criticalSince?: number;
};
export type Lifetime = {
  quiet?: true;
  supplement?: { left: number; enabled: boolean };
  started?: number;
  critical: Record<number, number>;
  records: Memorial[];
};
export const packCost = 40, packSize = 5;
export function buySupplement(w: World) {
  if (w.life?.supplement?.left) return "請先用完本批加餐";
  if (w.cash < packCost) return "加餐經費不足";
  w.cash -= packCost;
  w.spent += packCost;
  allocate(w, "care", packCost);
  const life = (w.life ??= { critical: {}, records: [] });
  life.supplement = { left: packSize, enabled: true };
  return "";
}
// Called exactly once when the ordinary meal consumes a portion.
export function supplementMeal(w: World, a: Animal) {
  const stock = w.life?.supplement;
  if (!stock?.enabled || a.energy > 80 || w.time < seniorAt(a)) return;
  a.energy += 20;
  logEvent(a, w.time, "高齡加餐", 20);
  if (--stock.left === 0) delete w.life!.supplement;
}
export const windowTicks = 1200;
export function lastJournal(w: World, r: Memorial) {
  const origin = r.origin;
  if (!origin) return r.animal.journal;
  const home = [w, ...(w.peers ?? [])].find(
    (park) => park.district?.id === origin.park,
  );
  return home?.district?.departures?.find((d) => d.id === origin.id)?.journal;
}
export function toggleLife(w: World) {
  const l = (w.life ??= { critical: {}, records: [] });
  if (l.started === undefined) l.started = w.time;
  else {
    delete l.started;
    delete l.quiet;
    l.critical = {};
  }
}
// Fictional longevity uses the existing maturity scale and inherited vigor.
// Unknown import ages remain unknown. Old parks always get time to respond.
export function lifespan(
  a: Pick<
    Animal,
    "id" | "species" | "passport" | "parents" | "rearedSince" | "adultSince"
  >,
) {
  return (
    seniorAt(a) +
    Math.round(nursery[a.species].minutes * 600 * (1 + vigor(a) / 100))
  );
}
export function due(w: World, a: Animal) {
  const l = w.life;
  if (l?.started === undefined) return Infinity;
  return Math.min(
    Math.max(l.started + windowTicks, lifespan(a)),
    (l.critical[a.id] ?? Infinity) + windowTicks,
  );
}
// Only the age forecast qualifies. A reversible health emergency is a
// separate deadline and must never be used to infer old age.
export function finalWindow(w: World, a: Animal) {
  const since = w.life?.started;
  if (since === undefined) return false;
  const end = Math.max(since + windowTicks, lifespan(a));
  return w.time >= seniorAt(a) && w.time >= end - windowTicks;
}
export function quietRemaining(w: World, a: Animal) {
  if (!w.life?.quiet || a.farewellAt === undefined || a.farewellAt < w.life.started! ||
      !finalWindow(w,a)) return 0;
  return Math.max(0, a.farewellAt + 600 - w.time);
}
export function finishFarewell(w: World, a: Animal) {
  if (!w.life?.quiet || !finalWindow(w,a) || quietRemaining(w,a)) return;
  a.farewellAt = w.time;
  logEvent(a, w.time, "安寧訪視", a.energy);
}
function validFarewell(a: Animal, now: number) {
  const t = a.farewellAt;
  return t === undefined || (Number.isSafeInteger(t) && t >= 0 && t <= now &&
    t >= seniorAt(a) && t >= lifespan(a) - windowTicks &&
    (a.journal?.some(e=>e.kind === "安寧訪視" && e.at === t) ||
      (a.journal?.length === limit && a.journal[0].at >= t)));
}
export function pedigree(w: World) {
  return w.life?.records.length
    ? w.animals.concat(w.life.records.map((r) => r.animal))
    : w.animals;
}
function remember(w: World, a: Animal, reason: Reason) {
  const l = w.life!,
    id = a.id;
  const archived = { ...a, path: [], timer: 0, t: 0, action: "紀念" };
  for (const k of [
    "arrivalFrom",
    "passage",
    "mealPortion",
    "mealSource",
    "contact",
    "memory",
    "play",
    "restEnergy",
    "lastAir",
  ] as const)
    delete archived[k];
  l.records.push({
    at: w.time,
    reason,
    animal: archived,
    ...(reason === "病危" ? { criticalSince: l.critical[id] } : {}),
  });
  delete l.critical[id];
  detach(w,new Map([[id,0]]));
  w.animals = w.animals.filter((b) => b !== a);
  for (const b of w.animals) {
    if (b.contact?.peer === id) delete b.contact;
    if (b.memory?.peer === id) delete b.memory;
  }
  const involved = (o?: { subject: number; peer?: number }) =>
    o?.subject === id || o?.peer === id;
  for (const c of w.land) {
    if (c.share?.child === id || c.share?.parent === id) delete c.share;
    if (involved(c.lastView)) {
      delete c.lastView;
      delete c.lastPair;
    }
    if (involved(c.lastPair)) delete c.lastPair;
  }
  for (const g of w.guests) if (involved(g.glimpse)) delete g.glimpse;
  if (w.mixing)
    w.mixing.alerts = w.mixing.alerts.filter(
      (p) => p.hunter !== id && p.target !== id,
    );
  const v = w.vet;
  if (v) {
    revoke(w, id);
    cancelFollowUp(w, id);
    forgetCheck(w,id);
    delete v.cases[id];
    if (v.clearance) delete v.clearance[id];
    const q = v.ward;
    if (q?.ids.includes(id)) {
      for (const k of ["ids", "examined", "queued"] as const)
        q[k] = q[k].filter((i) => i !== id);
      q.stable = 0;
      if (!q.ids.length) delete v.ward;
    }
  }
}
export function lifeTick(w: World) {
  const l = w.life;
  if (l?.started === undefined) return;
  for (const a of w.animals) {
    if (a.health > 0) delete l.critical[a.id];
    else l.critical[a.id] ??= w.time;
    if (
      w.time < due(w, a) ||
      w.watch?.incident?.id === a.id ||
      a.brood ||
      w.animals.some((b) => b.brood?.sire === a.id)
    )
      continue;
    remember(
      w,
      a,
      (l.critical[a.id] ?? Infinity) + windowTicks <= w.time ? "病危" : "高齡",
    );
  }
}
export function validLife(w: World, ids: Set<number>) {
  const l = w.life;
  if (l === undefined) return w.animals.every(a=>a.farewellAt === undefined);
  if (l?.quiet !== undefined && (l.quiet !== true || l.started === undefined)) return false;
  if (!w.animals.every(a=>validFarewell(a,w.time))) return false;
  const date = (n: number) => Number.isSafeInteger(n) && n >= 0 && n <= w.time;
  if (
    !l ||
    !Array.isArray(l.records) ||
    !l.critical ||
    typeof l.critical !== "object" ||
    Array.isArray(l.critical) ||
    (l.started !== undefined && !date(l.started))
  )
    return false;
  const pack = l.supplement;
  if (pack !== undefined && (!pack || !Number.isInteger(pack.left) ||
      pack.left < 1 || pack.left > packSize || typeof pack.enabled !== "boolean"))
    return false;
  for (const [k, t] of Object.entries(l.critical)) {
    if (
      l.started === undefined ||
      !date(t) ||
      t < l.started ||
      !w.animals.some((a) => String(a.id) === k)
    )
      return false;
  }
  let prev = 0;
  const times = new Map<number, number>();
  for (const r of l.records) {
    const a = r?.animal;
    if (
      !a ||
      !date(r.at) ||
      r.at < prev ||
      (!r.origin && r.at < windowTicks) ||
      !Number.isSafeInteger(a.id) ||
      a.id < 1 ||
      a.id >= w.next ||
      ids.has(a.id) ||
      !Object.hasOwn(catalog, a.species) ||
      a.action !== "紀念" ||
      a.brood ||
      a.t !== 0 ||
      a.timer !== 0 ||
      !Array.isArray(a.path) ||
      a.path.length ||
      !Number.isInteger(a.p) ||
      !w.land[a.p] ||
      ![a.health, a.energy, a.hunger, a.thirst].every(
        (v) => Number.isFinite(v) && v >= 0 && v <= 100,
      )
    )
      return false;
    const birth = a.rearedSince ?? a.adultSince;
    if (
      birth !== undefined &&
      (!Number.isSafeInteger(birth) ||
        birth > r.at ||
        (!a.passport && birth < 0))
    )
      return false;
    if (!validFarewell(a,r.at) || !validMeal(a) || !validJournal(a, r.at, catalog[a.species].domain === "水生"))
      return false;
    if (r.origin !== undefined) {
      if (
        !r.origin ||
        !a.passport ||
        !w.district ||
        r.reason !== r.origin.reason ||
        r.criticalSince !== undefined ||
        a.journal !== undefined ||
        (r.reason === "病危" && a.health !== 0)
      )
        return false;
    } else if (r.reason === "高齡") {
      if (r.at < lifespan(a) || r.criticalSince !== undefined) return false;
    } else if (
      r.reason !== "病危" ||
      a.health !== 0 ||
      !date(r.criticalSince!) ||
      r.criticalSince! + windowTicks > r.at
    )
      return false;
    ids.add(a.id);
    times.set(a.id, r.at);
    prev = r.at;
  }
  return pedigree(w).every(
    (a) =>
      !a.parents ||
      [a.parents.dam, a.parents.sire].every(
        (id) => (times.get(id) ?? Infinity) >= a.rearedSince!,
      ),
  );
}
