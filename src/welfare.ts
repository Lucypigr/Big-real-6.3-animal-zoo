import { shiftTile as moveBy } from "./board.ts";
import {canClimb} from "./climbingFrame.ts";
import {isPrimate} from "./primates.ts";
import {companions} from "./bonds.ts";
import { talonMap } from "./dromaeosaurs.ts";
import { scrubMap } from "./ceratopsians.ts";
import { predatorPair } from "./mixing.ts";
import { shoalsMap } from "./terrapins.ts";
import { cliffMap } from "./pterosaurs.ts";
import { pelagicMap } from "./ichthyosaurs.ts";
import { reefMap } from "./catsharks.ts";
import { den, burrows } from "./foxes.ts";
import { fossils, fern } from "./permian.ts";
import { percidMap } from "./school.ts";
import { grazers, pasture } from "./equids.ts";
import { healthText } from "./journal.ts";
import { stock } from "./school.ts";
import { feedingArea } from "./nurserySite.ts";
import { care } from "./care.ts";
import {
  atEdge,
  toolCost,
  deliveryPath,
  gate,
  catalog,
  edit,
  near,
  N,
  x,
  z,
  type World,
  type Species,
} from "./world.ts";
import { growth, nursery } from "./growth.ts";
import { maxRun, inUse } from "./flight.ts";

type Animal = World["animals"][number];
// Design targets in playable tiles, not real-world husbandry requirements.
// "line" counts cells including takeoff. The flight controller counts steps.
type Plan = { area: number; line: number; pool: number; social: boolean };
export const targets: Record<Species, Plan> = {
  歐鯽: {area:2,line:3,pool:0,social:true},
  草魚: {area:5,line:5,pool:0,social:true},
  錦鯉: { area: 2, line: 2, pool: 0, social: true },
  ...fossils((n) => ({ area: fern[n].area, line: 0, pool: 0, social: false })),
  ...stock("space"),
  ...percidMap((p) => p.space),
  ...reefMap((p) => p.space),
  ...cliffMap((p) => p.space),
  ...shoalsMap((p) => p.space),
  ...scrubMap((p) => p.space),
  ...talonMap((p) => p.space),
  ...pelagicMap((p) => p.space),
  密西西比短吻鱷: { area: 8, line: 0, pool: 2, social: false },
  古巴鱷: { area: 9, line: 0, pool: 2, social: false },
  馬來長吻鱷: { area: 10, line: 0, pool: 3, social: false },
  澳洲淡水鱷: { area: 7, line: 0, pool: 2, social: false },
  灣鱷: { area: 8, line: 0, pool: 2, social: false },
  ...den((n) => ({ area: burrows[n].area, line: 0, pool: 0, social: false })),
  ...grazers((n) => ({
    area: pasture[n].area,
    line: 0,
    pool: 0,
    social: true,
  })),
  異齒龍: { area: 6, line: 0, pool: 0, social: false },
  黑鳶: { area: 4, line: 3, pool: 0, social: false },
  白腹海鵰: { area: 5, line: 4, pool: 0, social: false },
  哈斯特鷹: { area: 6, line: 4, pool: 0, social: false },
};

