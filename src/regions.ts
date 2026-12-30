import { continueHistory } from "./trends.ts";
import { budgetMode } from "./sandbox.ts";
import { enableClimate } from "./climate.ts";
import { fresh, gate, N, x, z, near, links, type World } from "./world.ts";
import {
  capital,
  validExpedition,
  regions,
  type Expedition,
  type Mode,
  type Aid,
} from "./expedition.ts";
// Frequency per hundred cells of water, forest and relief. Scenario maps
// keep their construction corridor flat, custom maps use a smaller clearing.
const biomes = [
  [4, 8, 12],
  [8, 40, 18],
  [17, 55, 10],
  [54, 19, 2],
  [2, 3, 58],
  [15, 10, 42],
  [50, 6, 6],
  [32, 18, 46],
];
export const campaignRegions = [0, 1, 3, 5, 4, 6];
export function newPark(
  mode: Mode,
  stage: number,
  region: number,
  seed: number,
  rules: Aid[] = [],
  history: number[] = [],
  best = 0,
  custom?: Expedition["custom"],
) {
  const w = fresh();
  const e: Expedition = {
    version: 1,
    mode,
    stage,
    region,
    seed,
    rules: [...rules],
    history: [...history],
    best,
    ...(custom !== undefined ? {custom:structuredClone(custom)} : {}),
  };
  w.expedition = e;
  if (!validExpedition(w)) throw Error("無效的任務或地圖");
  w.cash = capital(e);
  if (rules.includes("無限資金")) budgetMode(w, true);
  w.seed = seed;
  if (rules.includes("四季開局")) enableClimate(w);
  if (rules.includes("開放團客")) w.parties = true;
  let rng = seed;
  function roll() {
    rng = (Math.imul(1664525, rng) + 1013904223) >>> 0;
    return rng / 4294967296;
  }
  const [water, trees, relief] = biomes[region];
  const pool = roll() < 0.5 ? 0 : N - 1;
  for (const [i, c] of w.land.entries()) {
    const col = x(i),
      row = z(i);
    if (i === gate || (row === 0 && Math.abs(col - 7) <= 2)) continue;
    const margin = col === 0 || col === N - 1 || row === 0 || row >= 13;
    if (!margin && (mode !== "沙盒" || (Math.abs(col - 7) <= 3 && row <= 6)))
      continue;
    const wet =
      region === 6
        ? Math.abs(pool - col) <= 1
        : region === 7
          ? (col + 2 * row + seed) % 8 < 2
          : roll() * 100 < water;
    if (wet) {
      c.type = "池塘";
      c.naturalPond = true;
    } else if (roll() * 100 < trees) c.type = "林木";
    else if (roll() * 100 < relief)
      c.h = region === 7 || region === 4 ? 1 + Math.floor(2 * roll()) : 1;
  }
  // Verify actual slope links and available working ground at the entrance.
  const seen = new Set([gate]);
  for (const i of seen)
    for (const j of links(w, i)) if (w.land[j].type === "草地") seen.add(j);
  if (!near(gate, w).every((i) => seen.has(i)) || seen.size < 30)
    throw Error("入口不連通");
  return w;
}
export function replay(w: World, advance = false) {
  const e = w.expedition!;
  if (!advance)
    return continueHistory(w, newPark(
      e.mode,
      e.stage,
      e.region,
      e.seed,
      e.rules,
      e.history,
      e.best,
      e.custom,
    ), false);
  if (
    e.mode !== "生涯" ||
    e.result !== "過關" ||
    e.stage + 1 >= campaignRegions.length
  )
    throw Error("沒有下一站");
  const stage = e.stage + 1;
  return continueHistory(w, newPark(
    e.mode,
    stage,
    campaignRegions[stage],
    (e.seed + 2654435761) >>> 0,
    [],
    [...e.history, e.score!],
  ), true);
}
export function terrainText(w: World) {
  return (
    regions[w.expedition!.region] +
    " · 水面 " +
    w.land.filter((c) => c.type === "池塘").length +
    " 格 · 樹林 " +
    w.land.filter((c) => c.type === "林木").length +
    " 格 · 高地 " +
    w.land.filter((c) => c.h > 0).length +
    " 格"
  );
}
