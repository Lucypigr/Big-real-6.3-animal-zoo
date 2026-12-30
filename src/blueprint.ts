import { crocodilian } from "./fauna.ts";
import { extended } from "./perimeter.ts";
import {
  N,
  upkeep,
  edit,
  toolCost,
  catalog,
  type Species,
  type World,
  type Tile,
} from "./world.ts";

type Lot = { p: number; tool: Tile | Species };
function plan(
  index: number,
  left: Species,
  right: Species,
  depth = 3,
  pairs = false,
) {
  const start = 1 + index * depth;
  const lots: Lot[] = [];
  function add(x: number, z: number, tool: Tile | Species) {
    lots.push({ p: x + N * z, tool });
  }
  if (!index) add(6, 0, "茶屋");
  for (let z = start; z < start + depth; z++) add(7, z, "步道");
  for (const side of [-1, 1]) {
    const species = side < 0 ? left : right;
    const fish = catalog[species].domain === "水生";
    const col = (d: number) => 7 + side * d;
    for (let d = 1; d <= 6; d++) {
      if (!index) add(col(d), start, "圍欄");
      add(col(d), start + depth, "圍欄");
    }
    for (let dz = 1; dz < depth; dz++) {
      add(col(6), start + dz, "圍欄");
      add(
        col(1),
        start + dz,
        dz === 1 || (pairs && dz === 3)
          ? "工作門"
          : dz === 2
            ? "觀景臺"
            : "圍欄",
      );
    }
    add(col(2), start + 1, "食臺");
    add(col(3), start + 1, "池塘");
    if (fish) {
      add(col(2), start + 2, "池塘");
      add(col(3), start + 2, "池塘");
      add(col(4), start + 2, "池塘");
    } else if (crocodilian(species)) {
      add(col(4), start + 1, "池塘");
    }
    add(col(2), start + 2, species);
    if (pairs) {
      add(col(2), start + 3, "食臺");
      add(col(4), start + 4, "池塘");
      add(col(4), start + 2, species);
    }
    if (species === "錦鯉") add(col(3), start + 1, species);
  }
  const cost = lots.reduce((n, l) => n + toolCost(l.tool), 0);
  return { index, lots, cost, left, right };
}
export const phases = [
  plan(0, "錦鯉", "黑鳶"),
  plan(1, "異齒龍", "虹鱒"),
  plan(2, "北極紅點鮭", "白腹海鵰"),
  plan(3, "哈斯特鷹", "灣鱷"),
];
// The same exclusive lots can host either route. Detect progress from the
// actual structures and residents after reload without adding a save flag.
export const coalForest = [
  plan(0, "楔齒龍", "基龍", 5),
  plan(1, "切齒龍", "櫛椎龍", 5),
];
export const foxDens = [plan(0, "赤狐", "北極狐", 6, true)];
export function nextPhase(w: World, route = phases) {
  for (const phase of route) {
    if (
      !phase.lots.every(({ p, tool }) =>
        Object.hasOwn(catalog, tool)
          ? w.animals.filter((a) => a.species === tool).length >=
            phase.lots.filter((l) => l.tool === tool).length
          : w.land[p].type === tool || (tool === "圍欄" && extended(w, p)),
      )
    )
      return phase;
  }
}
// Atomic application: a blocked plot, moving keeper or insufficient cash
// must never charge for a half-built enclosure.
export function expand(
  w: World,
  expected: number,
  young = false,
  route = phases,
) {
  const phase = nextPhase(w, route);
  if (!phase || phase.index !== expected)
    return { error: "藍圖進度已變動，請重新開啟" } as const;
  if (w.cash < phase.cost)
    return { error: "資金不足，還差 $" + (phase.cost - w.cash) } as const;
  const copy = structuredClone(w);
  let first = true;
  for (const { p, tool } of phase.lots) {
    if (w.land[p].type !== "草地" || w.land[p].h !== 0)
      return {
        error: "預定地已有建設或高差，請保留原園或另開空地新園",
      } as const;
    const reason = edit(copy, p, tool, young && first);
    if (Object.hasOwn(catalog, tool)) first = false;
    if (reason) return { error: reason } as const;
  }
  return { world: copy } as const;
}

// New structures occupy previously empty land. Animals share those lots.
export function budget(w: World, phase: (typeof phases)[number]) {
  const added = phase.lots.filter(
    ({ tool }) => !Object.hasOwn(catalog, tool),
  ).length;
  const balance = w.cash - (w.expedition?.backing?.float ? 0 : phase.cost);
  const cycle = upkeep(w) + added;
  return { balance, cycle };
}

// Quoting unfinished lessons uses the same lots and costs as full construction.
// Matching structures are kept in place, not demolished or billed a second time.
export function remainingDens(w:World){
 const full=foxDens[0];
 if(w.animals.length||full.lots.some(({p,tool})=>w.land[p].h!==0||
    (w.land[p].type!=="草地"&&w.land[p].type!==tool)))return foxDens;
 const lots=full.lots.filter(({p,tool})=>w.land[p].type!==tool);
 if(lots.length===full.lots.length)return foxDens;
 return [{...full,lots,cost:lots.reduce((s,l)=>s+toolCost(l.tool),0)}];
}
