import { crocodilian } from "./fauna.ts";
import { isCetacean } from "./cetaceans.ts";
import { room, validLimits } from "./population.ts";
import {comfortRemaining} from "./rounds.ts";
import { pedigree } from "./lifetime.ts";
import { type Traits, broodTime, offspring, matches } from "./traits.ts";
import { talonMap } from "./dromaeosaurs.ts";
import { scrubMap } from "./ceratopsians.ts";
import { shoalsMap } from "./terrapins.ts";
import { cliffMap } from "./pterosaurs.ts";
import { pelagicMap } from "./ichthyosaurs.ts";
import { active } from "./expedition.ts";
import { reefMap } from "./catsharks.ts";
import { den, burrows, isDenMammal } from "./foxes.ts";
import { fossils, fern } from "./permian.ts";
import { percidMap } from "./school.ts";
import { isGrazer, grazers, pasture } from "./equids.ts";
import { stock } from "./school.ts";
import { near, catalog, type World, type Species, introduce } from "./world.ts";
import { growth, seniorAt } from "./growth.ts";
import { assess, targets } from "./welfare.ts";
import { nurserySite } from "./nurserySite.ts";
import type { EventEntry } from "./journal.ts";
import { recognitionTicks } from "./encounters.ts";
type Animal = World["animals"][number];
export type Sex = "雌" | "雄";
export type Brood = {
  sire: number;
  started: number;
  laid?: number;
  elapsed: number;
};
export type Pedigree = { dam: number; sire: number; vigor: number; traits?: Traits };
// Game seconds of incubation. One independent juvenile represents a clutch.
export const incubation: Record<Species, number> = {
  歐鯽: 19,
  草魚: 25,
  錦鯉: 18,
  ...fossils((n) => fern[n].incubation),
  ...stock("incubation"),
  ...percidMap((p) => p.incubation),
  ...reefMap((p) => p.incubation),
  ...cliffMap((p) => p.incubation),
  ...shoalsMap((p) => p.incubation),
  ...scrubMap((p) => p.incubation),
  ...talonMap((p) => p.incubation),
  ...pelagicMap((p) => p.gestation),
  黑鳶: 30,
  白腹海鵰: 36,
  哈斯特鷹: 40,
  密西西比短吻鱷: 32,
  古巴鱷: 30,
  馬來長吻鱷: 36,
  澳洲淡水鱷: 28,
  灣鱷: 34,
  ...grazers((n) => pasture[n].gestation),
  ...den((n) => burrows[n].gestation),
  異齒龍: 38,
};
export function sex(a: Animal): Sex {
  return a.sex ?? (a.id % 2 ? "雌" : "雄");
}
export function vigor(a: Pick<Animal,"parents"|"passport"|"id">) {
  return a.parents?.vigor ?? 40 + ((Math.imul(a.passport?.number ?? a.id, 13) >>> 0) % 21);
}
export function inherited(dam: Animal, sire: Animal, time: number) {
  const mutation =
    (((Math.imul(dam.passport?.number ?? dam.id, 31) ^
      Math.imul(sire.passport?.number ?? sire.id, 79) ^
      Math.imul(time, 113)) >>>
      0) %
      11) -
    5;
  return Math.min(
    100,
    Math.max(0, Math.round((vigor(dam) + vigor(sire)) / 2) + mutation),
  );
}
export function energyCost(a: Animal, now = 0, park?:World) {
  return (
    (a.parents ? 1 + (50 - a.parents.vigor) / 500 : 1) *
    (now >= seniorAt(a) ? (park && comfortRemaining(park,a.id)>0 ? 1.05 : 1.15) : 1)
  );
}
export function tendsYoung(a: Animal) {
  return (
    crocodilian(a.species) ||
    isCetacean(a.species) ||
    isDenMammal(a.species) ||
    isGrazer(a.species) ||
    catalog[a.species].domain === "飛行"
  );
}
// A foal seeks the mare. Both raptor parents can attend a fledgling.
// A crocodile hatchling stays with the guarding female.
export function caregiver(child: Animal, adult: Animal, time: number) {
  return (
    child.parents !== undefined &&
    tendsYoung(child) &&
    growth(child, time).stage === "幼年" &&
    (child.parents.dam === adult.id ||
      (catalog[child.species].domain === "飛行" &&
        child.parents.sire === adult.id))
  );
}
export function familyContact(a: Animal, b: Animal, time: number) {
  if (caregiver(a, b, time))
    return a.parents!.dam === b.id ? "靠近母親" : "靠近父親";
  if (caregiver(b, a, time)) return "守護幼體";
}

