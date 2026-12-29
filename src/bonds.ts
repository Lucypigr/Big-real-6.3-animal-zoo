import type {Study} from "./herdStudy.ts";
import type { World } from "./world.ts";
import { disposition } from "./traits.ts";
type Animal = World["animals"][number];
type Bond = {
  lo: number;
  hi: number;
  visits: number;
  last: number;
  points: number;
};
export type Society = {
  version: 1;
  active: boolean;
  herds?:true;
  study?:Study;
  links: Record<string, Bond>;
};
const key = (a: number, b: number) => Math.min(a, b) + "-" + Math.max(a, b);
export function setSociety(w: World, active: boolean) {
  const s = (w.society ??= { version: 1, active: false, links: {} });
  s.active = active;
  if(!active)stopStudy(w);
}
// A full 10-tick reciprocal encounter counts once. The score loses one point
// per 20 seconds apart, independently of how often a player opens the panel.
const fade = 200;
export const strength = (w: World, b: Bond) =>
  Math.max(0, b.points - Math.floor((w.time - b.last) / fade));
export function recognize(w: World, a: Animal, b: Animal) {
  if (!w.society?.active || a.id >= b.id || a.species !== b.species) return;
  const links = w.society.links,
    id = key(a.id, b.id),
    prev = links[id];
  if (prev && w.time - prev.last < 10) return;
  const base = prev ? strength(w, prev) : 0;
  links[id] = {
    lo: a.id,
    hi: b.id,
    visits: (prev?.visits ?? 0) + 1,
    last: w.time,
    points: Math.min(100, base + 16),
  };
  if (base >= 20 && w.quiet)
    for (const animal of [a, b]) {
      if ((animal.tension ?? 0) > 6) animal.tension! -= 6;
      else delete animal.tension;
    }
}
export function companions(w: World, id: number) {
  const list = [];
  for (const link of Object.values(w.society?.links ?? {})) {
    if (link.lo !== id && link.hi !== id) continue;
    list.push({
      peer: link.lo === id ? link.hi : link.lo,
      score: strength(w, link),
      age: w.time - link.last,
      count: link.visits,
    });
  }
  return list.sort(
    (a, b) => b.score - a.score || a.age - b.age || a.peer - b.peer,
  );
}
export function inclination(w: World, a: Animal) {
  if (!w.society?.active) return 0.3;
  if ((a.tension ?? 0) >= 60) return 0.1;
  return disposition(a).chance;
}
export function available(w: World, a: Animal) {
  return (
    a.hunger < 42 &&
    a.thirst < 37 &&
    a.energy >= 20 &&
    !a.brood &&
    !w.vet?.cases[a.id] &&
    !w.vet?.ward?.ids.includes(a.id) &&
    (!a.timer || a.action === "社交") &&
    (a.tension ?? 0) < 60
  );
}
// Build only once on ticks with a voluntary social decision. No all-pairs search.
export function friends(
  w: World,
  index: Map<number, Animal>,
  busy: Set<number>,
) {
  const result = new Map<number, Animal>();
  const best = new Map<number, number>();
  for (const link of Object.values(w.society!.links)) {
    const score = strength(w, link);
    if (score < 20 || busy.has(link.lo) || busy.has(link.hi)) continue;
    const a = index.get(link.lo),
      b = index.get(link.hi);
    if (!a || !b || !available(w, a) || !available(w, b)) continue;
    for (const [who, peer] of [
      [a, b],
      [b, a],
    ]) {
      if ((best.get(who.id) ?? 0) < score) {
        result.set(who.id, peer);
        best.set(who.id, score);
      }
    }
  }
  return result;
}
export function stopStudy(w:World){
  const study=w.society?.study;
  if(study&&study.samples<60)study.stopped=true;
}
export function detach(w: World, ids: Map<number, number>, to?: World) {
  if (!w.society) return;
  if(w.society.study&&ids.has(w.society.study.id))stopStudy(w);
  for (const [id, b] of Object.entries(w.society.links)) {
    const a = ids.get(b.lo),
      c = ids.get(b.hi);
    if (a === undefined && c === undefined) continue;
    delete w.society.links[id];
    if (to && a !== undefined && c !== undefined) {
      if (!to.society) setSociety(to, false);
      to.society!.links[key(a, c)] = {
        ...b,
        lo: Math.min(a, c),
        hi: Math.max(a, c),
        last: to.time - (w.time - b.last),
      };
    }
  }
}
export function validSociety(w: World) {
  const s = w.society;
  if (s === undefined) return true;
  if (
    !s ||
    s.version !== 1 ||
    (s.herds!==undefined && s.herds!==true) ||
    typeof s.active !== "boolean" ||
    typeof s.links !== "object" ||
    !s.links ||
    Array.isArray(s.links)
  )
    return false;
  const living = new Map(w.animals.map((a) => [a.id, a]));
  for (const [id, b] of Object.entries(s.links)) {
    if (
      !b ||
      ![b.lo, b.hi, b.last, b.visits, b.points].every(Number.isSafeInteger) ||
      b.lo >= b.hi ||
      id !== key(b.lo, b.hi) ||
      b.visits < 1 ||
      b.last > w.time ||
      b.points < 16 ||
      b.points > Math.min(b.visits * 16, 100)
    )
      return false;
    const a = living.get(b.lo),
      c = living.get(b.hi);
    if (!a || !c || a.species !== c.species) return false;
    // A transferred pair can predate the local clock. Both passports must
    // establish that they already lived in another park.
    if (!(a.passport && c.passport) && b.last < 10 * (b.visits - 1))
      return false;
  }
  return true;
}
