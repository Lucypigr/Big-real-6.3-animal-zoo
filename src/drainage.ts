import { allocate, openLedger } from "./finance.ts";
import { skyAt } from "./climate.ts";
import { invalidateGrid, network } from "./utilities.ts";
import { links, near, publicWay, type World } from "./world.ts";
export const warningDepth = 12,
  maxDepth = 36,
  jam = 300;
type Inlet = { pump: boolean; on: boolean; used: number };
export type Drainage = {
  version: 1;
  since: number;
  depth: Record<number, number>;
  inlets: Record<number, Inlet>;
  rain: number;
  naturally: number;
  removed: number;
  emergency: number;
  built: number;
  upgraded: number;
  repairs: number;
};
export function enableDrainage(w: World) {
  if (w.drainage) return "已啟用";
  if (w.hazards?.current?.kind === "風暴" && w.time >= w.hazards.current.start)
    return "風暴中，請於解除後啟用";
  openLedger(w);
  w.drainage = {
    version: 1,
    since: w.time,
    depth: {},
    inlets: {},
    rain: 0,
    naturally: 0,
    removed: 0,
    emergency: 0,
    built: 0,
    upgraded: 0,
    repairs: 0,
  };
  return "";
}
export type Work = "設溝" | "加泵" | "清淤" | "開關" | "移除";
export const charges = { 設溝: 55, 加泵: 75, 清淤: 24, 開關: 0, 移除: 0 };
export function service(w: World, p: number, action: Work) {
  const d = w.drainage,
    g = d?.inlets[p];
  if (
    !d ||
    !Number.isInteger(p) ||
    w.land[p]?.type !== "步道" ||
    !Object.hasOwn(charges, action)
  )
    return "請先啟用並選擇步道";
  if (!g && action !== "設溝") return "請先設置截水溝";
  if (action === "設溝" && g) return "已有截水溝";
  if (action === "加泵" && (!w.utilities || g?.pump))
    return "請先簽約水電，每溝限一泵";
  if (action === "清淤" && !g?.used) return "目前不需清淤";
  if (action === "開關" && !g?.pump) return "尚未加泵";
  const fee = charges[action];
  if (fee && w.cash < fee) return "現金不足";
  switch (action) {
    case "設溝":
      d.built++;
      d.inlets[p] = { pump: false, on: false, used: 0 };
      break;
    case "加泵":
      d.upgraded++;
      g!.pump = g!.on = true;
      break;
    case "清淤":
      d.repairs++;
      g!.used = 0;
      break;
    case "開關":
      g!.on = !g!.on;
      break;
    case "移除":
      delete d.inlets[p];
      break;
  }
  if (fee) {
    w.cash -= fee;
    w.spent += fee;
    allocate(w, action === "清淤" ? "maintenance" : "construction", fee);
  }
  invalidateGrid(w);
  return "";
}
// Inlet laterals run under connected public surfaces. Water can flow
// downhill or level towards the grate, never uphill across a ridge.
export function catchment(w: World, p: number) {
  const areas = new Map([[p, 0]]);
  for (const [q, r] of areas)
    if (r < 2)
      for (const i of links(w, q))
        if (
          !areas.has(i) &&
          publicWay(w.land[i].type) &&
          w.land[i].h >= w.land[q].h
        )
          areas.set(i, r + 1);
  return [...areas.keys()].filter((i) => w.land[i].type === "步道");
}
export function capacity(w: World, p: number) {
  const g = w.drainage?.inlets[p];
  if (!g || g.used >= jam) return 0;
  return g.pump && g.on && network(w)?.byCell.get(p)?.issue === "" ? 22 : 5;
}
export function wetRoads(w: World) {
  const d = w.drainage;
  if (!d) return [];
  return Object.keys(d.depth)
    .map(Number)
    .filter((p) => d.depth[p] >= warningDepth)
    .sort((a, b) => d.depth[b] - d.depth[a] || a - b);
}
export function clearEmergency(w: World) {
  const d = w.drainage;
  if (!d) return;
  d.emergency += Object.values(d.depth).reduce((a, b) => a + b, 0);
  d.depth = {};
}
export function drainTick(w: World) {
  const d = w.drainage!;
  if (w.time % 10) return;
  const storm = w.hazards?.current;
  const severe = storm?.kind === "風暴" && w.time >= storm.start;
  const sky = w.climate && skyAt(w.climate, w.time);
  const rain = w.rainUntil ? (severe || sky?.weather === "暴雨" ? 6 : 3) : 0;
  if (!rain && !Object.keys(d.depth).length) {
    if (severe) storm.cells = [];
    return;
  }
  const depth = d.depth;
  const delta: Record<number, number> = {};
  // Simultaneous downhill transport prevents tile ordering from changing flow.
  for (const [p, c] of w.land.entries()) {
    if (c.type !== "步道") continue;
    const ns = near(p, w);
    const intake = rain
      ? rain -
        Number(ns.some((i) => w.land[i].type === "林木" && w.land[i].h === c.h))
      : 0;
    d.rain += intake;
    depth[p] = (depth[p] ?? 0) + intake;
    const downhill = ns.filter(
      (n) => w.land[n].type === "步道" && c.h > w.land[n].h,
    );
    if (!downhill.length) continue;
    const shift = Math.min(depth[p], 6);
    for (let i = 0; i < shift; i++) {
      const n = downhill[i % downhill.length];
      delta[n] = (delta[n] ?? 0) + 1;
    }
    delta[p] = (delta[p] ?? 0) - shift;
  }
  const evaporation = rain
    ? 1
    : sky && sky.temp >= 30
      ? 3
      : sky && sky.temp <= 0
        ? 1
        : 2;
  for (const key of Object.keys(depth)) {
    const p = Number(key),
      gross = depth[p] + (delta[p] ?? 0);
    const bank = near(p, w).some(
      (i) =>
        w.land[i].h < w.land[p].h &&
        ["草地", "林木", "池塘"].includes(w.land[i].type),
    );
    depth[p] = Math.max(
      0,
      Math.min(maxDepth, gross - evaporation - (bank ? 3 : 0)),
    );
    d.naturally += gross - depth[p];
  }
  for (const [key, g] of Object.entries(d.inlets)) {
    const p = Number(key);
    let left = Math.min(capacity(w, p), jam - g.used);
    if (!left) continue;
    const area = catchment(w, p);
    // Draw the deepest first and re-evaluate after each unit so equal-depth
    // roads share capacity evenly, including overlapping catchments.
    while (left--) {
      const n = area.reduce((a, b) => (depth[a] >= depth[b] ? a : b));
      if (!depth[n]) break;
      depth[n]--;
      g.used++;
      d.removed++;
    }
    if (g.used === jam) invalidateGrid(w);
  }
  for (const key of Object.keys(depth)) if (!depth[+key]) delete depth[+key];
  if (severe) {
    if (storm.protected) clearEmergency(w);
    storm.cells = wetRoads(w).slice(0, 8);
  }
}
export function validDrainage(w: World) {
  const d = w.drainage;
  if (d === undefined) return true;
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  const ledger = w.finance?.totals;
  if (
    !d ||
    d.version !== 1 ||
    !ledger ||
    ![
      d.since,
      d.rain,
      d.naturally,
      d.removed,
      d.emergency,
      d.built,
      d.upgraded,
      d.repairs,
    ].every(nat) ||
    d.since > w.time ||
    d.rain > Math.floor(w.time / 10) * w.land.length * 6 ||
    d.upgraded > d.built ||
    d.built * 55 + d.upgraded * 75 > ledger.construction ||
    d.repairs * 24 > ledger.maintenance ||
    !d.depth ||
    !d.inlets ||
    typeof d.depth !== "object" ||
    typeof d.inlets !== "object" ||
    Array.isArray(d.depth) ||
    Array.isArray(d.inlets)
  )
    return false;
  const road = (k: string) =>
    nat(+k) && String(+k) === k && w.land[+k]?.type === "步道";
  let volume = 0,
    used = 0,
    pumps = 0;
  for (const [k, v] of Object.entries(d.depth)) {
    if (!road(k) || !nat(v) || !v || v > maxDepth) return false;
    volume += v;
  }
  for (const [k, g] of Object.entries(d.inlets)) {
    if (
      !road(k) ||
      !g ||
      !nat(g.used) ||
      g.used > jam ||
      typeof g.pump !== "boolean" ||
      typeof g.on !== "boolean" ||
      (g.on && !g.pump) ||
      (g.pump && !w.utilities)
    )
      return false;
    used += g.used;
    pumps += Number(g.pump);
  }
  const retired = d.built - Object.keys(d.inlets).length;
  return (
    retired >= 0 &&
    pumps <= d.upgraded &&
    d.upgraded <= pumps + retired &&
    used + d.repairs <= d.removed &&
    d.removed <= used + jam * (retired + d.repairs) &&
    volume + d.removed + d.naturally + d.emergency === d.rain
  );
}