function longest(w: World, cells: Set<number>, water: boolean) {
  let best = 0;
  for (const p of cells) {
    const matches = (q: number) =>
      cells.has(q) &&
      w.land[q].h === w.land[p].h &&
      w.land[q].type === (water ? "池塘" : "草地");
    if (!matches(p)) continue;
    for (const step of [1, N]) {
      if ((step === N || x(p) > 0) && matches(moveBy(p,step===1?-1:0,step===N?-1:0))) continue;
      let n = 1;
      while ((step === N || x(p) + n < 45) && matches(moveBy(p,step===1?n:0,step===N?n:0))) n++;
      best = Math.max(best, n);
    }
  }
  return water ? best : Math.min(maxRun + 1, best);
}
export function assess(w: World, a: Animal) {
  const info = care(w, a),
    { cells } = info,
    profile = targets[a.species],
    shape = growth(a, w.time);
  const model = catalog[a.species],
    fish = model.domain === "水生",
    bird = model.domain === "飛行";
  const residents = w.animals.filter((b) => cells.has(b.p));
  const population = residents.length + residents.filter((b) => b.brood).length;
  const coverage = feedingArea(w, cells, fish);
  const distribute =
    population >= 3 &&
    coverage.trays.size === 1 &&
    (coverage.longest > 3 || (!!info.reach && coverage.lanes.size === 1)) &&
    info.stock > 0;
  const required = residents.reduce(
    (sum, b) =>
      sum + Math.ceil(targets[b.species].area * growth(b, w.time).scale),
    0,
  );
  const adult = residents.reduce((sum, b) => sum + targets[b.species].area, 0);
  const reserved = residents.reduce(
    (sum, b) => sum + (b.brood ? targets[b.species].area : 0),
    adult,
  );
  const wet = [...cells].filter((p) => w.land[p].type === "池塘").length;
  // Bays separated by a dry strip cannot serve as one swimming lane.
  const connectedWater = profile.pool ? longest(w, cells, true) : 0;
  const dry = [...cells].filter((p) => w.land[p].type === "草地").length;
  const space = fish ? wet : profile.pool ? dry + wet : dry;
  const line = profile.line ? longest(w, cells, fish) : 0;
  const issues: string[] = [];
  const rows = [
    ["活動空間", space + " / " + required + " 格", space >= required],
  ] as [string, string, boolean][];
  if (w.quiet) {
    const pressure = a.tension ?? 0;
    rows.push(["人聲壓力", pressure + " / 100", pressure < 25]);
    if (pressure >= 25) issues.push("查看園區熱圖的噪音層，在聲源設安靜區");
  }
  if (w.mixing) {
    const mixed = residents.filter((b) => b.species !== a.species);
    if (mixed.length) {
      const risk = mixed.some(
        (b) => predatorPair(a.species,b.species) || predatorPair(b.species,a.species),
      );
      rows.push([
        "混養",
        mixed.length + " 隻異種 · " + (risk ? "有追逐風險" : "共用草場"),
        !risk,
      ]);
      if (risk) issues.push("分隔獵食者並補足食臺");
    }
  }
  const boundary = [...cells].filter(p=>atEdge(p,w));
  rows.push([
    "園界通達",
    boundary.length ? boundary.length + " 格臨界" : "未通園界",
    !boundary.length,
  ]);
  if (space < required)
    issues.push(
      "擴充" +
        (fish ? "同高水域" : "活動區") +
        " " +
        (required - space) +
        " 格",
    );
  else if (space < adult)
    issues.push("全部成年前再留 " + (adult - space) + " 格");
  if (profile.line) {
    rows.push([
      bird ? "同高直線草地" : "直線水道",
      line + " / " + profile.line + " 格",
      line >= profile.line,
    ]);
    if (line < profile.line)
      issues.push(
        "留出 " +
          profile.line +
          " 格" +
          (fish ? "直線水道" : "同高連續草地供起降"),
      );
  }
  if (fish) {
    if (info.reach)
      rows.push([
        info.fork ? "岔池可停靠區" : "單列可停靠區",
        info.reach.length + " 格",
        !info.cutOff,
      ]);
    const spare = wet - residents.length;
    rows.push(["讓行水道", spare + " 格空位", spare >= 1]);
    if (spare < 1) issues.push("擴池留一格空水道");
  }
  if (profile.pool) {
    rows.push([
      "水陸配置",
      connectedWater + " 水 · " + dry + " 草",
      connectedWater >= profile.pool && dry > 0,
    ]);
    if (connectedWater < profile.pool)
      issues.push("連通至少 " + profile.pool + " 格同高池塘");
    if (!dry) issues.push("保留乾燥草地供上岸");
  }
  if (!fish) rows.push(["飲水", info.water ? "可抵達" : "缺水", info.water]);
  rows.push([
    "食臺",
    info.tray === undefined ? "未接通" : info.stock + " 份",
    info.stock > 0,
  ]);
  rows.push([
    "同種同伴",
    info.peers + " 隻",
    !profile.social || info.peers > 0,
  ]);
  if (population >= 3 && info.stock) {
    rows.push([
      "最遠取食",
      coverage.longest + " 步 · " + coverage.trays.size + " 臺",
      !distribute,
    ]);
    if (distribute)
      issues.push("同區含繁育計畫共 " + population + " 隻，建議增設食臺分流");
  }
  if(w.society?.active){
    const known=companions(w,a.id).filter(r=>r.score>=20);
    const together=known.filter(r=>residents.some(b=>b.id===r.peer));
    const separated=!!known.length&&!together.length&&profile.social;
    rows.push(["熟伴同區",together.length+" / "+known.length+" 隻",!separated]);
    if(separated)issues.push("熟伴不在同區，檢查棲地分隔與通行路線");
  }
  if (profile.social && !info.peers) issues.push("空間充足後可引進同種同伴");
  rows.push([
    fish ? "飢餓" : "飢餓與口渴",
    Math.round(a.hunger) + (fish ? "" : " · " + Math.round(a.thirst)),
    a.hunger <= 90 && a.thirst <= 90,
  ]);
  rows.push([
    "健康與體力",
    healthText(a.health) + " · " + Math.round(a.energy),
    a.health >= 100 && a.energy >= 20,
  ]);
  if (isPrimate(a.species)) {
    const towers=[...cells].filter(p=>canClimb(w,p));
    const free=towers.filter(p=>!w.animals.some(b=>b.climb?.site===p||b.climb?.cross?.to===p)).length;
    rows.push(["攀爬空間",towers.length+" 座可達 · "+free+" 座空閒",!!towers.length]);
    if (!towers.length) issues.push("在相連草地搭建、維護或開啟攀爬架");
  }
  if (a.play) {
    const recent = w.time - a.play.at < 900;
    const bored = recent && a.play.repeats === 3;
    const status = bored
      ? "已習慣"
      : recent
        ? "最近回復上限 " + 12 / a.play.repeats
        : "已恢復新鮮感";
    rows.push(["探索富化", a.play.kind + " · " + status, !bored]);
    if (bored) issues.push("輪替富化種類，或等待恢復新鮮感");
  }
  const urgent =
    !info.stock ||
    !info.water ||
    a.hunger > 90 ||
    a.thirst > 90 ||
    a.health < 100;
  const priority = urgent ? 2 : issues.length || info.issues.length ? 1 : 0;
  const stage = shape.stage;
  const age = shape.remaining
    ? "距成年 " + Math.ceil(shape.seconds / 60) + " 分（1×）"
    : "幼體至成年 " + nursery[a.species].minutes + " 分（1×）";
  const origin =
    ("extinct" in model && model.extinct) || a.species === "異齒龍"
      ? "史前推定"
      : "現代";
  return {
    info,
    boundary,
    coverage,
    distribute,
    population,
    stage,
    age,
    origin,
    rows,
    priority,
    required,
    adult,
    reserved,
    space,
    wet,
    connectedWater,
    missing: !info.water
      ? ("池塘" as const)
      : info.tray === undefined
        ? ("食臺" as const)
        : connectedWater < profile.pool
          ? ("池塘" as const)
          : distribute
            ? ("食臺" as const)
            : undefined,
    dry,
    line,
    issues: [...info.issues, ...issues],
    id: a.id,
    species: a.species,
  };
}

