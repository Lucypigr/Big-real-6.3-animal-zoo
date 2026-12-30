import { inUse } from "./flight.ts";
import { admission, type Party } from "./admission.ts";
import { care } from "./care.ts";
import {
  accessRules,
  links,
  catalog,
  tick,
  x,
  z,
  type Species,
  type World,
} from "./world.ts";
import { dayTicks } from "./finance.ts";

// Snapshot the original cohort. Later births still move and consume food,
// but are not counted as animals that waited from the start.
export function intakeStudy(
  source: World,
  cells?: Set<number>,
  afterTick?: (state: World) => void,
) {
  const w = structuredClone(source);
  const cohort = w.animals
    .filter((a) => !cells || cells.has(a.p))
    .map((a) => ({
      id: a.id,
      species: a.species,
      lastSeen: 0,
      firstMeal: 0,
      meals: 0,
      peakHunger: a.hunger,
      peakThirst: a.thirst,
      low: a.health,
      initial: a.health,
      left: 0,
    }));
  const rows = new Map(cohort.map((r) => [r.id, r]));
  const duration = 2 * dayTicks;
  let minCash = w.cash;
  for (let step = 1; step <= duration; step++) {
    tick(w);
    afterTick?.(w);
    minCash = Math.min(minCash, w.cash);
    for (const a of w.animals) {
      const row = rows.get(a.id);
      if (!row) continue;
      row.lastSeen = step;
      row.low = Math.min(row.low, a.health);
      row.peakHunger = Math.max(row.peakHunger, a.hunger);
      row.peakThirst = Math.max(row.peakThirst, a.thirst);
      if (a.journal)
        for (let i = a.journal.length - 1; i >= 0; i--) {
          const e = a.journal[i];
          if (e.at !== w.time) break;
          if (e.kind === "進食") {
            row.firstMeal ||= step;
            row.meals++;
            row.peakHunger = Math.max(row.peakHunger, e.value);
          }
          if (e.kind === "飲水")
            row.peakThirst = Math.max(row.peakThirst, e.value);
        }
    }
  }
  for (const r of cohort) if (r.lastSeen < duration) r.left = r.lastSeen + 1;
  return { cohort, duration, minCash, cash: w.cash };
}
export type IntakeReport = ReturnType<typeof intakeStudy>;
export type IntakeRow = IntakeReport & {
  places: number[];
  side?: number;
  expansion?: number[];
  cost?: number;
};

export function metrics(r: IntakeReport) {
  const lost = r.cohort.filter((a) => a.left).length;
  const missed = r.cohort.filter((a) => !a.firstMeal).length;
  const low = Math.min(100, ...r.cohort.map((a) => a.low));
  const wait = Math.max(0, ...r.cohort.map((a) => a.firstMeal || r.duration));
  return { lost, missed, low, wait };
}
export function compareRows(a: IntakeRow, b: IntakeRow) {
  const A = metrics(a),
    B = metrics(b);
  return (
    A.lost - B.lost || A.missed - B.missed || B.low - A.low || A.wait - B.wait
  );
}
export function compareIntake(
  w: World,
  species: Species,
  site: number,
  party: Party,
  progress?: (count: number) => void,
  expand = false,
  second?: number,
  split = false,
) {
  const plan = admission(w, species, site, party, undefined, second);
  if (!plan.next) throw new Error(plan.issue);
  const { cells } = care(plan.next, plan.added[0]);
  const base = intakeStudy(w, cells);
  progress?.(1);
  const selected = { places: plan.places, ...intakeStudy(plan.next, cells) };
  progress?.(2);
  const options: IntakeRow[] = [];
  if (expand) {
    const issues: string[] = [];
    const seen = new Set<string>();
    for (let side = 0; side < 4; side++) {
      const alt = admission(w, species, site, party, side, second);
      if (!alt.next) {
        issues.push(
          shores[side] +
            (catalog[species].domain === "陸地" ? "側 · " : "岸 · ") +
            alt.issue,
        );
        continue;
      }
      const key = alt.expansion
        .slice()
        .sort((a, b) => a - b)
        .join(",");
      if (seen.has(key)) continue;
      seen.add(key);
      options.push({
        side,
        places: alt.places,
        expansion: alt.expansion,
        cost: alt.cost,
        ...intakeStudy(alt.next, cells),
      });
      progress?.(2 + options.length);
    }
    return {
      base,
      selected,
      options: options.sort(compareRows),
      issues,
      gap: plan.gap,
    };
  }
  if (split && party === "一對" && catalog[species].domain === "陸地") {
    // Flood out from stocked trays along the same connected land as care.
    // These are starting positions, never a reservation or a forced AI route.
    const { drink } = accessRules(w, plan.added[0]);
    const zones = new Map<number, { tray: number; steps: number }>();
    for (const p of cells)
      if (w.land[p].type === "食臺" && w.land[p].stock > 0)
        zones.set(p, { tray: p, steps: 0 });
    for (const [p, { tray, steps }] of zones)
      for (const q of links(w, p))
        if (cells.has(q) && !zones.has(q))
          zones.set(q, { tray, steps: steps + 1 });
    const spots = [...zones]
      .filter(
        ([p]) =>
          w.land[p].type === "草地" &&
          !w.animals.some((a) => inUse(a, p)) &&
          w.keeper?.p !== p &&
          w.keeper?.path[0] !== p,
      )
      .sort(
        ([p, a], [q, b]) =>
          a.steps - b.steps || Number(drink(q)) - Number(drink(p)) || p - q,
      );
    const pairs: number[][] = [];
    for (const [i, [p, a]] of spots.entries()) {
      for (const [q, b] of spots.slice(i + 1)) {
        if (
          a.tray === b.tray ||
          links(w, p).includes(q) ||
          (plan.places.includes(p) && plan.places.includes(q))
        )
          continue;
        pairs.push([p, q]);
        if (pairs.length >= 12) break;
      }
      if (pairs.length >= 12) break;
    }
    for (const [p, q] of pairs) {
      const alt = admission(w, species, p, party, undefined, q);
      if (!alt.next) continue;
      options.push({ places: alt.places, ...intakeStudy(alt.next, cells) });
      progress?.(2 + options.length);
      if (options.length === 4) break;
    }
    return {
      base,
      selected,
      options: options.sort(compareRows),
      issues: options.length
        ? []
        : ["請準備兩座有存糧的可達食臺，並在不同食臺附近留出空草地。"],
    };
  }
  // Sample separated starting areas rather than the first few adjacent cells.
  const tried = new Set(plan.places);
  const candidates = [...cells].filter(
    (q) =>
      !tried.has(q) &&
      (w.land[q].type === "草地" || w.land[q].type === "池塘") &&
      !w.animals.some((a) => a.p === q),
  );
  const distance = (q: number) =>
    Math.min(
      ...[...tried].map((p) => Math.abs(x(p) - x(q)) + Math.abs(z(p) - z(q))),
    );
  for (let n = 0; n < 12 && candidates.length && options.length < 4; n++) {
    candidates.sort((a, b) => distance(b) - distance(a) || a - b);
    const p = candidates.shift()!;
    tried.add(p);
    const alt = admission(w, species, p, party);
    if (!alt.next || !alt.places.every((q) => cells.has(q))) continue;
    const row = { places: alt.places, ...intakeStudy(alt.next, cells) };
    options.push(row);
    progress?.(2 + options.length);
  }
  return { base, selected, options: options.sort(compareRows) };
}
export type IntakeComparison = ReturnType<typeof compareIntake>;

export const shores = ["北", "東", "南", "西"];
