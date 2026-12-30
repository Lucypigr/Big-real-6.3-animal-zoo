import { assess } from "./welfare.ts";
import { begin, sex, familySpace } from "./family.ts";
import { nursery } from "./growth.ts";
import { tick, type World } from "./world.ts";

// The preview never advances the active park. Track the actual newborn,
// even when another pair has offspring during the same interval.
export function projectRearing(
  source: World,
  first: number,
  second: number,
  report?: (steps: number, birth?: number) => void,
) {
  const w = structuredClone(source);
  const error = begin(w, first, second);
  if (error) return { error } as const;
  const a = w.animals.find((x) => x.id === first)!;
  const [dam, sire] = sex(a) === "雌" ? [first, second] : [second, first];
  const mother = w.animals.find((x) => x.id === dam)!;
  let child: number | undefined,
    born: number | undefined,
    firstLoss: number | undefined,
    firstDebt: number | undefined,
    firstHunger: number | undefined;
  let warning:
    | {
        id: number;
        stock: number;
        hunger: number;
        thirst: number;
        action: string;
      }
    | undefined;
  let lowest = w.cash,
    minHealth = 100,
    maxHunger = 0;
  let outcome = "十分鐘內未出生";
  const duration = nursery[a.species].minutes * 600;
  for (let i = 0; ; i++) {
    lowest = Math.min(lowest, w.cash);
    if (w.cash < 0) firstDebt ??= i;
    if (child === undefined && i > 0 && !mother.brood) {
      const baby = w.animals.find(
        (x) =>
          x.parents?.dam === dam &&
          x.parents.sire === sire &&
          x.rearedSince === w.time,
      );
      if (!baby) {
        outcome = "繁育中斷";
        break;
      }
      child = baby.id;
      born = i;
    }
    let present = false;
    for (const animal of w.animals) {
      if (animal.id === child) present = true;
      if (animal.id !== child && animal.id !== first && animal.id !== second)
        continue;
      minHealth = Math.min(minHealth, animal.health);
      // A meal or drink can clear the need on the same tick that caused
      // damage. Read the pre-relief value, never a meal from the input save.
      let { hunger, thirst } = animal;
      const journal = animal.journal;
      if (i && journal) {
        for (let j = journal.length - 1; j >= 0 && journal[j].at === w.time; j--) {
          const event = journal[j];
          if (event.kind === "進食") hunger = Math.max(hunger, event.value);
          if (event.kind === "飲水") thirst = Math.max(thirst, event.value);
        }
      }
      maxHunger = Math.max(maxHunger, hunger);
      if (hunger > 85) firstHunger ??= i;
      if (animal.health < 100 && firstLoss === undefined) {
        firstLoss = i;
        warning = {
          id: animal.id,
          stock: assess(w, animal).info.stock,
          hunger,
          thirst,
          action: animal.action,
        };
      }
    }
    if (born !== undefined) {
      if (!present) {
        outcome = "幼體已離園";
        break;
      }
      if (i >= born + duration) {
        outcome = "已模擬至成年";
        break;
      }
    } else if (i >= 6000) break;
    if (i % 600 === 0) report?.(i, born);
    tick(w);
  }
  return {
    error: "",
    outcome,
    steps: w.time - source.time,
    born,
    child,
    lowest,
    cash: w.cash,
    minHealth,
    maxHunger,
    firstDebt,
    firstHunger,
    firstLoss,
    warning,
  } as const;
}

import { compareAccess } from "./brush.ts";
import { feedingArea } from "./nurserySite.ts";
import {
  deliveryPath,
  edit,
  gate,
  toolCost,
  scheduled,
  catalog,
} from "./world.ts";

export function trayCost(move: boolean) {
  return toolCost("食臺") + (move ? toolCost("拆除") : 0);
}

function movable(w: World, from: number) {
  const c = w.land[from];
  return (
    c?.type === "食臺" &&
    !c.share &&
    !scheduled(w, from) &&
    !w.animals.some((a) => a.mealSource === from || a.path.includes(from))
  );
}

export function trayDraft(w: World, id: number, tile: number, from?: number) {
  const a = w.animals.find((a) => a.id === id);
  if (
    !a ||
    !assess(w, a).info.cells.has(tile) ||
    w.land[tile]?.type !== "草地" ||
    w.land[tile].bush ||
    w.land[tile].surface
  )
    return;
  const draft = structuredClone(w);
  if (
    from !== undefined &&
    (catalog[a.species].domain === "水生" ||
      !assess(w, a).coverage.trays.has(from) ||
      !movable(w, from) ||
      edit(draft, from, "拆除"))
  )
    return;
  if (
    edit(draft, tile, "食臺") ||
    !deliveryPath(draft, gate, tile) ||
    compareAccess(w, draft) ||
    w.cash - draft.cash !== trayCost(from !== undefined)
  )
    return;
  return draft;
}