// Read the age at the encounter, not the current life stage. Old saves
// without the journal never acquire inferred interactions.
export function familyEvent(a: Animal, e: EventEntry, animals: Animal[]) {
  if (e.kind !== "互動") return;
  const b = animals.find((other) => other.id === e.value);
  if (!b || b.species !== a.species) return;
  const kind = familyContact(a, b, e.at);
  if (!kind || e.at < (a.rearedSince ?? 0) || e.at < (b.rearedSince ?? 0))
    return;
  return { kind, peer: b.id, at: e.at };
}
export function recentFamily(a: Animal, animals: Animal[]) {
  const events = a.journal ?? [];
  for (let i = events.length - 1; i >= 0; i--) {
    const visit = familyEvent(a, events[i], animals);
    if (visit) return visit;
  }
}

// Schedule one short rendezvous at a time. Never interrupt an in-flight
// reservation or advance the encounter clock before both bodies arrive.
export function attendance(w: World, index: Map<number, Animal>) {
  const pairs = new Map<number, Animal>();
  const free = (a: Animal) =>
    a.hunger < 42 &&
    a.thirst < 37 &&
    a.energy >= 20 &&
    !a.climb &&
    !a.brood &&
    (!a.timer || a.action === "社交") &&
    !pairs.has(a.id);
  for (const child of w.animals) {
    if (!child.parents || !tendsYoung(child) || !free(child)) continue;
    const age = w.time - child.rearedSince!;
    if (child.memory && w.time - child.memory.at < 300) continue;
    const { dam, sire } = child.parents;
    for (const id of Math.floor(age / 360) % 2 ? [sire, dam] : [dam, sire]) {
      const parent = index.get(id);
      if (!parent || !caregiver(child, parent, w.time) || !free(parent))
        continue;
      pairs.set(id, child);
      pairs.set(child.id, parent);
      break;
    }
  }
  return pairs;
}
// A parent can finish drinking one tick before its young and already
// have a patrol queued. Resolve both intentions before either starts a step.
// Only encounters() can establish contact and record a completed greeting.
export function waitForFamily(
  w: World,
  visits: Map<number, Animal>,
  seeking?: Map<number, Animal>,
) {
  for (const child of visits.values()) {
    if (!child.parents) continue;
    const parent = visits.get(child.id)!;
    if (
      !caregiver(child, parent, w.time) ||
      (!parent.path.length && !child.path.length) ||
      !near(child.p, w).includes(parent.p) ||
      w.land[child.p].h !== w.land[parent.p].h
    )
      continue;
    const pair = [child, parent];
    if (
      pair.some(
        (a) =>
          a.t > 0 ||
          a.passage ||
          a.contact ||
          a.timer ||
          a.brood ||
          seeking?.has(a.id) ||
          w.land[a.p].type === "食臺" ||
          (a.path.length && a.action !== "巡遊" && a.action !== "社交") ||
          a.hunger >= 42 ||
          a.thirst >= 37 ||
          a.energy < 20,
      )
    )
      continue;
    for (const a of pair) {
      a.path = [];
      a.action = "社交";
      a.timer = 1;
    }
  }
}
// If both have actually reached neighbouring cells, allow time to
// acknowledge each other before choosing the next discretionary move.
export function greet(w: World, index: Map<number, Animal>) {
  for (const child of w.animals) {
    if (!child.parents || child.contact?.since !== w.time) continue;
    const adult = index.get(child.contact.peer)!;
    if (!caregiver(child, adult, w.time)) continue;
    const pair = [adult, child];
    if (
      pair.some(
        (a) =>
          a.t > 0 ||
          a.passage ||
          a.brood ||
          a.hunger >= 42 ||
          a.thirst >= 37 ||
          a.energy < 20,
      )
    )
      continue;
    for (const a of pair) {
      a.path = [];
      a.action = "社交";
      a.timer = Math.max(a.timer, recognitionTicks);
    }
  }
}
export function related(w: World, a: Animal, b: Animal) {
  const index = new Map(pedigree(w).map((x) => [x.id, x]));
  function ancestry(id: number) {
    const family = new Set([id]);
    for (const p of family) {
      const parents = index.get(p)?.parents;
      if (parents) {
        family.add(parents.dam);
        family.add(parents.sire);
      }
    }
    return family;
  }
  const first = ancestry(a.id);
  for (const id of ancestry(b.id)) if (first.has(id)) return true;
  return false;
}
export function mother(w: World, a: Animal) {
  return a.brood ? a : w.animals.find((d) => d.brood?.sire === a.id);
}
// Count each reserved offspring at its own species' adult footprint.
// A selected parent and its mate share the same existing reservation.
export function familySpace(w: World, a: Animal, report = assess(w, a)) {
  const dam = mother(w, a);
  const booked = !!dam && report.info.cells.has(dam.p);
  const demand = report.reserved + (booked ? 0 : targets[a.species].area);
  return {
    booked,
    space: report.space,
    demand,
    gap: Math.max(0, demand - report.space),
  };
}
export function familyPolicy(w: World, a: Animal) {
  if (mother(w, a)) return "請先完成繁育計畫";
  if (a.contraception) delete a.contraception;
  else a.contraception = true;
  return "";
}
export function condition(w: World, a: Animal, b: Animal) {
  if (a.climb || b.climb) return "請等雙方回到地面再配對";
  if (w.vet?.ward?.ids.some(id=>id===a.id||id===b.id)) return "休養區觀察中，暫停配對";
  if (a.species !== b.species || a === b || sex(a) === sex(b))
    return "請選同種雌雄各一隻";
  if (growth(a, w.time).remaining || growth(b, w.time).remaining)
    return "雙方成年後才能配對";
  if (a.contraception || b.contraception) return "個體節育中，請至家譜解除";
  // Let existing pregnancies and clutches finish across a birthday.
  if (
    (w.time >= seniorAt(a) || w.time >= seniorAt(b)) &&
    a.brood?.sire !== b.id &&
    b.brood?.sire !== a.id
  )
    return "高齡個體停止新配對";
  if (a.brood?.sire !== b.id && b.brood?.sire !== a.id) {
    const issue = room(w,a.species);
    if(issue)return issue;
  }
  if (related(w, a, b)) return "有共同血親，請選其他個體";
  const report = assess(w, a);
  if (!report.info.cells.has(b.p)) return "請接通雙方棲地";
  if (!report.info.stock || !report.info.water) return "請接通飲水點並補足食臺";
  if ([a, b].some((x) => x.health < 100 || x.hunger > 85 || x.thirst > 85))
    return "請先照護雙親，恢復健康並補足飲食";
  const target = targets[a.species];
  const { gap } = familySpace(w, a, report);
  if (gap > 0) return "含幼體成年預留，需再擴充 " + gap + " 格";
  if (report.line < target.line)
    return "請留出 " + target.line + " 格同高直線通道";
  if (target.pool && (!report.dry || report.connectedWater < target.pool))
    return "請保留草地與連通泳道";
  return "";
}
export function begin(w: World, first: number, second: number) {
  if (w.watch?.incident && [first, second].includes(w.watch.incident.id))
    return "救援結案後才能配對";
  if (active(w, "節育")) return "本園已啟用節育";
  const a = w.animals.find((x) => x.id === first),
    b = w.animals.find((x) => x.id === second);
  if (!a || !b) return "找不到配對個體";
  if (mother(w, a) || mother(w, b)) return "已有繁育計畫";
  const reason = condition(w, a, b);
  if (reason) return reason;
  const [dam, sire] = sex(a) === "雌" ? [a, b] : [b, a];
  dam.brood = { sire: sire.id, started: w.time, elapsed: 0 };
  return "";
}
export function cancel(w: World, id: number) {
  const dam = w.animals.find((x) => x.id === id);
  if (!dam?.brood || dam.brood.laid !== undefined) return false;
  delete dam.brood;
  return true;
}
export function courtshipTicks(w: World, dam: Animal) {
  const plan = dam.brood;
  if (!plan || dam.contact?.peer !== plan.sire) return 0;
  return Math.min(recognitionTicks, w.time - Math.max(plan.started + 1, dam.contact.since) + 1);
}
export function hatch(w: World) {
  // Runs after movement. Newborns begin moving on the next tick.
  for (const dam of w.animals) {
    const plan = dam.brood;
    if (!plan) continue;
    const sire = w.animals.find((b) => b.id === plan.sire)!;
    if (plan.laid === undefined) {
      if (courtshipTicks(w, dam) < recognitionTicks) continue;
      if (!condition(w, dam, sire)) plan.laid = w.time;
      continue;
    }
    // Re-evaluate welfare every simulated second, including the release check.
    if ((w.time - plan.laid) % 10 || condition(w, dam, sire)) continue;
    const total = broodTime(incubation[dam.species],dam,sire);
    plan.elapsed = Math.min(total, plan.elapsed + 1);
    if (plan.elapsed < total) continue;
    const p = nurserySite(w, dam);
    if (p === undefined) continue;
    const child = introduce(w, p, dam.species, true);
    child.parents = {
      dam: dam.id,
      sire: sire.id,
      vigor: inherited(dam, sire, w.time),
      traits: offspring(dam, sire, w.time),
    };
    delete dam.brood;
  }
}

