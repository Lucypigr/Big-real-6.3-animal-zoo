import { percidMap } from "./school.ts";
import { felids, isFelid } from "./felids.ts";
import { dromaeosaurs } from "./dromaeosaurs.ts";
import { isBeakedGrazer } from "./ceratopsians.ts";
import { isSauropod } from "./sauropods.ts";
import { isElephant } from "./elephants.ts";
import { isGrazer } from "./equids.ts";
import { active } from "./expedition.ts";
import {
  catalog,
  demo, edit, N, pondAccess,
  links,
  x,
  z,
  route,
  type World,
  type Species,
} from "./world.ts";
import { allocate } from "./finance.ts";
import { youth } from "./growth.ts";
type Animal = World["animals"][number];
type Pair = { hunter: number; target: number; since: number };
export type Mixing = {
  version: 1;
  mode: "雙鱸共棲" | "草食共棲" | "風險管理" | "分隔";
  alerts: Pair[];
  pauseOnAlert?: boolean;
  until: number;
  rescues: number;
  injuries: number;
  last?: Pair & { at: number };
};
const hunters = new Set<Species>(["棕熊", ...felids, ...dromaeosaurs, "異齒龍", "櫛椎龍", "楔齒龍", "切齒龍"]);
const prey = (s: Species) =>
  (isGrazer(s) && !isElephant(s) && !isSauropod(s)) || isBeakedGrazer(s) || s === "基龍" || s === "盧佩龍" || s === "赤狐" || s === "北極狐";
export const predatorPair=(hunter:Species,target:Species)=>hunters.has(hunter)&&prey(target);
const adultArea = percidMap(p=>p.space.area);
const isPerch = (s: Species) => s === "河鱸" || s === "黃鱸";
export function perchPond(juvenile = false) {
  const w = demo("河鱸", juvenile, true);
  const modeError = setMixing(w, "雙鱸共棲");
  if (modeError) throw Error(modeError);
  for (const p of [5 + 8*N, 7 + 9*N, 8 + 8*N]) {
    const error = edit(w,p,"黃鱸");
    if (error) throw Error(error);
  }
  return w;
}
function perchReport(w: World) {
  const seen = new Set<number>(), lines: string[] = [];
  for (const a of w.animals) {
    if (!isPerch(a.species) || seen.has(a.p)) continue;
    const { cells, stations } = pondAccess(w,a.p);
    for (const p of cells) seen.add(p);
    const group = w.animals.filter(b=>cells.has(b.p));
    const river = group.filter(b=>b.species==="河鱸").length;
    const yellow = group.filter(b=>b.species==="黃鱸").length;
    const need = river*adultArea.河鱸 + yellow*adultArea.黃鱸;
    const advice = cells.size < need ? "擴池 "+(need-cells.size)+" 格" :
      stations.size < 2 ? "請分岸設臺並補料" : "留意幼魚與食物競爭";
    lines.push("池內 #"+a.id+" · 河鱸 "+river+"／黃鱸 "+yellow+" · 成體水域 "+cells.size+"/"+need+" 格 · 有料食臺 "+stations.size+" · "+advice);
  }
  return lines.join("\n");
}
export function shares(w: World, a: Species, b: Species) {
  if (a === b) return true;
  const mode = w.mixing?.mode;
  if (!mode || mode === "分隔") return false;
  if (isPerch(a) && isPerch(b)) return mode === "雙鱸共棲" || mode === "風險管理";
  if (mode === "雙鱸共棲") return false;
  if ((isGrazer(a) || isBeakedGrazer(a)) && (isGrazer(b) || isBeakedGrazer(b))) return true;
  return (
    mode === "風險管理" &&
    (predatorPair(a,b) || predatorPair(b,a))
  );
}
export function setMixing(w: World, mode: Mixing["mode"]) {
  const state = w.mixing;
  w.mixing = {
    version: 1,
    mode,
    alerts: [],
    until: 0,
    rescues: 0,
    injuries: 0,
    ...state,
  };
  w.mixing.mode = mode;
  const used = new Map(w.animals.map((a) => [a.p, a.species]));
  if (
    w.animals.some((a) =>
      route(
        w,
        a.p,
        true,
        (p) => used.has(p) && !shares(w, a.species, used.get(p)!),
      ),
    )
  ) {
    if (state) w.mixing = state;
    else delete w.mixing;
    return "請先用圍欄完全隔開不相容的物種";
  }
  if (mode !== "風險管理") w.mixing.alerts = [];
  return "";
}
export function divert(w: World) {
  const m = w.mixing;
  if (!m?.alerts.length) return "目前沒有追逐預警";
  if (w.cash < 30) return "需 $30，也可暫停並築起圍欄";
  w.cash -= 30;
  w.spent += 30;
  allocate(w, "safety", 30);
  m.rescues++;
  m.until = w.time + 300;
  m.alerts = [];
  return "";
}
const land = (t: string) => t === "草地" || t === "食臺";
const gap = (a: number, b: number) =>
  Math.abs(x(a) - x(b)) + Math.abs(z(a) - z(b));