// Rank first, then test a bounded number of actual builds. A short geometric
// distance does not guarantee that the adults can pass each other.
export function trialTrays(
  w: World,
  first: number,
  second: number,
  progress?: (n: number) => void,
) {
  const subject = w.animals.find((a) => a.id === first);
  if (!subject) return;
  const report = assess(w, subject);
  const { cells } = report.info;
  const { space, demand } = familySpace(w, subject, report);
  const move = space === demand;
  if (
    space < demand ||
    w.cash < trayCost(move) ||
    catalog[subject.species].domain === "水生"
  )
    return;
  const sources: (number | undefined)[] = move
    ? [...report.coverage.trays]
        .filter((t) => movable(w, t))
        .sort((a, b) => w.land[a].stock - w.land[b].stock || a - b)
    : [undefined];
  if (!sources.length) return;
  const ranked = [...cells]
    .filter((p) => w.land[p].type === "草地")
    .map((tile) => {
      const { total, longest } = feedingArea(w, cells, false, tile);
      return { tile, total, longest };
    })
    .sort(
      (a, b) => a.longest - b.longest || a.total - b.total || a.tile - b.tile,
    );
  let best:
    | {
        tile: number;
        from?: number;
        health: number;
        lowest: number;
        cash: number;
      }
    | undefined;
  const limit = move ? 6 : catalog[subject.species].domain === "飛行" ? 4 : 3;
  let count = 0;
  // Try alternative sources at each target before moving farther away.
  // Never recommend a feeder that overdraws the park.
  for (const { tile } of ranked)
    for (const from of sources) {
      const draft = trayDraft(w, first, tile, from);
      if (!draft) continue;
      count++;
      progress?.(count);
      const r = projectRearing(draft, first, second);
      if (
        r.outcome === "已模擬至成年" &&
        r.lowest >= 0 &&
        (!best || r.minHealth > best.health)
      )
        best = {
          tile,
          from,
          health: r.minHealth,
          lowest: r.lowest,
          cash: r.cash,
        };
      if (best?.health === 100 || count >= limit) return best;
    }
  return best;
}

import { accessRules, near } from "./world.ts";

export function waterTrialEligible(species: keyof typeof catalog) {
  const domain = catalog[species].domain;
  return domain === "飛行" || domain === "兩棲";
}

export function waterDraft(w: World, id: number, tile: number) {
  const subject = w.animals.find((a) => a.id === id);
  const cell = w.land[tile];
  if (
    !subject ||
    !waterTrialEligible(subject.species) ||
    cell?.type !== "草地" ||
    cell.bush ||
    cell.surface ||
    near(tile, w).some((p) => w.land[p].type === "池塘")
  )
    return;
  const before = assess(w, subject);
  const { space, demand } = familySpace(w, subject, before);
  if (!before.info.cells.has(tile) || space < demand + Number(catalog[subject.species].domain === "飛行")) return;
  // A new pond must not divide the walkable area or shrink a neighbour's habitat.
  if (
    w.animals.some(
      (a) => a.species !== subject.species && assess(w, a).info.cells.has(tile),
    )
  )
    return;
  const draft = structuredClone(w);
  if (
    edit(draft, tile, "池塘") ||
    compareAccess(w, draft) ||
    w.cash - draft.cash !== toolCost("池塘")
  )
    return;
  const resident = draft.animals[w.animals.indexOf(subject)];
  const after = assess(draft, resident);
  if (
    after.info.cells.size !== before.info.cells.size - (catalog[resident.species].domain === "兩棲" ? 0 : 1) ||
    !after.dry ||
    familySpace(draft, resident, after).gap
  )
    return;
  const { drink } = accessRules(w, subject);
  const shores = near(tile, w).filter(
    (p) =>
      after.info.cells.has(p) &&
      w.land[p].type === "草地" &&
      w.land[p].h === cell.h &&
      !drink(p),
  );
  if (shores.length < 2) return;
  return draft;
}

export function trialWater(
  w: World,
  first: number,
  second: number,
  progress?: (n: number) => void,
): ReturnType<typeof trialTrays> {
  const a = w.animals.find((a) => a.id === first);
  if (!a || !waterTrialEligible(a.species) || w.cash < toolCost("池塘"))
    return;
  const { cells } = assess(w, a).info;
  const { drink } = accessRules(w, a);
  const ranked = [...cells]
    .filter((p) => w.land[p].type === "草地" && !drink(p))
    .map((tile) => ({
      tile,
      score: near(tile, w).filter(
        (p) =>
          cells.has(p) &&
          w.land[p].type === "草地" &&
          w.land[p].h === w.land[tile].h &&
          !drink(p),
      ).length,
    }))
    .filter((o) => o.score >= 2)
    .sort((a, b) => b.score - a.score || a.tile - b.tile);
  let best: ReturnType<typeof trialTrays>;
  let n = 0;
  for (const { tile } of ranked) {
    const draft = waterDraft(w, first, tile);
    if (!draft) continue;
    n++;
    progress?.(n);
    const r = projectRearing(draft, first, second);
    if (
      r.outcome === "已模擬至成年" &&
      r.lowest >= 0 &&
      (!best || r.minHealth > best.health)
    )
      best = { tile, health: r.minHealth, lowest: r.lowest, cash: r.cash };
    if (best?.health === 100 || n >= 4) break;
  }
  return best;
}