export function validFamilies(w: World) {
  if (!validLimits(w)) return false;
  const byId = new Map(pedigree(w).map((a) => [a.id, a]));
  const assigned = new Set<number>();
  const validTime = (t: number) =>
    Number.isSafeInteger(t) && t >= 0 && t <= w.time;
  for (const a of byId.values()) {
    if (
      a.adultSince !== undefined &&
      (!(validTime(a.adultSince) || (a.passport && Number.isSafeInteger(a.adultSince) && a.adultSince<0)) || a.rearedSince !== undefined)
    )
      return false;
    if (
      a.contraception !== undefined &&
      (a.contraception !== true || mother(w, a))
    )
      return false;
    if (a.sex !== undefined && a.sex !== "雌" && a.sex !== "雄") return false;
    if (a.parents !== undefined) {
      const d = byId.get(a.parents?.dam),
        s = byId.get(a.parents?.sire),
        at = a.rearedSince;
      if (
        !d ||
        !s ||
        at === undefined ||
        d.id >= a.id ||
        s.id >= a.id ||
        d.species !== a.species ||
        s.species !== a.species ||
        sex(d) !== "雌" ||
        sex(s) !== "雄" ||
        growth(d, at).remaining ||
        growth(s, at).remaining ||
        related(w, d, s) ||
        inherited(d, s, a.passport?.born ?? at) !== a.parents.vigor ||
        (a.parents.traits !== undefined && !matches(a.parents.traits, offspring(d,s,a.passport?.born ?? at)))
      )
        return false;
    }
    if (a.brood !== undefined) {
      const p = a.brood,
        b = w.animals.find(x=>x.id===p?.sire);
      if (
        !b ||
        assigned.has(b.id) ||
        sex(a) !== "雌" ||
        sex(b) !== "雄" ||
        b.species !== a.species ||
        !validTime(p.started) ||
        growth(a, p.started).remaining ||
        growth(b, p.started).remaining ||
        related(w, a, b) ||
        !Number.isSafeInteger(p.elapsed) ||
        p.elapsed < 0 ||
        p.elapsed > broodTime(incubation[a.species],a,b)
      )
        return false;
      if (
        p.laid === undefined
          ? p.elapsed !== 0
          : !validTime(p.laid) ||
            p.laid < p.started + recognitionTicks ||
            p.laid + p.elapsed * 10 > w.time
      )
        return false;
      assigned.add(b.id);
    }
  }
  return true;
}

// Sum expected founder contributions over the active population. IDs precede
// offspring, so we can distribute weight backwards without expanding a tree.
export function founderBalance(w: World, species: Species) {
  const living = new Set(w.animals.filter(a=>a.species===species).map(a=>a.id));
  const members = pedigree(w)
    .filter((a) => a.species === species)
    .sort((a, b) => b.id - a.id);
  const share = new Map<number, number>();
  if (!living.size) return { founders: 0, effective: 0, largest: 0 };
  for (const a of members) {
    const amount = (share.get(a.id) ?? 0) + (living.has(a.id) ? 1 / living.size : 0);
    if (!amount) continue;
    if (!a.parents) {
      share.set(a.id, amount);
      continue;
    }
    share.delete(a.id);
    for (const id of [a.parents.dam, a.parents.sire])
      share.set(id, (share.get(id) ?? 0) + amount / 2);
  }
  const weights = [...share.values()];
  return {
    founders: share.size,
    effective: 1 / weights.reduce((s, x) => s + x * x, 0),
    largest: Math.max(...weights),
  };
}