export function patrol(w: World) {
  return w.animals
    .map((a) => assess(w, a))
    .sort((a, b) => b.priority - a.priority || a.id - b.id);
}

export type Proposal = { id: number; tile: number; kind: "池塘" | "食臺" };
export function address(p: number) {
  return "(" + (x(p) + 1) + ", " + (z(p) + 1) + ")";
}

// Preview through the normal transaction, including reservations, separation,
// staff access, stock and debit. Never spend money during a recommendation.
function safe(w: World, plan: Proposal) {
  const { tile, kind, id } = plan;
  const a = w.animals.find((b) => b.id === id);
  if (!a || w.land[tile]?.type !== "草地") return false;
  const before = assess(w, a);
  if (before.missing !== kind) return false;
  const copy = structuredClone(w);
  if (edit(copy, tile, kind)) return false;
  if (kind === "食臺" && !deliveryPath(copy, gate, tile)) return false;
  for (const [i, t] of w.land.entries()) {
    if (
      (t.type === "食臺" || t.type === "茶屋" || t.type === "禮品店") &&
      deliveryPath(w, gate, i) &&
      !deliveryPath(copy, gate, i)
    )
      return false;
  }
  const after = assess(copy, copy.animals[w.animals.indexOf(a)]);
  if (
    kind === "食臺"
      ? !after.coverage.trays.has(tile) ||
        !after.info.stock ||
        (before.info.stock > 0 &&
          after.coverage.longest >= before.coverage.longest &&
          !(
            before.info.reach &&
            after.coverage.longest === before.coverage.longest &&
            after.coverage.lanes.size > before.coverage.lanes.size
          ))
      : !after.info.water ||
        (before.info.water && before.connectedWater >= after.connectedWater)
  )
    return false;
  // Avoid removing other animals' access by flooding a narrow passage.
  for (const [i, b] of w.animals.entries()) {
    if (kind === "食臺" && catalog[b.species].domain === "水生") continue;
    const old = assess(w, b),
      next = assess(copy, copy.animals[i]);
    if (
      (old.info.stock && !next.info.stock) ||
      (old.info.water && !next.info.water) ||
      next.info.peers < old.info.peers ||
      next.space < Math.min(old.reserved, old.space) ||
      next.line < Math.min(targets[b.species].line, old.line)
    )
      return false;
  }
  return true;
}
export function suggest(w: World, a: Animal) {
  const { info, coverage, missing: kind } = assess(w, a);
  if (!kind) return;
  if (w.cash < toolCost(kind)) return;
  const candidates = new Set<number>();
  for (const p of info.cells)
    for (const q of near(p, w))
      if (w.land[q].type === "草地" && Math.abs(w.land[p].h - w.land[q].h) <= 1)
        candidates.add(q);
  const fish = catalog[a.species].domain === "水生";
  const ranked = [];
  for (const tile of candidates) {
    if (w.animals.some((b) => inUse(b, tile))) continue;
    if (
      info.reach &&
      !info.reach.some(
        (p) => near(p, w).includes(tile) && w.land[p].h === w.land[tile].h,
      )
    )
      continue;
    if (kind === "食臺" && info.stock) {
      const test = feedingArea(w, info.cells, fish, tile);
      if (
        test.longest > coverage.longest ||
        (!info.reach && test.longest === coverage.longest) ||
        test.lanes.size <= coverage.lanes.size
      )
        continue;
      ranked.push({ tile, longest: test.longest, total: test.total });
    } else ranked.push({ tile, longest: 0, total: 0 });
  }
  ranked.sort((a, b) => a.longest - b.longest || a.total - b.total);
  for (const { tile } of ranked) {
    const proposal: Proposal = { tile, kind, id: a.id };
    if (safe(w, proposal)) return proposal;
  }
}
export function improve(w: World, plan: Proposal) {
  if (!safe(w, plan)) return "條件已變動，請重新選址";
  return edit(w, plan.tile, plan.kind);
}