const code = (a: Animal) => a.species + " " + a.id;
// One short, terrain-aware search per hungry terrestrial hunter per second.
// Occupancy reservations and step interpolation remain owned by world.tick.
export function mixingTick(w: World) {
  const m = w.mixing!;
  if (m.mode !== "風險管理" || w.time % 10) return;
  if (w.watch?.incident || w.time < m.until) {
    m.alerts = [];
    return;
  }
  const targets = new Map(
    w.animals.filter((a) => !a.climb && prey(a.species)).map((a) => [a.p, a]),
  );
  const claims = new Set<number>(),
    next: Pair[] = [];
  for (const h of w.animals) {
    if (
      !hunters.has(h.species) ||
      h.hunger < 55 ||
      h.health < 50 ||
      youth(h, w.time) > 0
    )
      continue;
    const depth = new Map([[h.p, 0]]);
    let victim: Animal | undefined;
    for (const [p, d] of depth) {
      const v = targets.get(p);
      if (v && !claims.has(v.id)) {
        victim = v;
        break;
      }
      if (d >= 4) continue;
      for (const q of links(w, p))
        if (land(w.land[q].type) && !depth.has(q)) depth.set(q, d + 1);
    }
    if (!victim) continue;
    const t = victim;
    claims.add(t.id);
    const pair = m.alerts.find(
      (e) => e.hunter === h.id && e.target === t.id,
    ) ?? { hunter: h.id, target: t.id, since: w.time };
    if (
      w.time - pair.since >= 60 &&
      depth.get(t.p) === 1 &&
      h.t === 0 &&
      t.t === 0 &&
      !h.timer &&
      !t.timer &&
      !h.path.length &&
      !t.path.length &&
      h.action === "追逐" &&
      t.action === "警戒"
    ) {
      if (!active(w, "福利保護") && t.health > 20) {
        const damage = Math.round(
          6 +
            Math.min(
              10,
              (catalog[h.species].length / catalog[t.species].length) * 2,
            ) +
            youth(t, w.time) * 4,
        );
        t.health = Math.max(20, t.health - damage);
        m.last = { ...pair, at: w.time };
        m.injuries++;
      }
      m.until = w.time + 200;
      m.alerts = [];
      return;
    }
    next.push(pair);
  }
  m.alerts = next;
}
export function participants(w: World) {
  const pairs = w.mixing?.alerts;
  if (!pairs?.length || w.watch?.incident) return;
  const byAnimal = new Map<number, Pair>();
  for (const pair of pairs) {
    byAnimal.set(pair.hunter, pair);
    byAnimal.set(pair.target, pair);
  }
  return byAnimal;
}
export function react(
  w: World,
  a: Animal,
  index: Map<number, Animal>,
  occupied: Map<number, number>,
  e: Pair | undefined,
) {
  if (
    !e ||
    a.t ||
    a.timer ||
    a.energy < 18 ||
    a.hunger >= 85 ||
    a.thirst >= 85 ||
    a.brood
  )
    return;
  const h = index.get(e.hunter)!,
    t = index.get(e.target)!;
  if (h.hunger < 55 || h.health < 50) return;
  const path = route(w, h.p, true, (p) => p === t.p, land);
  if (!path || path.length > 4) return;
  if (a === t) {
    const exits = links(w, a.p).filter(
      (p) =>
        land(w.land[p].type) && !occupied.has(p) && gap(p, h.p) > gap(a.p, h.p),
    );
    exits.sort((p, q) => gap(q, h.p) - gap(p, h.p));
    a.path = exits.slice(0, 1);
    a.action = exits.length ? "逃避" : "警戒";
  } else {
    if (w.time - e.since < 20) {
      // A stalking cat holds the launch position after finishing its step.
      // A short warning never cancels a meal already in progress.
      if (!isFelid(h.species)) return;
      a.action = "伏低觀察";
      a.path = [];
      return true;
    }
    a.path = path.length > 1 && !occupied.has(path[0]) ? [path[0]] : [];
    a.action = "追逐";
  }
  return !a.path.length;
}
export function firstThreat(w:World){
 const e=w.mixing?.alerts[0];
 if(e)return e;
 if(w.mixing?.mode!=="風險管理")return;
 for(const h of w.animals){
 if(!hunters.has(h.species))continue;
 for(const t of w.animals)if(prey(t.species)&&route(w,h.p,true,p=>p===t.p,land))return {hunter:h.id,target:t.id};
 }
}
export function newThreat(w: World) {
  return w.mixing?.alerts.some(e=>e.since===w.time) ?? false;
}
export function mixingText(w: World, brief=false) {
  const m = w.mixing;
  const lookup = (id: number) => {
    const a=w.animals.find(a=>a.id===id);
    const past=w.life?.records.find(r=>r.animal.id===id);
    return a?code(a):past?code(past.animal)+"（紀念）":w.district?.departures?.find(r=>r.id===id)?.species+" "+id+"（已遷園）";
  };
  const list =
    m?.alerts.map(
      (e) =>
        lookup(e.hunter) +
        " → " +
        lookup(e.target) +
        " · " +
        Math.max(0, Math.ceil((e.since + 60 - w.time) / 10)) +
        " 秒後有受傷風險",
    ) ?? [];
  if(brief && list.length) return list[0]+(list.length>1?"，另有 "+(list.length-1)+" 組":"")+
    "\n分流可暫停全園追逐 30 秒。餘 $"+w.cash;
  return (
    (m?.mode ?? "分隔") +
    " · 分流 " +
    (m?.rescues ?? 0) +
    " 次，受傷 " +
    (m?.injuries ?? 0) +
    " 次\n" +
    (m && m.until > w.time
      ? "冷靜期剩 " + Math.ceil((m.until - w.time) / 10) + " 秒\n"
      : "") +
    (list.length ? list.join("\n") + "\n" : "") +
    (m?.last
      ? "最近受傷 · " +
        lookup(m.last.target) +
        ((w.animals.find((a) => a.id === m.last!.target)?.health??100) < 100
          ? "，請安排巡診"
          : "，已恢復") +
        "\n"
      : "") +
    (m?.mode==="雙鱸共棲" || m?.mode==="風險管理" ? perchReport(w)+"\n" : "") +
    "雙鱸共棲允許河鱸與黃鱸同池，每尾預留 3 格，分岸供食。風險管理也允許雙鱸。\n" +
    "草食共棲允許鹿、馬科與小型角龍類。風險管理另允許大型貓科、棕熊、馳龍類、異齒龍、楔齒龍、櫛椎龍或切齒龍與鹿、馬、小型角龍、狐、盧佩龍或基龍同區。飢餓達 55 可能追逐。大型貓科先觀察，預警兩秒後可加速接近。先分區並保持供食，緊急分流暫停追逐 30 秒。"
  );
}
export function validMixing(w: World) {
  const m = w.mixing;
  if (m === undefined) return true;
  const n = (v: number) => Number.isSafeInteger(v) && v >= 0;
  if (
    !m ||
    m.version !== 1 ||
    !["雙鱸共棲", "草食共棲", "風險管理", "分隔"].includes(m.mode) ||
    !n(m.injuries) ||
    !n(m.rescues) ||
    !n(m.until) ||
    m.until > w.time + 300 ||
    (m.pauseOnAlert!==undefined && typeof m.pauseOnAlert!=="boolean") ||
    !Array.isArray(m.alerts) ||
    m.alerts.length > w.animals.length ||
    ((m.mode !== "風險管理" || m.until > w.time) && m.alerts.length)
  )
    return false;
  const index = new Map(w.animals.map((a) => [a.id, a]));
  function ok(e: Pair) {
    const past=(id:number)=>e===m?.last?w.life?.records.find(r=>r.animal.id===id)?.animal??w.district?.departures?.find(r=>r.id===id):undefined;
    const h = index.get(e?.hunter)??past(e?.hunter),
      t = index.get(e?.target)??past(e?.target);
    return (
      !!h &&
      !!t &&
      hunters.has(h.species) &&
      prey(t.species) &&
      n(e.since) &&
      e.since <= w.time
    );
  }
  return (
    m.alerts.every(ok) &&
    new Set(m.alerts.map((a) => a.hunter)).size === m.alerts.length &&
    new Set(m.alerts.map((a) => a.target)).size === m.alerts.length &&
    (m.last === undefined
      ? m.injuries === 0
      : m.injuries > 0 &&
        ok(m.last) &&
        n(m.last.at) &&
        m.last.at >= m.last.since + 60 &&
        m.last.at <= w.time)
  );
}
