import { claimed, fencePressure, sealFence, limit } from "./personnel.ts";
import {validSluice, type Sluice} from "./sluice.ts";
import {isAirBreather,pelagic,surfaceTicks} from "./ichthyosaurs.ts";
import {logEvent} from "./journal.ts";
import {underBridge} from "./treetop.ts";
import { installed, logCase } from "./incidents.ts";
import { cancelRoom } from "./inn.ts";
import {beginEvacuation,checkRoutes,releaseShelters,sheltered} from "./shelter.ts";
import {recallBoat} from "./boat.ts";
import {land as landBalloon} from "./balloon.ts";
import { closing, creditFieldTask, onShift } from "./shifts.ts";
import { crewRoute,crewWay } from "./staffRoad.ts";
import { practice, studying, rescueTicks } from "./staffSkill.ts";
import { reconcile } from "./course.ts";
import { suspendCable } from "./cable.ts";
import { active } from "./expedition.ts";
import { applied } from "./research.ts";
import { growth } from "./growth.ts";
import { allocate } from "./finance.ts";
import { evacuateRide } from "./transport.ts";
import {
  gate,
  links,
  route,
  catalog,
  keeperSpeed,
  accessRules,
  type World,
} from "./world.ts";

type Animal = World["animals"][number];
type Station = { door: number; inside: number; outside: number; post: number };
type Stage = "清場" | "越界" | "隔離" | "引導" | "檢修" | "返回";
type Incident = Station & {
  id: number;
  stage: Stage;
  since: number;
  visitors: number;
  drill: boolean;
  responding: boolean;
  work: number;
  cost: number;
};
export type Watch = {
  version: 1;
  sluice?: Sluice;
  risk: number;
  auto: boolean;
  patrol: boolean;
  monitor: boolean;
  rounds: number;
  drills: number;
  accidents: number;
  evacuated: number;
  officer: {
    id: -2;
    p: number;
    t: number;
    path: number[];
    job: number | null;
    work: number;
  };
  destination?: number;
  incident?: Incident;
  report?: {
    responder?: "正班" | "替班";
    at: number;
    cause: string;
    id: number;
    count: number;
    elapsed: number;
    cost: number;
  };
};
export function evacuating(w: World) {
  return !!w.watch?.incident;
}
const charge = (w: World, n: number) => {
  w.cash -= n;
  w.spent += n;
  allocate(w, "safety", n);
};
export function startWatch(w: World) {
  if (w.watch) return "保全已到職";
  if (w.cash < 90) return "保全到職需要 $90";
  charge(w, 90);
  w.watch = {
    version: 1,
    risk: 0,
    auto: true,
    patrol: true,
    monitor: false,
    rounds: 0,
    drills: 0,
    accidents: 0,
    evacuated: 0,
    officer: { id: -2, p: gate, t: 0, path: [], job: null, work: 0 },
  };
  return "";
}
export function sensors(w: World) {
  const s = w.watch;
  if (!s || s.monitor || s.incident) return "請先結案或檢查監測器";
  if (w.cash < 150) return "監測器需要 $150";
  charge(w, 150);
  s.monitor = true;
  s.risk = Math.max(0, s.risk - 25);
  return "";
}
function stations(w: World, fences = false) {
  const result: Station[] = !fences && w.watch?.sluice ? [w.watch.sluice] : [];
  for (const [door, t] of w.land.entries()) {
    if (fences ? t.type !== "圍欄" || door === w.watch?.sluice?.door ||
      w.personnel?.fences?.[door] === undefined : t.type !== "工作門") continue;
    for (const outside of links(w, door)) {
      if (w.land[outside].type !== "步道") continue;
      const inside = 2 * door - outside;
      if (
        !links(w, door).includes(inside) ||
        !["草地", "食臺"].includes(w.land[inside].type)
      )
        continue;
      if (fences && (!clearAir(w, {door, inside, outside}) ||
          !route(w, outside, false, p => p === gate))) continue;
      const path = crewRoute(w, gate, (p) => p === outside);
      if (!path?.length) continue;
      const post = path.at(-2) ?? gate;
      result.push({ door, inside, outside, post });
    }
  }
  return result;
}
// An emergency flight goes from level grass to a cleared path, over
// the crossbar. Only the incident owns this exceptional two-cell transit.
function clearAir(w:World,site:Omit<Station,"post">) {
 const {inside,door,outside}=site;
 return w.land[inside].type==="草地" && w.land[inside].h===w.land[door].h &&
   w.land[door].h===w.land[outside].h && !w.canopy?.sites[inside] &&
   !w.enrichment?.[inside] && !underBridge(w,inside);
}
export function openBreach(w: World) {
  const e = w.watch?.incident;
  return e && e.stage !== "返回" && w.land[e.door].type === "圍欄" &&
    e.door !== w.watch?.sluice?.door ? e.door : undefined;
}
export function rescueFlight(w:World,a:Animal){
 const e=w.watch?.incident;
 return e?.id===a.id && (e.stage==="越界"||e.stage==="引導") && a.path.length>0 &&
   catalog[a.species].domain==="飛行" ? 2-a.path.length : undefined;
}
function shore(w:World,site:Station) {
 return site.door===w.watch?.sluice?.door ? site.post : site.outside;
}
function candidate(w: World, fences: boolean) {
  const sites = stations(w, fences).filter(({door}) => !fences ||
    (w.personnel?.wear[door] === limit && !claimed(w.personnel,door)));
  if (!sites.length) return;
  const k = w.keeper;
  for (const a of w.animals) {
    const domain = catalog[a.species].domain;
    if (
      (domain === "水生" && (!w.watch?.sluice || a.action==="浮升換氣")) ||
      a.climb ||
      a.brood ||
      w.vet?.target === a.id ||
      a.contact ||
      a.passage ||
      growth(a, w.time).remaining ||
      w.animals.some((b) => b.brood?.sire === a.id)
    )
      continue;
    const blocked = new Set<number>();
    if (w.vet) {
      blocked.add(w.vet.staff.p);
      if (w.vet.staff.t) blocked.add(w.vet.staff.path[0]);
    }
    if (k) {
      blocked.add(k.p);
      if (k.t) blocked.add(k.path[0]);
    }
    for (const b of w.animals)
      if (b !== a) {
        blocked.add(b.p);
        if (b.climb?.cross) blocked.add(b.climb.cross.to);
        if (b.t) blocked.add(b.path[0]);
        if (b.passage) for (const n of b.path) blocked.add(n);
      }
    const start = a.t ? a.path[0] : a.p;
    if (blocked.has(start)) continue;
    const { allowed } = accessRules(w, a);
    for (const site of sites) {
      if((domain==="水生")!==(site.door===w.watch?.sluice?.door))continue;
      if(domain==="飛行"&&!clearAir(w,site))continue;
      if ([site.inside, site.outside, site.door].some((n) => blocked.has(n)))
        continue;
      const path = route(
        w,
        start,
        true,
        (p) => p === site.inside,
        (t, p) => allowed(t, p) && !blocked.has(p),
      );
      if (path) return { a, site, path: a.t ? [start, ...path] : path };
    }
  }
}
// Read-only eligibility for the handover drill. Keep the real safety exclusions.
export function drillReady(w:World){
 return !!w.watch&&!w.watch.incident&&!!candidate(w,false);
}
function clearVisitors(w: World) {
  w.open = false;
  evacuateRide(w);
  suspendCable(w);
  recallBoat(w);
  landBalloon(w);
  for (const c of w.land) {
    c.queue = [];
    c.service = 0;
  }
  for (const g of w.guests) {
    const start = g.t ? g.path[0] : g.p;
    const way = route(w, start, false, (d) => d === gate)!;
    g.path = g.t ? [start, ...way] : way;
    if (g.outing?.room) cancelRoom(w,g);
    g.phase = 2;
    g.goal = gate;
    g.wait = 0;
    delete g.glimpse;
    delete g.redirected;
    if (g.outing) {
      delete g.outing.regroup;
      delete g.outing.rest;
      delete g.outing.detour;
    }
    if (g.visit) g.visit.evacuated = true;
  }
  beginEvacuation(w);
  reconcile(w);
}
export function alarm(w: World, drill = true) {
  return trigger(w, drill, false);
}
function trigger(w: World, drill: boolean, fences: boolean) {
  const s = w.watch;
  if (!s || s.incident) return "請先聘任保全或完成現場處置";
  if (!drill && active(w, "安全門閂")) return "沙盒已啟用安全門閂";
  const chosen = candidate(w, fences);
  if (!chosen)
    return "找不到可通行的成體。水生動物需接通水閘，飛行動物需等高草地與步道。請等動物或員工讓路。";
  const { a, site, path } = chosen;
  if (fences) {
    const crew = w.personnel!;
    crew.queue = crew.queue.filter(p => p !== site.door);
  }
  const g = s.officer;
  delete s.destination;
  g.path = g.t ? [g.path[0]] : [];
  g.work = 0;
  g.job = null;
  s.incident = {
    ...site,
    id: a.id,
    stage: "清場",
    since: w.time,
    visitors: w.guests.length,
    drill,
    responding: s.auto,
    work: 0,
    cost: 0,
  };
  if(w.mixing)w.mixing.alerts=[];
  a.path = path;
  a.action = fences ? "接近圍欄破口" : catalog[a.species].domain==="水生"?"游向故障水閘":"接近故障門";
  a.timer = 0;
  delete a.restEnergy;
  delete a.mealPortion;
  delete a.mealSource;
  clearVisitors(w);
  return "";
}
export function dispatch(w: World) {
  const e = w.watch?.incident;
  if (!e || e.responding) return "現場已派員或無警報";
  e.responding = true;
  return "";
}
export function safetyLock(w: World, p: number) {
  const s = w.watch;
  if (!s) return false;
  if (s.incident) return true;
  return s.officer.job === p || s.officer.p === p || s.officer.path.includes(p);
}
export function riskRate(w: World) {
  const tired = w.animals.some(
    (a) => a.health < 90 || Math.max(a.hunger, a.thirst) > 80,
  );
  const exposed = w.rainUntil !== undefined;
  return Math.max(0,
    (w.animals.length ? 2 : 0) +
    (tired ? 3 : 0) +
    (exposed ? 4 : 0) + fencePressure(w) +
    (w.guests.length > 15 ? 1 : 0) - Number(applied(w,"安全")) - Number(installed(w,"門閂"))
  );
}
function move(a: { path: number[]; p: number; t: number }, speed: number) {
  if (!a.path.length) return;
  a.t += speed;
  if (a.t >= 1) {
    a.p = a.path.shift()!;
    a.t = 0;
  }
}
function patrol(w: World, s: Watch) {
  const g = s.officer;
  if (g.path.length) {
    move(g, keeperSpeed);
    return;
  }
  if (s.destination !== undefined) {
    const goal = s.destination;
    if (g.p === goal && w.land[goal].type === "步道") {
      if (++g.work < 10) return;
      s.rounds++;
      creditFieldTask(w, "保全");
      practice(w, "保全");
      s.risk = Math.max(0, s.risk - 16);
    }
    g.job = null;
    g.work = 0;
    delete s.destination;
  }
  if (g.p !== gate) {
    g.path = crewRoute(w, g.p, (p) => p === gate)!;
    return;
  }
  if (!s.patrol || closing(w, "保全") || w.time % 200 !== 0) return;
  const sites = stations(w);
  if (!sites.length) return;
  const site = sites[s.rounds % sites.length];
  s.destination = shore(w,site);
  g.path = crewRoute(w, g.p, (p) => p === shore(w,site))!;
  g.job = site.door;
}
export function watchTick(w: World, beforeWork?: (w:World)=>void) {
  const s = w.watch;
  if (!s) return;
  if (w.time % 100 === 0) {
    if (!w.shifts?.保全) charge(w, 8);
    if (!s.incident) {
      const rate = active(w, "安全門閂") ? 0 : riskRate(w);
      s.risk = Math.min(100, s.risk + (s.monitor ? Math.ceil(rate / 2) : rate));
    }
  }
  if (!s.incident && w.time % 10 === 0 && w.personnel?.fences &&
      Object.keys(w.personnel.fences).some(k => w.personnel!.wear[+k] === limit))
    trigger(w, false, true);
  if (!s.incident && s.risk === 100 && w.time % 10 === 0) alarm(w, false);
  beforeWork?.(w);
  const e = s.incident;
  if (!e) {
    if (onShift(w,"保全") && !studying(w, "保全")) patrol(w, s);
    return;
  }
  w.open = false;
  const g = s.officer;
  if(w.shelters)checkRoutes(w);
  if (!e.responding && w.time - e.since >= 300) e.responding = true;
  if (!g.path.length) {
    const destination =
      e.stage === "返回"
        ? gate
        : e.stage === "檢修"
          ? shore(w,e)
          : e.responding
            ? e.post
            : gate;
    if (g.p !== destination)
      g.path = crewRoute(w, g.p, (p) => p === destination)!;
  }
  move(g, keeperSpeed);
  if (e.stage === "返回" && !w.guests.length && g.p === gate && !g.path.length) {
    if (e.drill) s.drills++;
    else s.accidents++;
    practice(w, "保全");
    creditFieldTask(w, "保全");
    s.evacuated += e.visitors;
    const relief = w.shifts?.保全?.reserve;
    s.report = {
      ...(relief ? { responder: relief.active ? "替班" : "正班" } : {}),
      at: w.time,
      id: e.id,
      count: e.visitors,
      cause: w.land[e.door].type === "圍欄" && e.door !== s.sluice?.door ? "圍欄破裂" : e.drill ? "模擬門閂鬆脫" : "門閂損耗達上限",
      cost: e.cost,
      elapsed: w.time - e.since,
    };
    logCase(w,"gate");
    if (s.report.cause !== "圍欄破裂") s.risk = 0;
    delete s.incident;
    g.job = null;
    g.work = 0;
  }
}
export function reserveRescue(w: World, occupied: Map<number, number>) {
  const e = w.watch?.incident;
  if (!e || e.stage === "返回") return;
  const a = w.animals.find((a) => a.id === e.id)!;
  for (const p of [e.door, e.inside, e.outside, ...a.path]) occupied.set(p, -2);
}
export function rescueTick(w: World, a: Animal) {
  const s = w.watch,
    e = s?.incident;
  if (!s || !e || a.id !== e.id || e.stage === "返回") return false;
  const g = s.officer;
  const bird=catalog[a.species].domain==="飛行";
  const fish=catalog[a.species].domain==="水生";
  if(fish && !a.path.length && isAirBreather(a.species)){
    if(a.timer>0 && a.action==="浮升換氣"){
      if(--a.timer===0)a.action=e.stage==="隔離"?"緩衝池待援":"水閘待命";
      return true;
    }
    if(w.time-(a.lastAir??0)>=pelagic[a.species].dive){
      a.action="浮升換氣";
      a.timer=surfaceTicks;
      a.lastAir=w.time;
      logEvent(a,w.time,"浮升換氣");
      return true;
    }
  }
  if (a.path.length) {
    const prior = a.p;
    a.energy = Math.max(0, a.energy - 0.12);
    move(a, catalog[a.species].speed / 10);
    if (prior !== a.p) a.arrivalFrom = prior;
    return true;
  }
  const arrived = g.p === e.post && !g.path.length;
  if (e.stage === "清場") {
    if (w.guests.some(v=>!sheltered(w,v)) || g.p === e.outside || g.path.includes(e.outside))
      return true;
    e.stage = "越界";
    a.action = fish ? "穿越水閘" : openBreach(w) !== undefined ? (bird ? "飛越破口" : "穿越破口") : bird ? "飛越故障門" : "離開故障門";
    a.path = [e.door, e.outside];
  } else if (e.stage === "越界") {
    e.stage = "隔離";
    a.action = fish ? "緩衝池待援" : bird ? "落地待援" : "警戒隔離";
  } else if (e.stage === "隔離" && arrived && e.responding) {
    // Care and repair are mandatory emergency expenses. Allow a deficit
    // instead of locking a distressed park out of its only recovery route.
    if (++e.work >= rescueTicks(w)) {
      charge(w, 45);
      e.cost += 45;
      e.work = 0;
      e.stage = "引導";
      a.action = fish ? "誘導游回" : bird ? "誘導飛回" : "引導回欄";
      a.path = [e.door, e.inside];
    }
  } else if (e.stage === "引導") {
    e.stage = "檢修";
    a.action = fish?"水閘檢修":"隔離觀察";
  } else if (e.stage === "檢修" && g.p === shore(w,e) && !g.path.length) {
    g.job = e.door;
    g.work = Math.floor((e.work * 10) / rescueTicks(w));
    if (++e.work >= rescueTicks(w)) {
      sealFence(w);
      charge(w, 65);
      e.cost += 65;
      e.work = 0;
      releaseShelters(w);
      e.stage = "返回";
      a.action = "適應";
      g.job = null;
      g.work = 0;
    }
  }
  return true;
}

