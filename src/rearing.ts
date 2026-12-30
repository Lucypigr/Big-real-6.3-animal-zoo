import { assess } from "./welfare.ts";
import { begin, sex } from "./family.ts";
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
      maxHunger = Math.max(maxHunger, animal.hunger);
      if (animal.hunger > 85) firstHunger ??= i;
      if (animal.health < 100 && firstLoss === undefined) {
        firstLoss = i;
        warning = {
          id: animal.id,
          stock: assess(w, animal).info.stock,
          hunger: animal.hunger,
          thirst: animal.thirst,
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
import { deliveryPath, edit, gate, toolCost } from "./world.ts";

export function trayDraft(w: World, id: number, tile: number) {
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
    edit(draft, tile, "食臺") ||
    !deliveryPath(draft, gate, tile) ||
    compareAccess(w, draft) ||
    w.cash - draft.cash !== toolCost("食臺")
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
  const { cells } = assess(w, subject).info;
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
    { tile: number; health: number; lowest: number; cash: number } | undefined;
  let count = 0;
  for (const { tile } of ranked) {
    const draft = trayDraft(w, first, tile);
    if (!draft) continue;
    progress?.(++count);
    const r = projectRearing(draft, first, second);
    if (r.outcome === "已模擬至成年" && (!best || r.minHealth > best.health))
      best = { tile, health: r.minHealth, lowest: r.lowest, cash: r.cash };
    if (best?.health === 100 || count >= 3) break;
  }
  return best;
}
