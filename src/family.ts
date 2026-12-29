import { catalog, type World, type Species, introduce } from "./world.ts";
import { growth } from "./growth.ts";
import { assess, targets } from "./welfare.ts";
import { inUse } from "./flight.ts";
import { recognitionTicks } from "./encounters.ts";
type Animal = World["animals"][number];
export type Sex = "雌" | "雄";
export type Brood = {
  sire: number;
  started: number;
  laid?: number;
  elapsed: number;
};
export type Pedigree = { dam: number; sire: number; vigor: number };
// Game seconds of incubation. One independent juvenile represents a clutch.
export const incubation: Record<Species, number> = {
  錦鯉: 18,
  虹鱒: 24,
  北極紅點鮭: 26,
  黑鳶: 30,
  白腹海鵰: 36,
  哈斯特鷹: 40,
  灣鱷: 34,
  異齒龍: 38,
};
export function sex(a: Animal): Sex {
  return a.sex ?? (a.id % 2 ? "雌" : "雄");
}
export function vigor(a: Animal) {
  return a.parents?.vigor ?? 40 + ((Math.imul(a.id, 13) >>> 0) % 21);
}
export function inherited(dam: Animal, sire: Animal, time: number) {
  const mutation =
    (((Math.imul(dam.id, 31) ^
      Math.imul(sire.id, 79) ^
      Math.imul(time, 113)) >>>
      0) %
      11) -
    5;
  return Math.min(
    100,
    Math.max(0, Math.round((vigor(dam) + vigor(sire)) / 2) + mutation),
  );
}
export function energyCost(a: Animal) {
  return a.parents ? 1 + (50 - a.parents.vigor) / 500 : 1;
}
export function tendsYoung(a: Animal) {
  return a.species === "灣鱷" || catalog[a.species].domain === "飛行";
}
export function related(w: World, a: Animal, b: Animal) {
  const index = new Map(w.animals.map((x) => [x.id, x]));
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
export function condition(w: World, a: Animal, b: Animal) {
  if (a.species !== b.species || a === b || sex(a) === sex(b))
    return "請選同種雌雄各一隻";
  if (growth(a, w.time).remaining || growth(b, w.time).remaining)
    return "雙方成年後才能配對";
  if (related(w, a, b)) return "有共同血親，請選其他個體";
  const report = assess(w, a);
  if (!report.info.cells.has(b.p)) return "請接通雙方棲地";
  if (!report.info.stock || !report.info.water) return "請接通飲水點並補足食臺";
  if ([a, b].some((x) => x.health < 100 || x.hunger > 85 || x.thirst > 85))
    return "請先照護雙親，恢復健康並補足飲食";
  const target = targets[a.species];
  // Do not promise the same adult space to two simultaneous pairs.
  const pending = w.animals.filter(
    (d) => d.brood && d !== a && d !== b && report.info.cells.has(d.p),
  );
  const gap = report.adult + target.area * (1 + pending.length) - report.space;
  if (gap > 0) return "含幼體成年預留，需再擴充 " + gap + " 格";
  if (report.line < target.line)
    return "請留出 " + target.line + " 格同高直線通道";
  if (target.pool && (!report.dry || report.connectedWater < target.pool))
    return "請保留草地與連通泳道";
  return "";
}
export function begin(w: World, first: number, second: number) {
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
export function site(w: World, dam: Animal) {
  const fish = catalog[dam.species].domain === "水生";
  for (const p of assess(w, dam).info.cells) {
    if (w.land[p].type !== (fish ? "池塘" : "草地")) continue;
    if (w.keeper && (w.keeper.p === p || w.keeper.path[0] === p)) continue;
    if (!w.animals.some((b) => inUse(b, p))) return p;
  }
}
export function hatch(w: World) {
  // Runs after movement. Newborns begin moving on the next tick.
  for (const dam of w.animals) {
    const plan = dam.brood;
    if (!plan) continue;
    const sire = w.animals.find((b) => b.id === plan.sire)!;
    if (plan.laid === undefined) {
      if (
        dam.contact?.peer !== sire.id ||
        w.time - Math.max(plan.started + 1, dam.contact.since) + 1 <
          recognitionTicks
      )
        continue;
      if (!condition(w, dam, sire)) plan.laid = w.time;
      continue;
    }
    // Re-evaluate welfare every simulated second, including the release check.
    if ((w.time - plan.laid) % 10 || condition(w, dam, sire)) continue;
    const total = incubation[dam.species];
    plan.elapsed = Math.min(total, plan.elapsed + 1);
    if (plan.elapsed < total) continue;
    const p = site(w, dam);
    if (p === undefined) continue;
    const child = introduce(w, p, dam.species, true);
    child.parents = {
      dam: dam.id,
      sire: sire.id,
      vigor: inherited(dam, sire, w.time),
    };
    delete dam.brood;
  }
}

export function validFamilies(w: World) {
  const byId = new Map(w.animals.map((a) => [a.id, a]));
  const assigned = new Set<number>();
  const validTime = (t: number) =>
    Number.isSafeInteger(t) && t >= 0 && t <= w.time;
  for (const a of w.animals) {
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
        inherited(d, s, at) !== a.parents.vigor
      )
        return false;
    }
    if (a.brood !== undefined) {
      const p = a.brood,
        b = byId.get(p?.sire);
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
        p.elapsed > incubation[a.species]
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
