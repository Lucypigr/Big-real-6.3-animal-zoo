import { jam } from "./drainage.ts";
import { applied } from "./research.ts";
import { skyAt } from "./climate.ts";
import { active } from "./expedition.ts";
import { allocate } from "./finance.ts";
import { gate, links, near, publicWay, type World } from "./world.ts";

// One unit of load is billed at $1 per 100 ticks. Carry fractions across
// switches, outages and save/load to avoid free energy at a cycle boundary.
export const packs = [
  { water: 6, power: 8, cost: 120 },
  { water: 16, power: 20, cost: 180 },
  { water: 40, power: 50, cost: 330 },
  { water: 128, power: 192, cost: 650 },
  { water: 450, power: 675, cost: 1100 },
];
export const conduitCost = 12,
  chargeCost = 40,
  chargeTicks = 300,
  lifespan = 12000;
export type Utilities = {
  version: 1;
  tier: number;
  lines: number[];
  shut: boolean;
  backup: number;
  wear: number;
  water: number;
  power: number;
  billed: number;
  // Store only pond cells below full quality.
  waterLoss: Record<number, number>;
};
export type Consumer = {
  kind: "排水泵" | "研究站" | "禮品店" | "茶屋" | "淨水泵" | "驛站";
  p: number;
  cells: number[];
  water: number;
  power: number;
  issue: "" | "缺管線" | "停機" | "超出水量" | "超出電量";
};
type Grid = {
  connected: Set<number>;
  sites: Consumer[];
  byCell: Map<number, Consumer>;
  water: number;
  power: number;
  demandWater: number;
  demandPower: number;
};
// Invalidated by changes to the terrain or equipment. Never persist derived
// connectivity in player saves or trust a cached route after a transfer.
const networks = new WeakMap<Utilities, Grid>();
export function invalidateGrid(w: World) {
  if (w.utilities) networks.delete(w.utilities);
}
function buildGrid(w: World, u: Utilities): Grid {
  const connected = new Set([gate]),
    pipes = new Set(u.lines);
  for (const p of connected)
    for (const n of links(w, p))
      if (pipes.has(n) || publicWay(w.land[n].type)) connected.add(n);
  const sites: Consumer[] = [];
  const byCell = new Map<number, Consumer>();
  function add(
    kind: Consumer["kind"],
    p: number,
    cells: number[],
    water: number,
    power: number,
  ) {
    const site: Consumer = { kind, p, cells, water, power, issue: "" };
    sites.push(site);
    for (const n of cells) byCell.set(n, site);
  }
  // Keep quarantined animals first, then pond life support, then retail.
  if (w.institute) {
    const delta=w.research ? applied(w,"環保")?-1:1:0;
    add("研究站", gate, [gate], 2+delta, 4+delta);
  }
  const visited = new Set<number>();
  for (let p = 0; p < w.land.length; p++) {
    if (w.land[p].type !== "池塘" || visited.has(p)) continue;
    const pond = new Set([p]);
    for (const i of pond)
      for (const n of near(i, w))
        if (w.land[n].type === "池塘" && w.land[i].h === w.land[n].h)
          pond.add(n);
    for (const i of pond) visited.add(i);
    // Generated wetlands remain natural until joined to an excavated
    // pool, stocked by introduction or equipped with a feeding station.
    if (
      [...pond].every(
        (i) =>
          w.land[i].naturalPond &&
          !u.waterLoss[i] &&
          !near(i, w).some((n) => w.land[n].type === "食臺"),
      )
    )
      continue;
    add(
      "淨水泵",
      p,
      [...pond],
      Math.ceil(pond.size / 3),
      Math.ceil(pond.size / 2),
    );
  }
  for (let p = 0; p < w.land.length; p++)
    if (w.land[p].type === "茶屋") add("茶屋", p, [p], 2, 2);
  for (const [p,c] of w.land.entries())
    if(c.type==="禮品店") add("禮品店",p,[p],1,2);
  for (const [p, c] of w.land.entries())
    if (c.type === "驛站" && w.vet?.clinic?.site===p) add("驛站",p,[p],w.vet.clinic.hatch?4:3,(w.vet.clinic.bench?5:4)+(w.vet.clinic.hatch?2:0));
    else if (c.type === "驛站") add("驛站", p, [p], w.inns?.sites[p]?5:w.amenities?.sites[p]?.kind==="公廁"?4:w.amenities?.sites[p]?2:3, w.inns?.sites[p]?3:1);
  if (w.drainage) for (const [key, g] of Object.entries(w.drainage.inlets))
    if (g.pump && g.on && g.used < jam) add("排水泵", +key, [+key], 0, 3);
  let water = 0,
    power = 0,
    demandWater = 0,
    demandPower = 0;
  const pack = packs[u.tier];
  for (const site of sites) {
    demandWater += site.water;
    demandPower += site.power;
    if (!site.cells.some((p) => connected.has(p))) site.issue = "缺管線";
    else if ((u.shut || u.wear >= lifespan) && !u.backup) site.issue = "停機";
    else if (water + site.water > pack.water) site.issue = "超出水量";
    else if (power + site.power > pack.power) site.issue = "超出電量";
    else {
      water += site.water;
      power += site.power;
    }
  }
  return { sites, byCell, connected, water, power, demandWater, demandPower };
}
export function network(w: World) {
  const u = w.utilities;
  if (!u) return;
  let grid = networks.get(u);
  if (!grid) {
    grid = buildGrid(w, u);
    networks.set(u, grid);
  }
  return grid;
}
export function supplied(w: World, p: number) {
  return !w.utilities || network(w)?.byCell.get(p)?.issue === "";
}
function pay(w: World, money: number) {
  w.spent += money;
  w.cash -= money;
  allocate(w, "utilities", money);
}
export function upgrade(w: World, target: number) {
  const pack = packs[target];
  if (!pack || target !== (w.utilities?.tier ?? -1) + 1) return "方案已變更";
  if (w.cash < pack.cost) return "資金不足";
  pay(w, pack.cost);
  if (!w.utilities)
    w.utilities = {
      version: 1,
      tier: 0,
      lines: [],
      shut: false,
      backup: 0,
      wear: 0,
      water: 0,
      power: 0,
      billed: 0,
      waterLoss: {},
    };
  else w.utilities.tier = target;
  invalidateGrid(w);
  return "";
}
// Weighted search: one new segment costs more than any detour over existing
// buried lines. Public walkway ducts are included in the utility contract.
export function pipePlan(w: World, p: number) {
  const u = w.utilities,
    grid = network(w);
  const target = grid?.byCell.get(p);
  if (!grid || !u || !target || target.issue !== "缺管線") return;
  const lines = new Set(u.lines);
  const d = new Map<number, number>(),
    prev = new Map<number, number>();
  const queue = new Set(grid.connected);
  for (const n of queue) d.set(n, 0);
  while (queue.size) {
    let current = -1,
      best = Infinity;
    for (const n of queue)
      if (d.get(n)! < best) {
        current = n;
        best = d.get(n)!;
      }
    queue.delete(current);
    if (target.cells.includes(current)) {
      const path = [];
      for (let i = current; prev.has(i); i = prev.get(i)!)
        if (!lines.has(i) && !publicWay(w.land[i].type)) path.push(i);
      return { path, cost: path.length * conduitCost };
    }
    for (const n of links(w, current)) {
      const value =
        best +
        1 +
        (lines.has(n) || publicWay(w.land[n].type) ? 0 : w.land.length);
      if (value < (d.get(n) ?? Infinity)) {
        d.set(n, value);
        prev.set(n, current);
        queue.add(n);
      }
    }
  }
}
export function connect(w: World, p: number, quote: number) {
  const plan = pipePlan(w, p);
  if (!plan || plan.cost !== quote) return "管線已變動，請重新估價";
  if (w.cash < plan.cost) return "資金不足";
  pay(w, plan.cost);
  w.utilities!.lines.push(...plan.path);
  invalidateGrid(w);
  return "";
}
export function dismantle(w: World, p: number) {
  const u = w.utilities;
  if (!u || !u.lines.includes(p)) return "此格沒有支線";
  u.lines = u.lines.filter((n) => n !== p);
  invalidateGrid(w);
  return "";
}
export function breaker(w: World) {
  if (!w.utilities) return "尚未啟用水電";
  w.utilities.shut = !w.utilities.shut;
  invalidateGrid(w);
  return "";
}
export function recharge(w: World) {
  const u = w.utilities;
  if (!u || u.backup) return "現有備援尚未耗盡";
  if (w.cash < chargeCost) return "資金不足";
  pay(w, chargeCost);
  u.backup = chargeTicks;
  invalidateGrid(w);
  return "";
}
export function maintenance(w: World) {
  const u = w.utilities;
  if (!u || !u.wear) return "目前不需保養";
  const fee = u.wear === lifespan ? 60 : 35;
  if (w.cash < fee) return "資金不足";
  pay(w, fee);
  u.wear = 0;
  invalidateGrid(w);
  return "";
}
export function utilitiesTick(w: World) {
  const u = w.utilities;
  if (!u) return;
  const grid = network(w)!;
  if (grid.power) {
    const climate = w.climate && skyAt(w.climate, w.time);
    // Lighting and climate control draw only available spare capacity.
    const extra = climate
      ? Number(climate.light === "夜間") +
        Number(climate.temp >= 30 || climate.temp < 5)
      : 0;
    u.power += Math.min(packs[u.tier].power, grid.power + extra);
    u.water += grid.water;
    const fee = Math.floor((u.power + u.water) / 100) - u.billed;
    if (fee) {
      pay(w, fee);
      u.billed += fee;
    }
  }
  if (w.time % 100 === 0) {
    for (const site of grid.sites)
      if (site.kind === "淨水泵") {
        for (const p of site.cells) {
          const loss = (u.waterLoss[p] ?? 0) + (site.issue ? 5 : -10);
          if (loss <= 0) {
            // A restored natural basin with its last pump removed can return
            // to passive wetland status. Recompute just as a reload would.
            if (w.land[p].naturalPond && u.waterLoss[p]) invalidateGrid(w);
            delete u.waterLoss[p];
          } else u.waterLoss[p] = Math.min(100, loss);
        }
      }
    if (!active(w, "福利保護"))
      for (const a of w.animals)
        if ((u.waterLoss[a.p] ?? 0) > 50 && a.health > 0) {
          a.waterInjury = { at: w.time, cell: a.p, loss: u.waterLoss[a.p] };
          a.health = Math.max(0, a.health - 2);
        }
  }
  // Count the current tick in full, including the final unit of backup.
  if (grid.power) {
    if (u.shut || u.wear >= lifespan) {
      if (--u.backup === 0) invalidateGrid(w);
    } else if (++u.wear === lifespan) invalidateGrid(w);
  }
}
// Keep the original tile even if the pond is later rebuilt. Legacy grids
// accept every integer loss, including values between normal pump steps.
export function validWaterInjury(w: World, hit: World["animals"][number]["waterInjury"], at: number) {
  return hit === undefined || (!!w.utilities && !!hit && !Array.isArray(hit) &&
    Number.isSafeInteger(hit.at) && hit.at > 0 && hit.at <= at && hit.at % 100 === 0 &&
    Number.isSafeInteger(hit.cell) && hit.cell >= 0 && hit.cell < w.land.length &&
    Number.isSafeInteger(hit.loss) && hit.loss > 50 && hit.loss <= 100);
}
export function validUtilities(w: World) {
  const u = w.utilities;
  if (u === undefined) return true;
  const valid = (n: number, max: number) =>
    Number.isSafeInteger(n) && n >= 0 && n <= max;
  const tile = (p: number) => valid(p, w.land.length - 1);
  return (
    !!u &&
    u.version === 1 &&
    valid(u.tier, packs.length - 1) &&
    typeof u.shut === "boolean" &&
    valid(u.backup, chargeTicks) &&
    valid(u.wear, lifespan) &&
    valid(u.power, w.time * packs[u.tier].power) &&
    valid(u.water, w.time * packs[u.tier].water) &&
    Number.isSafeInteger(u.water + u.power) &&
    u.billed === Math.floor((u.water + u.power) / 100) &&
    u.billed <= w.spent &&
    Array.isArray(u.lines) &&
    u.lines.length < w.land.length &&
    new Set(u.lines).size === u.lines.length &&
    u.lines.every((p) => tile(p) && p !== gate) &&
    !!u.waterLoss &&
    typeof u.waterLoss === "object" &&
    !Array.isArray(u.waterLoss) &&
    Object.entries(u.waterLoss).every(
      ([k, n]) =>
        String(+k) === k &&
        tile(+k) &&
        w.land[+k]?.type === "池塘" &&
        valid(n, 100) &&
        n > 0,
    )
  );
}
