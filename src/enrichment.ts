import {nativeOak} from "./woodland.ts";
import {underBridge} from "./treetop.ts";
import { inUse as repairInUse } from "./personnel.ts";
import { skyAt } from "./climate.ts";
import { extreme, submerged } from "./hazards.ts";
import { crocodilian } from "./fauna.ts";
import { isTerrapin } from "./terrapins.ts";
import { near, route, type Tile, type World } from "./world.ts";
import { inUse } from "./flight.ts";
import { safetyLock } from "./safety.ts";
import { allocate } from "./finance.ts";
import { construction, logEvent } from "./journal.ts";

export const toys = {
  香草嗅聞盤: { cost: 75, terrain: "草地", action: "嗅聞探索", capacity: 12 },
  滾筒益智盒: { cost: 110, terrain: "草地", action: "撥動滾筒", capacity: 18 },
  曬背石灘: { cost: 95, terrain: "草地", action: "岸邊曬背", capacity: 16 },
  浮環: { cost: 90, terrain: "池塘", action: "探索浮環", capacity: 15 },
} as const;
export type Toy = keyof typeof toys;
export type PlaySite = { autoRepair?: true; kind: Toy; uses: number; serviced: number };
export type PlayMemory = { at: number; kind: Toy; repeats: number };
type Animal = World["animals"][number];
export type Work = Toy | "維護" | "拆卸";
export const playTime = 35;
export const remaining = (s: PlaySite) =>
  toys[s.kind].capacity - s.uses + s.serviced;
export const priceOf = (op: Work) =>
  op === "維護" ? 25 : op === "拆卸" ? 10 : toys[op].cost;