const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
export function validWatch(w: World) {
  const s = w.watch;
  if (s === undefined) return true;
  if (
    !s ||
    s.version !== 1 ||
    ![s.risk, s.rounds, s.drills, s.accidents, s.evacuated].every(count) ||
    s.risk > 100 ||
    ![s.patrol, s.auto, s.monitor].every((v) => typeof v === "boolean")
  )
    return false;
  if(s.sluice!==undefined&&!validSluice(w,s.sluice))return false;
  const g = s.officer,
    e = s.incident,
    r = s.report;
  if (
    !g ||
    g.id !== -2 ||
    !count(g.work) ||
    g.work >= 10 ||
    !Number.isFinite(g.t) ||
    g.t < 0 ||
    g.t >= 1 ||
    !Array.isArray(g.path) ||
    g.path.length >= w.land.length ||
    (g.t && !g.path.length)
  )
    return false;
  if (
    ![g.p, ...g.path].every(
      (p, i) =>
        count(p) &&
        w.land[p] &&
        crewWay(w.land[p].type) &&
        (!i || links(w, i === 1 ? g.p : g.path[i - 2]).includes(p)),
    )
  )
    return false;
  const breach = !!e && w.land[e.door]?.type === "圍欄" && e.door !== s.sluice?.door;
  if (breach && (e.drill || w.personnel?.fences?.[e.door] === undefined ||
      (e.stage !== "返回" && w.personnel.wear?.[e.door] !== limit))) return false;
  if (g.job !== null && !(breach && e.stage === "檢修" && g.job === e.door) && (!count(g.job) || (w.land[g.job]?.type !== "工作門"&&g.job!==s.sluice?.door)))
    return false;
  if (
    s.destination !== undefined &&
    (e ||
      !count(s.destination) ||
      w.land[s.destination]?.type !== "步道" ||
      (g.path.at(-1) ?? g.p) !== s.destination ||
      g.job === null ||
      (g.job===s.sluice?.door ? s.destination!==s.sluice.post : !links(w, g.job).includes(s.destination)))
  )
    return false;
  if (
    r !== undefined &&
    (!r ||
      ![r.at, r.id, r.elapsed, r.count].every(count) ||
      !r.id ||
      r.id >= w.next ||
      r.at > w.time ||
      r.elapsed > r.at ||
      r.count > 200 ||
      (r.responder !== undefined &&
        (!(r.responder === "正班" || r.responder === "替班") ||
          !w.shifts?.保全?.reserve || w.shifts.保全.reserve.since > r.at ||
          (r.responder === "替班" && !w.shifts.保全.reserve.completed))) ||
      r.cost !== 110 ||
      !["模擬門閂鬆脫", "門閂損耗達上限", "圍欄破裂"].includes(r.cause))
  )
    return false;
  if (!e) return e === undefined;
  if (
    (e.stage !== "清場" && (e.stage==="返回" ? w.guests.length>(w.shelters?.sheltered??0) : w.guests.some(v=>!sheltered(w,v)))) ||
    (e.work && !["隔離", "檢修"].includes(e.stage)) ||
    (!e.responding &&
      (w.time - e.since >= 300 ||
        e.work ||
        ["引導", "檢修", "返回"].includes(e.stage))) ||
    w.transport?.line?.mode === "行駛" ||
    w.transport?.line?.mode === "停靠"
  )
    return false;
  if (
    w.open ||
    w.guests.some(
      (g) =>
        g.phase !== 2 || g.goal !== (g.refuge??gate) || (g.visit && !g.visit.evacuated),
    ) ||
    !count(e.since) ||
    e.since > w.time ||
    !count(e.visitors) ||
    e.visitors > 200 ||
    e.visitors < w.guests.length ||
    typeof e.drill !== "boolean" ||
    typeof e.responding !== "boolean" ||
    !count(e.work) ||
    e.work >= rescueTicks(w)
  )
    return false;
  if (
    !stations(w, breach).some(
      (v) =>
        v.door === e.door &&
        v.inside === e.inside &&
        v.outside === e.outside &&
        v.post === e.post,
    )
  )
    return false;
  const a = w.animals.find((a) => a.id === e.id);
  if (!a) return false;
  const fish=catalog[a.species].domain==="水生";
  if(fish!==(e.door===s.sluice?.door))return false;
  if(fish && e.stage!=="返回"){
    if(growth(a,w.time).remaining||a.passage)return false;
    if((e.stage==="隔離"||e.stage==="檢修")&&a.path.length)return false;
    if(a.path.length&&e.stage==="越界"&&a.action!=="穿越水閘")return false;
    if(a.path.length&&e.stage==="引導"&&a.action!=="誘導游回")return false;
  }
  if (catalog[a.species].domain==="飛行" && e.stage!=="返回") {
    if (!clearAir(w,e) || a.passage || growth(a,w.time).remaining) return false;
    if(e.stage==="檢修" && (a.path.length || a.p!==e.inside))return false;
    if(e.stage==="隔離" && a.action!=="落地待援")return false;
    if(e.stage==="隔離" && a.path.length)return false;
    if(e.stage==="越界"&&a.action!==(breach ? "飛越破口" : "飛越故障門"))return false;
    if(e.stage==="引導"&&a.action!=="誘導飛回")return false;
  }
  if (e.stage === "返回") return e.cost === 110;
  if (a.brood || w.animals.some((b) => b.brood?.sire === a.id)) return false;
  if (e.cost !== (["引導", "檢修"].includes(e.stage) ? 45 : 0) || (a.timer && !(fish&&a.action==="浮升換氣"&&a.lastAir!==undefined&&a.lastAir+surfaceTicks===w.time+a.timer)))
    return false;
  const routeIs = (cells: number[]) =>
    [a.p, ...a.path].join() === cells.slice(-a.path.length - 1).join();
  switch (e.stage) {
    case "清場":
      return (
        (a.path.at(-1) ?? a.p) === e.inside &&
        [a.p, ...a.path].every((p) =>
          accessRules(w, a).allowed(w.land[p].type, p),
        )
      );
    case "越界":
      return routeIs([e.inside, e.door, e.outside]);
    case "隔離":
      return routeIs([e.outside]);
    case "引導":
      return routeIs([e.outside, e.door, e.inside]);
    case "檢修":
      return routeIs([e.inside]);
    default:
      return false;
  }
}
