import { youth } from "./growth.ts";
import { recognize } from "./bonds.ts";
import { logEvent } from "./journal.ts";
import { flightSegment } from "./flight.ts";
import { catalog, near, x, z, type World } from "./world.ts";
type Animal = World["animals"][number];
export const restTicks = 70,
  recognitionTicks = 10;
export type Encounter = { peer: number; since: number };
export type Memory = { peer: number; at: number; count: number };

// Sample occupied cells after all movement, never the reservation map.
// A visitor, a keeper, a meal or a sleeping neighbour cannot reciprocate.
export function planarContact(w: World, a: Animal, b: Animal) {
  if (
    a.id === b.id ||
    a.species !== b.species ||
    !near(a.p, w).includes(b.p) ||
    w.land[a.p].h !== w.land[b.p].h ||
    (a.action !== "社交" && b.action !== "社交")
  )
    return false;
  for (const actor of [a, b]) {
    if (actor.action !== "社交" && actor.action !== "巡遊") return false;
    if (
      w.land[actor.p].type === "食臺" ||
      (actor.t > 0 && w.land[actor.path[0]].type === "食臺")
    )
      return false;
  }
  const axis = (actor: Animal, f: (p: number) => number) =>
    f(actor.p) * (1 - actor.t) + f(actor.path[0] ?? actor.p) * actor.t;
  return Math.hypot(axis(a, x) - axis(b, x), axis(a, z) - axis(b, z)) <= 1.15;
}

// A flying animal can pass a neighbour for a full recognition interval
// without landing. Include single-cell hops and intermediate runway cells.
export function inFlight(w: World, a: Animal) {
  if (
    !a.path.length ||
    catalog[a.species].domain !== "飛行" ||
    !flightSegment(w, a)
  )
    return false;
  return a.t > 0 || !!a.passage;
}

export function compatible(w: World, a: Animal, b: Animal) {
  return planarContact(w, a, b) && !inFlight(w, a) && !inFlight(w, b);
}

export function encounters(w: World, seeking?: Map<number, Animal>) {
  const cells = new Map<number, Animal>();
  for (const a of w.animals) cells.set(a.p, a);
  const paired = new Set<number>();
  function notice(a: Animal, b: Animal) {
    paired.add(a.id);
    if (a.contact?.peer !== b.id) a.contact = { peer: b.id, since: w.time };
    // One memory per uninterrupted bout, even after a mid-contact reload.
    if (w.time - a.contact.since + 1 === recognitionTicks) {
      recognize(w, a, b);
      logEvent(a, w.time, "互動", b.id);
      a.memory = { peer: b.id, at: w.time, count: (a.memory?.count ?? 0) + 1 };
    }
  }
  function pair(a: Animal, b: Animal | undefined) {
    if (!b || paired.has(a.id) || paired.has(b.id) || !compatible(w, a, b))
      return false;
    notice(a, b);
    notice(b, a);
    // A spontaneous meeting at rest should survive the next route choice.
    // Leave courtship, parental care and every committed step alone.
    if (
      a.contact?.since === w.time &&
      catalog[a.species].domain === "飛行" &&
      !seeking?.has(a.id) &&
      !seeking?.has(b.id) &&
      [a, b].every(
        (p) =>
          !youth(p, w.time) &&
          !p.brood &&
          !p.path.length &&
          p.hunger < 42 &&
          p.thirst < 37 &&
          p.energy >= 20,
      ) &&
      !w.animals.some(
        (child) =>
          child.parents &&
          youth(child, w.time) &&
          (child.parents.dam === a.id ||
            child.parents.dam === b.id ||
            child.parents.sire === a.id ||
            child.parents.sire === b.id),
      )
    ) {
      for (const p of [a, b]) {
        p.action = "社交";
        p.timer = Math.max(p.timer, recognitionTicks);
      }
    }
    return true;
  }
  // A planned pair has priority over passing neighbours only once
  // both partners meet the same physical contact rules.
  if (seeking)
    for (const a of w.animals) if (a.brood) pair(a, seeking.get(a.id));
  // Retain a partner ahead of a new candidate entering the same group.
  for (const a of w.animals)
    if (a.contact && !paired.has(a.id))
      for (const n of near(a.p, w)) {
        const b = cells.get(n);
        if (b?.id === a.contact.peer && pair(a, b)) break;
      }
  for (const a of w.animals)
    if (a.action === "社交" && !paired.has(a.id))
      for (const n of near(a.p, w)) if (pair(a, cells.get(n))) break;
  for (const a of w.animals) if (!paired.has(a.id)) delete a.contact;
}

export function behaviour(a: Animal) {
  if (a.contact) return "互動中 · 同伴 " + a.contact.peer;
  if (a.action === "社交") return a.path.length ? "尋找同伴" : "等待同伴";
  return a.action;
}