const basks = (a: Animal) => crocodilian(a.species) || isTerrapin(a.species);
function bankIssue(w: World, p: number) {
  if (w.land[p].bush) return "請先移除灌木";
  return near(p, w).some(q => w.land[q].type === "池塘" && w.land[q].h === w.land[p].h)
    ? "" : "需緊鄰同高池塘（上下左右）";
}
export function baskIssue(w: World, p: number) {
  const issue = bankIssue(w,p);
  if (issue) return issue;
  if (extreme(w) || submerged(w,p)) return "災害暫停";
  if ((w.rainUntil ?? 0) > w.time) return "雨中暫停";
  if (!w.climate) return "";
  const sky = skyAt(w.climate, w.time);
  if (sky.light !== "白晝" || sky.weather !== "晴朗") return "等待晴朗白晝";
  if (sky.temp < 12 || sky.temp > 32) return "等待 12–32°C";
  return "";
}
export function install(w: World, p: number, op: Work) {
  if (!Number.isInteger(p) || !w.land[p]) return "請選園內草地或池塘";
  if(w.treetop&&underBridge(w,p))return "請避開樹冠棧道";
  if(w.canopy?.sites[p])return "請先在建造拆卸攀爬架";
  const site = w.enrichment?.[p];
  if (op === "維護" || op === "拆卸") {
    if (!site) return "此處沒有富化設施";
    if (op === "維護" && site.uses === site.serviced) return "設施狀況良好";
  } else {
    if (!Object.hasOwn(toys, op)) return "無此設施";
    if (op === "曬背石灘" && bankIssue(w,p)) return bankIssue(w,p);
    if (site) return "請先拆卸原設施";
    if (w.land[p].type !== toys[op].terrain) return "請選" + toys[op].terrain;
  }
  if (
    w.animals.some((a) => inUse(a, p)) ||
    w.keeper?.p === p ||
    (w.personnel && repairInUse(w, p)) ||
    w.keeper?.path[0] === p ||
    w.vet?.staff.p === p ||
    w.vet?.staff.path.includes(p) ||
    (w.watch && safetyLock(w, p))
  )
    return "動物或員工使用中，請稍後操作";
  const cost = priceOf(op);
  if (w.cash < cost) return "資金不足";
  if (op === "拆卸") {
    delete w.enrichment![p];
    if (!Object.keys(w.enrichment!).length) delete w.enrichment;
  } else if (op === "維護") site!.serviced = site!.uses;
  else (w.enrichment ??= {})[p] = { kind: op, uses: 0, serviced: 0 };
  if(nativeOak(p)) w.land[p].clearedOak=true;
  construction(w, p);
  w.cash -= cost;
  w.spent += cost;
  allocate(w, op === "維護" ? "maintenance" : "construction", cost);
  return "";
}
export function playAction(s: PlaySite | undefined, a: Animal) {
  return !!s && a.timer > 0 && a.action === toys[s.kind].action;
}
// Preference and benefit are per animal. Rotating an object to a new cell
// does not restore novelty. Trying a different toy or resting 90 s does.
export function choosePlay(
  w: World,
  a: Animal,
  occupied: Map<number, number>,
  allowed: (type: Tile, p: number) => boolean,
  fish: boolean,
) {
  if (
    !w.enrichment ||
    a.contact ||
    a.hunger >= 40 ||
    a.thirst >= 34 ||
    a.energy < 26 ||
    a.health < 90 ||
    a.path.length ||
    a.passage ||
    a.timer
  )
    return false;
  const last = a.play;
  const interval = last ? w.time - last.at : Infinity;
  if (interval < 180) return false;
  const candidates = new Set<number>(),
    familiar = new Set<number>();
  for (const [key, s] of Object.entries(w.enrichment)) {
    const p = Number(key);
    if (
      !remaining(s) ||
      (s.kind === "曬背石灘" && (!basks(a) || baskIssue(w,p))) ||
      !allowed(w.land[p].type, p) ||
      (p !== a.p && occupied.has(p))
    )
      continue;
    if (last?.kind === s.kind && interval < 900) {
      if (last.repeats < 3) familiar.add(p);
    } else candidates.add(p);
  }
  const open = (t: Tile, d: number) =>
    allowed(t, d) && !occupied.has(d) && (!fish || t === "池塘");
  for (const options of [candidates, familiar]) {
    if (!options.size) continue;
    const path = route(w, a.p, true, (p) => options.has(p), open);
    if (!path) continue;
    if (path.length) {
      // Reconsider after each completed step so food, water and mates win.
      a.action = "前往探索";
      a.path = path.slice(0, 1);
    } else {
      a.action = toys[w.enrichment[a.p].kind].action;
      a.timer = playTime;
    }
    return true;
  }
  return false;
}
export function finishPlay(w: World, a: Animal) {
  const s = w.enrichment?.[a.p];
  if (!s || !playAction(s, a) || a.timer !== 1 || !remaining(s)) return;
  if (s.kind === "曬背石灘" && (!basks(a) || baskIssue(w,a.p))) return;
  const repeats =
    a.play?.kind === s.kind && w.time - a.play.at < 900
      ? Math.min(3, a.play.repeats + 1)
      : 1;
  a.play = { at: w.time, kind: s.kind, repeats };
  s.uses++;
  a.energy = Math.min(100, a.energy + 12 / repeats);
  logEvent(a, w.time, "探索富化", a.p);
}
export function validEnrichment(w: World) {
  const int = (n: number) => Number.isSafeInteger(n) && n >= 0;
  let value = 0;
  if (w.enrichment !== undefined) {
    if (
      !w.enrichment ||
      typeof w.enrichment !== "object" ||
      Array.isArray(w.enrichment)
    )
      return false;
    for (const [key, s] of Object.entries(w.enrichment)) {
      const p = Number(key);
      if (
        !int(p) ||
        String(p) !== key ||
        !s ||
        typeof s.kind !== "string" ||
        !Object.hasOwn(toys, s.kind) ||
        w.land[p]?.type !== toys[s.kind].terrain ||
        (s.autoRepair !== undefined && (s.autoRepair !== true || !w.personnel)) ||
        !int(s.uses) ||
        !int(s.serviced) ||
        s.serviced > s.uses ||
        remaining(s) < 0 ||
        s.uses > Math.floor(w.time / playTime)
      )
        return false;
      value += toys[s.kind].cost;
    }
  }
  if (value > w.spent) return false;
  const busy = new Set<number>();
  for (const a of w.animals) {
    const m = a.play;
    if (
      m !== undefined &&
      (!m ||
        (m.kind === "曬背石灘" && !basks(a)) ||
        !int(m.at) ||
        m.at < playTime ||
        m.at > w.time ||
        typeof m.kind !== "string" ||
        !Object.hasOwn(toys, m.kind) ||
        !int(m.repeats) ||
        m.repeats < 1 ||
        m.repeats > 3)
    )
      return false;
    if (a.timer && Object.values(toys).some((t) => t.action === a.action)) {
      const s = w.enrichment?.[a.p];
      if (
        !s ||
        !remaining(s) ||
        (s.kind === "曬背石灘" && !basks(a)) ||
        busy.has(a.p) ||
        !playAction(s, a) ||
        a.timer > playTime ||
        a.path.length ||
        a.t
      )
        return false;
      busy.add(a.p);
    }
  }
  return true;
}
