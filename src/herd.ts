// Herd order is a gameplay model, recomputed from live terrain and animals.
// Never persist leader IDs: transfer, death or a new fence may split a herd.
import { accessRules, links, type World } from "./world.ts";
import { disposition, profile } from "./traits.ts";
import { strength, available, setSociety, stopStudy } from "./bonds.ts";
import { isGrazer } from "./equids.ts";
import { isBeakedGrazer, scrub } from "./ceratopsians.ts";
import { youth } from "./growth.ts";
type Animal = World["animals"][number];
export const eligible = (a: Animal) =>
  isGrazer(a.species) ||
  (isBeakedGrazer(a.species) && scrub[a.species].space.social);
export function enableHerd(w: World, on: boolean) {
  if (on) {
    setSociety(w, true);
    w.society!.herds = true;
  } else if (w.society) {
    stopStudy(w);
    delete w.society.herds;
  }
}
function walk(w: World, a: Animal) {
  const { allowed } = accessRules(w, a);
  const distance = new Map([[a.p, 0]]);
  for (const [p, n] of distance)
    for (const q of links(w, p))
      if (!distance.has(q) && allowed(w.land[q].type, q))
        distance.set(q, n + 1);
  return distance;
}
type Member = {
  animal: Animal;
  influence: number;
  adult: boolean;
  fit: boolean;
};
type Group = {
  order: Member[];
  leader?: Animal;
  distance: Map<number, number>;
  radius: number;
};
export function herds(w: World) {
  const result = new Map<number, Group>();
  if (!w.society?.active || !w.society.herds) return result;
  const zone = new Map<number, Map<string, Animal[]>>();
  const groups: Animal[][] = [];
  for (const a of w.animals) {
    if (!eligible(a)) continue;
    let bySpecies = zone.get(a.p);
    if (!bySpecies) {
      bySpecies = new Map();
      for (const p of walk(w, a).keys()) zone.set(p, bySpecies);
    }
    let members = bySpecies.get(a.species);
    if (!members) {
      members = [];
      bySpecies.set(a.species, members);
      groups.push(members);
    }
    members.push(a);
  }
  const owner = new Map<number, Animal[]>(),
    trust = new Map<number, number>();
  for (const group of groups) for (const a of group) owner.set(a.id, group);
  for (const link of Object.values(w.society.links)) {
    if (!owner.has(link.lo) || owner.get(link.lo) !== owner.get(link.hi))
      continue;
    const value = strength(w, link);
    for (const id of [link.lo, link.hi])
      trust.set(id, (trust.get(id) ?? 0) + value);
  }
  for (const members of groups) {
    const order = members
      .map((animal) => {
        const id = animal.id,
          adult = youth(animal, w.time) === 0;
        const fit =
          adult &&
          animal.health >= 65 &&
          !animal.brood &&
          !w.vet?.cases[id] &&
          !w.vet?.ward?.ids.includes(id);
        const influence =
          profile(animal).mass +
          Math.round(disposition(animal).chance * 50) +
          Math.min(50, Math.floor((trust.get(id) ?? 0) / 4));
        return { animal, adult, fit, influence };
      })
      .sort(
        (a, b) =>
          Number(b.fit) - Number(a.fit) ||
          Number(b.adult) - Number(a.adult) ||
          b.influence - a.influence ||
          a.animal.id - b.animal.id,
      );
    const leader =
      members.length >= 3 && order[0].fit ? order[0].animal : undefined;
    const group = {
      order,
      leader,
      distance: leader ? walk(w, leader) : new Map<number, number>(),
      radius: Math.max(2, Math.ceil(Math.sqrt(order.length))),
    };
    for (const a of members) result.set(a.id, group);
  }
  return result;
}
// Take only one legal step toward the leader. Never displace an occupant,
// cut through a feeding station or suppress a higher priority decision.
export function regroup(
  w: World,
  a: Animal,
  group: Group | undefined,
  occupied: Map<number, number>,
) {
  if (
    !group?.leader ||
    group.leader === a ||
    !available(w, a) ||
    a.health < 65 ||
    w.watch?.incident
  )
    return;
  const d = group.distance.get(a.p);
  if (d === undefined || d <= group.radius) return;
  return links(w, a.p).find(
    (q) =>
      group.distance.get(q) === d - 1 &&
      !occupied.has(q) &&
      w.land[q].type !== "食臺",
  );
}
export function report(a: Animal, g: Group | undefined) {
  if (!eligible(a)) return "目前只觀察群居陸生草食動物。";
  if (!g) return "開啟後也會啟用同伴關係。";
  if (g.order.length < 3)
    return (
      "同區同種 " + g.order.length + " / 3，請擴建並引進同伴，或檢查棲地分隔。"
    );
  if (!g.leader) return "目前無適任成體，請檢查健康、育幼及隔離。";
  const rank = g.order.findIndex((m) => m.animal === a);
  const d = g.distance.get(a.p)!;
  const together = g.order.filter(
    (m) => g.distance.get(m.animal.p)! <= g.radius,
  ).length;
  return (
    "帶隊 #" +
    g.leader.id +
    " · 群內順位 " +
    (rank + 1) +
    " / " +
    g.order.length +
    " · " +
    (g.order[rank].fit
      ? "影響力 " + g.order[rank].influence
      : g.order[rank].adult
        ? "暫不帶隊"
        : "幼體") +
    "\n聚集 " +
    together +
    " 隻 · " +
    (d === 0
      ? "帶隊中"
      : d <= g.radius
        ? "在隊內"
        : "距帶隊者 " + d + " 步，需求滿足後再歸群")
  );
}
