import { finishFarewell } from "./lifetime.ts";
import { assigned } from "./workzones.ts";
import { isAirBreather } from "./ichthyosaurs.ts";
import { type Clinic, clinicTick, recallPack, validClinic } from "./clinic.ts";
import { type Rounds, checked, validRounds, forgetCheck } from "./rounds.ts";
import { creditFieldTask, closing, onShift, shiftStatus } from "./shifts.ts";
import {
  protectedContact,
  wardTick,
  validWard,
  type Ward,
  type Clearance,
} from "./ward.ts";
import { validWeatherInjury } from "./hazards.ts";
import { validWaterInjury } from "./utilities.ts";
import { illnessCost } from "./traits.ts";
import { allocate } from "./finance.ts";
import { logEvent } from "./journal.ts";
import { active } from "./expedition.ts";
import {
  catalog,
  pondAccess,
  gate,
  keeperSpeed,
  links,
  route,
  serviceWay,
  type Tile,
  x,
  type World,
} from "./world.ts";

// Field medics can use the dry margin of a feed platform to reach the
// far side of a keeper gate. They never walk through a pond or fence.
export const vetWay = (t: Tile) => serviceWay(t) || t === "食臺";
function approach(
  w: World,
  from: number,
  target: number,
  blocked?: Map<number, number>,
) {
  const ends = links(w, target);
  return route(
    w,
    from,
    true,
    (d) => ends.includes(d),
    (t, p) => vetWay(t) && p !== target && !blocked?.has(p),
  );
}
// Meet swimmers at a reachable bank of their own level-connected pond.
// The clinician stays on land. Only physical adjacency starts the exam.
function meeting(w: World, from: number, a: Animal, occupied?: Map<number,number>) {
  if (catalog[a.species].domain !== "水生") return approach(w, from, a.p, occupied);
  const {cells} = pondAccess(w, a.p);
  // Avoid competing with a feeding queue for the only approach to a tray.
  if ((a.waterInjury || (a.health === 0 && w.life?.critical[a.id] !== undefined)) && !isAirBreather(a.species)) {
    // Intercept a reserved swimming step along the same bank when possible.
    const arrival = a.t ? a.path[0] : a.p;
    const step = links(w,from).find(p => vetWay(w.land[p].type) &&
      !occupied?.has(p) && w.land[p].h === w.land[a.p].h &&
      links(w,p).includes(arrival));
    if (step !== undefined && !links(w,from).includes(arrival)) return [step];
    const dry = route(w, from, true,
      p => w.land[p].h === w.land[a.p].h && w.land[p].type !== "食臺" &&
        links(w,p).some(q => cells.has(q) && !links(w,q).some(n=>w.land[n].type==="食臺")),
      (type,p)=>vetWay(type) && !occupied?.has(p));
    if (dry) return dry;
  }
  return route(w, from, true,
    p => w.land[p].h === w.land[a.p].h && links(w,p).some(q=>cells.has(q)),
    (type,p)=>vetWay(type) && !occupied?.has(p));
}
export { meeting as vetAccessPath };
// Give the swimmer the same dry destination while the clinician is still
// en route. A blocked approach yields no call. No tile is teleported or held.
export function visitBank(w: World, a: Animal, occupied: Map<number,number>) {
  const v = w.vet;
  if (!v || v.target !== a.id) return;
  const from = v.staff.t ? v.staff.path[0] : v.staff.p;
  const path = meeting(w,from,a,occupied);
  return path ? (path.at(-1) ?? from) : undefined;
}
type Animal = World["animals"][number];
export const zones = ["全園", "西區", "東區"] as const;
type Zone = (typeof zones)[number];
const symptoms = [
  "健檢正常",
  "棲熱",
  "飲食失衡",
  "缺水",
  "飢餓",
  "水質受損",
  "熱浪脫水", "寒流失養",
  "體況受損",
] as const;
type Diagnosis = (typeof symptoms)[number];
const results = ["正常", "缺藥", "已治療", "手動接手"] as const;
type RecordRow = {
  weatherInjury?: Animal["weatherInjury"];
  waterInjury?: Animal["waterInjury"];
  id: number;
  at: number;
  before: number;
  finding: Diagnosis;
  outcome: (typeof results)[number];
};
type Case = { since: number; source: number; isolated: boolean };
export type Vet = {
  rounds?: Rounds;
  followUp?: Record<number, number>;
  relief?: true;
  circuit?: true;
  clinic?: Clinic;
  scheduled?: true;
  ward?: Ward;
  clearance?: Clearance;
  version: 1;
  duty: boolean;
  auto: boolean;
  zone: Zone;
  trained: boolean;
  energy: number;
  stock: number;
  wear: number;
  orders: number[];
  target?: number;
  progress: number;
  started: number;
  staff: {
    id: -4;
    p: number;
    t: number;
    path: number[];
    work: number;
    job: number | null;
  };
  history: RecordRow[];
  cases: Record<number, Case>;
  status: string;
  checks: number;
  treatments: number;
  packs: number;
  repairs: number;
};
function pay(w: World, sum: number) {
  if (w.cash < sum) return false;
  expense(w, sum);
  return true;
}
function expense(w: World, sum: number) {
  w.spent += sum;
  w.cash -= sum;
  allocate(w, "vet", sum);
}
export function recruit(w: World) {
  if (w.vet) return "獸醫已到職";
  if (!pay(w, 120)) return "聘任需要 $120";
  w.vet = {
    version: 1,
    duty: true,
    auto: true,
    zone: "全園",
    trained: false,
    energy: 100,
    stock: 2,
    wear: 0,
    orders: [],
    progress: 0,
    started: 0,
    staff: { id: -4, p: gate, t: 0, path: [], work: 0, job: null },
    history: [],
    cases: {},
    status: "入口待命",
    checks: 0,
    treatments: 0,
    packs: 0,
    repairs: 0,
  };
  return "";
}
function home(v: Vet) {
  return v.staff.p === gate && !v.staff.t && v.target === undefined;
}
export function provision(w: World, kind: "補藥" | "保養" | "訓練") {
  const v = w.vet;
  if (!v || !home(v) || v.clinic?.trip) return "請先排休，等獸醫回入口再整備";
  if (kind === "補藥") {
    if (v.stock > 3) return "藥箱容量 6 份";
    if (!pay(w, 60)) return "藥料需要 $60";
    v.packs++;
    v.stock += 3;
  } else if (kind === "保養") {
    if (!v.wear) return "器材無需保養";
    if (!pay(w, 25)) return "器材保養需要 $25";
    v.repairs++;
    v.wear = 0;
  } else {
    if (v.trained) return "已完成訓練";
    if (!pay(w, 160)) return "訓練需要 $160";
    v.trained = true;
  }
  return "";
}
function reset(v: Vet, status: string) {
  v.progress = 0;
  v.staff.work = 0;
  v.staff.job = null;
  delete v.target;
  delete v.scheduled;
  v.started = 0;
  v.status = status;
}
export function shift(w: World) {
  const v = w.vet!;
  v.duty = !v.duty;
  if (!v.duty) { recallPack(w); reset(v, "排休返程"); }
}
export function inZone(a: Animal, z: Zone, w?: World) {
  if(w?.workzones?.獸醫)return assigned(w,"獸醫",a.p);
  return z === "全園" || (z === "西區" ? x(a.p) < 7 : x(a.p) > 7);
}
const climbing = (a: Animal) => "climb" in a && !!a.climb;
export function stopChecks(w:World,id:number) {
  const v=w.vet;
  if(v?.scheduled && v.target===id) reset(v,"已停巡，返回入口");
  forgetCheck(w,id);
}
// Relief only borrows overdue rounds. It never opens another zone to automatic calls.
const reliefDelay = 100;
export function toggleRelief(v: Vet) {
  if (v.relief) delete v.relief;
  else v.relief = true;
}
export function checkStatus(w:World,a:Animal) {
  const v=w.vet!, r=v.rounds?.[a.id];
  if(!r)return "未登記";
  if(r.due>w.time)return Math.ceil((r.due-w.time)/10)+" 秒後";
  if(climbing(a))return "等待落地";
  if(w.watch?.incident)return "安全警報";
  if(v.target===a.id)return v.progress?"現場診察":"出診中";
  const outside = !inZone(a,v.zone,w);
  if(outside) {
    if (!v.relief) return "超出工作區";
    const wait = r.due + reliefDelay - w.time;
    if (wait > 0) return Math.ceil(wait/10)+" 秒後跨區";
  }
  if(!v.duty||!onShift(w,"獸醫"))return "待上班";
  if(v.wear>=4)return "待保養";
  if(!v.stock&&a.health<100)return "需補藥";
  if(r.retry && w.time<r.retry)return "等待重派";
  if(!meeting(w,gate,a))return "岸線或通路阻斷";
  return outside ? "跨區候診" : "到期候診";
}
export function requestBlock(w: World, id: number) {
  const v = w.vet,
    a = w.animals.find((a) => a.id === id);
  if (!v || !a) return "請先聘請獸醫並確認個體";
  if (climbing(a)) return "攀爬中，請等落地再預約";
  if (v.orders.includes(id) || v.target === id) return "已安排巡診";
  if (!inZone(a,v.zone,w)) return "超出工作區，請切換全園";
  if (!meeting(w, gate, a)) return "無法到達鄰格，請檢查工作門、岸線與道路";
  return "";
}
export function request(w: World, id: number) {
  const error = requestBlock(w,id);
  if (error) return error;
  w.vet!.orders.push(id);
  return "";
}
// Keep each admission on the normal dispatch path, including reachability,
// existing appointments, work zones and emergency precedence.
export function bookWaterVisits(w: World) {
  return bookInjuries(w, "waterInjury");
}
export function bookInjuries(w: World, field: "waterInjury" | "weatherInjury") {
  const patients = w.animals.filter(a => a[field])
    .sort((a,b) => a.health - b.health || a.id - b.id);
  let added = 0, existing = 0;
  const blocked: string[] = [];
  for (const a of patients) {
    if (w.vet?.target === a.id || w.vet?.orders.includes(a.id)) {
      existing++;
      continue;
    }
    const reason = request(w, a.id);
    if (reason) blocked.push("#" + a.id + " " + reason);
    else added++;
  }
  return { added, existing, blocked };
}
export function revoke(w: World, id: number) {
  const v = w.vet!;
  v.orders = v.orders.filter((n) => n !== id);
  if (v.target === id) reset(v, "預約取消，準備返程");
}
export function isolate(w: World, id: number) {
  const c = w.vet?.cases[id];
  if (w.vet?.ward?.ids.includes(id)) return "休養區已實施接觸防護";
  if (!c || c.isolated) return "目前無需接觸防護";
  if (!pay(w, 15)) return "防護用品需要 $15";
  c.isolated = true;
  return "";
}
export function contactSources(w: World) {
  const v = w.vet;
  return !v || active(w, "預防疾病")
    ? []
    : w.animals.filter(
        (a) =>
          v.cases[a.id] &&
          !v.cases[a.id].isolated &&
          !protectedContact(w, a.id),
      );
}
export function exposure(w: World, a: Animal, sources: Animal[]) {
  return !climbing(a) && !protectedContact(w, a.id)
    ? sources.find(
        (b) => !climbing(b) && b.species === a.species && links(w, b.p).includes(a.p),
      )
    : undefined;
}
// A fictional contact condition in the park simulation. Sample neighbours
// simultaneously so one evaluation cannot propagate through a whole group.
function healthTick(w: World, v: Vet) {
  if (w.time % 100 || active(w, "預防疾病")) return;
  const sources = contactSources(w);
  for (const a of w.animals) {
    if (v.cases[a.id]) {
      a.health = Math.max(0, a.health - illnessCost(a));
      continue;
    }
    const contact = exposure(w, a, sources);
    if (contact || (a.health < 95 && Math.max(a.hunger, a.thirst) > 90)) {
      v.cases[a.id] = {
        since: w.time,
        source: contact?.id ?? 0,
        isolated: false,
      };
      a.health = Math.max(0, a.health - illnessCost(a));
    }
  }
}
function finding(w: World, a: Animal): Diagnosis {
  if (w.vet!.cases[a.id]) return "棲熱";
  if (a.health >= 100) return "健檢正常";
  if (a.waterInjury || (w.utilities?.waterLoss[a.p] ?? 0) > 50) return "水質受損";
  if (a.weatherInjury) return a.weatherInjury.kind === "熱浪" ? "熱浪脫水" : "寒流失養";
  if (a.hunger > 85 && a.thirst > 85) return "飲食失衡";
  if (a.thirst > 85) return "缺水";
  if (a.hunger > 85) return "飢餓";
  return "體況受損";
}
function record(w: World, v: Vet, a: Animal, outcome: RecordRow["outcome"]) {
  v.history.push({
    id: a.id,
    at: w.time,
    before: a.health,
    finding: finding(w, a),
    ...(a.weatherInjury ? {weatherInjury: {...a.weatherInjury}} : {}),
    ...(a.waterInjury ? {waterInjury: {...a.waterInjury}} : {}),
    outcome,
  });
  if (v.history.length > 12) v.history.shift();
}
// A single recovery check is independent of recurring preventive rounds.
// Keep it outside the bounded clinical log so other patients cannot evict it.
const recoveryWindow = 300;
export function recentTreatments(w: World) {
  const v = w.vet;
  if (!v) return [];
  const seen = new Set<number>();
  const ids: number[] = [];
  for (const row of [...v.history].reverse()) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    if (row.outcome === "已治療" && !v.followUp?.[row.id] &&
        w.animals.some(a => a.id === row.id)) ids.push(row.id);
  }
  return ids;
}
export function bookFollowUp(w: World, id: number) {
  const v = w.vet;
  if (!v || !recentTreatments(w).includes(id)) return "請選尚未排複診的在園治療紀錄";
  const treatment = [...v.history].reverse().find(r => r.id === id)!;
  (v.followUp ??= {})[id] = treatment.at + recoveryWindow;
  return "";
}
export function cancelFollowUp(w: World, id: number) {
  const v = w.vet;
  if (!v?.followUp?.[id]) return;
  delete v.followUp[id];
  if (!Object.keys(v.followUp).length) delete v.followUp;
  if (v.target === id && !v.scheduled && !v.orders.includes(id) &&
      !(v.auto && w.animals.some(a => a.id === id && a.health < 100)))
    reset(v, "複診取消，準備返程");
}
export function manualVet(w: World, a: Animal) {
  const v = w.vet!;
  if (v.followUp?.[a.id]) v.followUp[a.id] = w.time + recoveryWindow;
  if (a.weatherInjury || a.waterInjury || v.cases[a.id] || v.target === a.id || v.orders.includes(a.id))
    record(w, v, a, "手動接手");
  revoke(w, a.id);
  delete v.cases[a.id];
}
function finish(w: World, v: Vet, a: Animal) {
  const condition = finding(w, a);
  const outcome =
    condition === "健檢正常" ? "正常" : v.stock ? "已治療" : "缺藥";
  record(w, v, a, outcome);
  v.checks++;
  creditFieldTask(w,"獸醫");
  if (
    v.ward?.ids.includes(a.id) &&
    outcome !== "缺藥" &&
    !v.ward.examined.includes(a.id)
  )
    v.ward.examined.push(a.id);
  v.wear++;
  if (outcome === "已治療") {
    v.stock--;
    v.treatments++;
    logEvent(a, w.time, "治療", a.health);
    a.health = 100;
    delete a.weatherInjury;
    delete a.waterInjury;
    delete v.cases[a.id];
  }
  if (outcome !== "缺藥") {
    finishFarewell(w,a);
    const due = v.followUp?.[a.id];
    if (due && due <= w.time) cancelFollowUp(w, a.id);
    else if (due && outcome === "已治療") v.followUp![a.id] = w.time + recoveryWindow;
    checked(w,a.id);
    v.orders = v.orders.filter((id) => id !== a.id);
  }
  v.energy = Math.max(0, v.energy - 25);
  reset(v, "診察完成 · " + outcome);
}
export function toggleCircuit(v: Vet) {
  if (v.circuit) delete v.circuit;
  else v.circuit = true;
}
// Continue only at the end of a successful visit. Keep the normal priority
// queue, cost and staff constraints, and never interrupt an automatic refill.
function continueRounds(w: World, v: Vet, occupied: Map<number, number>) {
  if (!v.circuit || !v.duty || !onShift(w,"獸醫") || closing(w,"獸醫") ||
      v.energy < 25 || v.wear >= 4 || w.watch?.incident ||
      (v.clinic?.auto && v.stock <= 1)) return;
  const next = pick(w,v,v.staff.p);
  if (!next?.scheduled) return;
  const a = w.animals.find(b=>b.id===next.id)!;
  if (!meeting(w,v.staff.p,a,occupied)) return;
  v.target = next.id;
  v.scheduled = true;
  v.started = w.time;
  v.status = "連續巡檢";
}
export function vetHolds(w: World, a: Animal) {
  const v = w.vet;
  if (v?.target !== a.id) return false;
  if (v.progress > 0) return true;
  // Let an idle amphibious patient wait for the medic's reserved final step. Do not
  // interrupt meals, travel, social contact or a swimmer's breathing cycle.
  if (a.weatherInjury && catalog[a.species].domain === "兩棲" &&
      !a.t && !a.passage && !a.timer && !a.contact && v.staff.t &&
      links(w, a.p).includes(v.staff.path[0])) return true;
  // A critical bird can wait on landing when the medic is one step
  // from an examination site. Never interrupt flight or hold it across
  // a blocked route. Only the normal on-site exam can dispense medicine.
  if (a.health !== 0 || w.life?.critical[a.id] === undefined ||
      catalog[a.species].domain !== "飛行" || a.t || a.passage ||
      a.timer || a.contact || !v.staff.t) return false;
  return links(w, a.p).includes(v.staff.path[0]);
}
// Keep the current visit in progress. The next dispatch still applies acuity,
// access, work zone and medication checks before comparing appointment order.
export function prioritizeVisit(w: World, id: number) {
  const v = w.vet;
  if (!v || !v.orders.includes(id)) return "預約已失效";
  if (v.target === id) return "已出診";
  if (v.orders[0] === id) return "已是首筆預約";
  v.orders.splice(v.orders.indexOf(id), 1);
  v.orders.unshift(id);
  return "";
}

export function visitQueue(w: World) {
  const status = new Map<number,string>();
  const v = w.vet;
  if (v?.orders.length) {
    pick(w, v, gate, status);
    if (v.target !== undefined)
      status.set(v.target, v.progress ? "診察中" : "已出診");
  }
  return status;
}

function pick(w: World, v: Vet, from = gate, status?: Map<number,string>) {
  const list = [];
  for (const a of w.animals) {
    if (climbing(a) || w.watch?.incident?.id === a.id) {
      status?.set(a.id, climbing(a) ? "待落地" : "救援中");
      continue;
    }
    const outside = !inZone(a,v.zone,w);
    const review = v.followUp?.[a.id];
    const revisit = !outside && review !== undefined && review <= w.time;
    const r=v.rounds?.[a.id];
    const due=!!r && r.due<=w.time && (r.retry??0)<=w.time;
    if (outside && (!v.relief || !due || w.time < r.due + reliefDelay)) {
      status?.set(a.id, "區外，請改全園");
      continue;
    }
    // A pre-existing local appointment can be satisfied by the same visit,
    // but must not promote an outside round ahead of local appointments.
    const order = outside ? -1 : v.orders.indexOf(a.id);
    if (order < 0 && !due && !revisit && (!v.auto || a.health >= 100)) continue;
    if (
      a.health < 100 &&
      !v.stock &&
      (order < 0 ||
        v.history.some((r) => r.id === a.id && r.outcome === "缺藥"))
    ) {
      status?.set(a.id, "缺藥，請補藥");
      continue;
    }
    if (
      order < 0 && !due && !revisit &&
      v.history.some((r) => r.id === a.id && w.time - r.at < 300)
    )
      continue;
    const path = meeting(w, from, a);
    if (!path) status?.set(a.id, "不通，請查工作門與岸線");
    else
      list.push({
        id: a.id,
        order: order < 0 ? (due || revisit ? v.orders.length : Infinity) : order,
        scheduled:order<0 && due && !v.orders.includes(a.id),
        due: order >= 0 ? 0 : Math.min(due ? r.due : Infinity, revisit ? review : Infinity),
        urgent: a.health < 50 ? 0 : 1,
        score: a.health + path.length,
      });
  }
  list.sort(
    (a, b) =>
      a.urgent - b.urgent ||
      a.order - b.order ||
      a.due - b.due ||
      a.score - b.score ||
      a.id - b.id,
  );
  if (status) {
    let n = 0;
    for (const item of list) {
      if (item.id === v.target) continue;
      status.set(item.id, "候選 " + ++n + (item.scheduled ? " · 定巡" : ""));
    }
  }
  return list[0];
}
export function vetTick(w: World, occupied: Map<number, number>) {
  const v = w.vet!,
    s = v.staff;
  healthTick(w, v);
  if (v.ward || v.clearance) wardTick(w);
  if (!w.shifts?.獸醫 && w.time % 100 === 0 && v.duty) expense(w, 16);
  if (
    v.target !== undefined &&
    // The timeout limits travel and waiting. A bedside exam already begun
    // in time may finish its consecutive 20 or 40 ticks.
    (w.watch?.incident || w.time - v.started > 600 + v.progress)
  ) {
    const r=v.scheduled && v.rounds?.[v.target];
    if (r && !w.watch?.incident) r.retry=w.time+100;
    reset(v, w.watch?.incident ? "安全警報，待命" : "未能接近，回站重排");
  }
  if (s.t === 0) {
    if (v.clinic && v.target === undefined) {
      const service = clinicTick(w, occupied);
      if (service === "busy") return;
      if (service === "ready" && v.energy >= 25 && v.wear < 4) {
        const next = pick(w, v, s.p);
        if (next) {
          v.target = next.id;
          if (next.scheduled) v.scheduled = true;
          v.started = w.time;
          v.status = "診療站出診";
        }
      }
    }
    if (home(v)) {
      if (w.time % 10 === 0 && (!v.duty || v.energy < 100))
        v.energy = Math.min(100, v.energy + 5);
      if (!onShift(w,"獸醫")) { v.status=shiftStatus(w,"獸醫"); return; }
      v.status = "入口待命";
      if (
        w.time % 10 ||
        !v.duty ||
        w.watch?.incident ||
        v.wear >= 4 ||
        v.energy < 25
      )
        return;
      const next = pick(w, v);
      if (!next) {
        v.status = v.orders.length
          ? "預約待命 · 請查工作區、庫存與通路"
          : "入口待命";
        return;
      }
      v.target = next.id;
      if(next.scheduled)v.scheduled=true;
      v.started = w.time;
      v.status = "出診";
    }
    let a = w.animals.find((a) => a.id === v.target);
    if (a && climbing(a)) {
      reset(v,"等待個體落地，回站重排");
      a=undefined;
    }
    if (a && !a.t && !a.passage && !a.contact && links(w, s.p).includes(a.p) &&
        (catalog[a.species].domain !== "水生" || w.land[s.p].h === w.land[a.p].h)) {
      s.job = a.p;
      v.progress++;
      s.work = Math.floor(v.progress / (v.trained ? 2 : 4));
      v.status = "現場診察";
      if (v.progress >= (v.trained ? 20 : 40)) {
        finish(w, v, a);
        if (v.history.at(-1)?.outcome !== "缺藥") continueRounds(w,v,occupied);
      }
      return;
    }
    s.job = null;
    s.work = 0;
    v.progress = 0;
    // A moving animal already reserves its destination. Meet it there
    // instead of running after the tile it is leaving. Never hold it mid-step.
    if (a && w.time - v.started > 600) {
      reset(v,"接觸中斷，回站重排");
      a = undefined;
    }
    const arriving = (v.circuit || w.time - v.started > 120) && a?.t &&
      catalog[a.species].domain !== "水生" && !a.passage ? a.path[0] : undefined;
    let path = a
      ? (arriving !== undefined ? approach(w,s.p,arriving,occupied) : null) ?? meeting(w, s.p, a, occupied)
      : route(
          w,
          s.p,
          true,
          (p) => p === gate,
          (t, p) => vetWay(t) && !occupied.has(p),
        );
    // Advance toward a work gate one unoccupied step at a time while the
    // habitat is busy. Only enter the gate with a clear route to the exam.
    if (a && !path && w.time - v.started > 120 && v.orders.includes(a.id) && catalog[a.species].domain==="陸地") {
      const ahead=meeting(w,s.p,a);
      if (ahead?.some(p=>w.land[p].type==="工作門") &&
          w.land[ahead[0]].type!=="工作門" && !occupied.has(ahead[0]))
        path=[ahead[0]];
    }
    // At a narrow doorway the patient can be standing on the only way
    // home while the returning vet occupies the animal's only exit.
    if (!a && !path && w.animals.some(b =>
      b.action === "受困" && links(w,s.p).includes(b.p))) {
      const side=links(w,s.p).find(p=>vetWay(w.land[p].type) && !occupied.has(p));
      if(side!==undefined) path=[side];
    }
    if (!path?.length) {
      if (a && path && catalog[a.species].domain === "水生") v.status = "岸邊等候靠近";
      else if (a && !meeting(w, s.p, a)) reset(v, "通路中斷，回站重排");
      else v.status = a ? "等候靠近或讓路" : "返程待讓路";
      return;
    }
    s.path = [path[0]];
    v.status = a ? "前往個體" : "返回入口";
  }
  s.t += keeperSpeed;
  if (s.t >= 1) {
    s.p = s.path.shift()!;
    s.t = 0;
  }
}
export function reserveVet(w: World, occupied: Map<number, number>) {
  const s = w.vet!.staff;
  if (s.p !== gate) occupied.set(s.p, s.id);
  if (s.t && s.path[0] !== gate) occupied.set(s.path[0], s.id);
}
export function validVet(w: World) {
  const v = w.vet;
  if (v === undefined) return true;
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    !v ||
    v.version !== 1 ||
    ![v.duty, v.auto, v.trained].every((b) => typeof b === "boolean") ||
    !zones.includes(v.zone) ||
    (v.circuit !== undefined && v.circuit !== true) ||
    (v.relief !== undefined && v.relief !== true) ||
    ![
      v.energy,
      v.stock,
      v.wear,
      v.progress,
      v.started,
      v.checks,
      v.treatments,
      v.packs,
      v.repairs,
    ].every(nat) ||
    v.energy > 100 ||
    v.wear > 4 ||
    v.stock > 6 ||
    v.stock !== 2 + 3 * v.packs - v.treatments ||
    v.checks < v.treatments ||
    v.checks < v.wear ||
    v.repairs > v.checks ||
    v.checks < v.repairs + v.wear ||
    v.checks > 4 * v.repairs + v.wear ||
    v.energy % 5 !== 0 ||
    typeof v.status !== "string" ||
    v.status.length > 60
  )
    return false;
  if (!validWard(w) || !validRounds(w)) return false;
  const byId = new Map(w.animals.map((a) => [a.id, a]));
  if (v.followUp !== undefined) {
    if (!v.followUp || typeof v.followUp !== "object" || Array.isArray(v.followUp))
      return false;
    const pending = Object.entries(v.followUp);
    if (!pending.length || pending.length > v.treatments) return false;
    for (const [key, due] of pending)
      if (String(+key) !== key || !byId.has(+key) || !nat(due) ||
          due < recoveryWindow || due > w.time + recoveryWindow) return false;
  }
  const s = v.staff;
  if (
    !s ||
    s.id !== -4 ||
    !Array.isArray(s.path) ||
    s.path.length > 1 ||
    !Number.isFinite(s.t) ||
    s.t < 0 ||
    s.t >= 1 ||
    !!s.t !== !!s.path.length ||
    ![s.p, ...s.path].every(
      (p) => nat(p) && w.land[p] && vetWay(w.land[p].type),
    ) ||
    (s.t && !links(w, s.p).includes(s.path[0])) ||
    [s.p, ...s.path].some((p) =>
      w.animals.some((a) => a.p === p || (a.t && a.path[0] === p)),
    ) ||
    !route(w, s.p, true, (p) => p === gate, vetWay)
  )
    return false;
  if (
    !Array.isArray(v.orders) ||
    new Set(v.orders).size !== v.orders.length ||
    v.orders.some((id) => !byId.has(id))
  )
    return false;
  if (
    v.target !== undefined &&
    (!v.duty ||
      !byId.has(v.target) ||
      v.started > w.time ||
      w.time - v.started > 600 + Math.max(0,v.progress - 1) ||
      v.wear >= 4 ||
      v.energy < 25)
  )
    return false;
  if (v.target === undefined && v.started) return false;
  if (!validClinic(w)) return false;
  const a = v.target && byId.get(v.target);
  if (s.work !== Math.floor(v.progress / (v.trained ? 2 : 4)) || s.work >= 10)
    return false;
  if (
    v.progress
      ? !a || climbing(a) || s.job !== a.p || s.t || a.t || !links(w, s.p).includes(a.p)
      : s.job !== null
  )
    return false;
  if (!v.cases || typeof v.cases !== "object" || Array.isArray(v.cases))
    return false;
  for (const [key, c] of Object.entries(v.cases)) {
    if (
      key !== String(+key) ||
      !byId.has(+key) ||
      byId.get(+key)!.health >= 100 ||
      !c ||
      !nat(c.since) ||
      c.since > w.time ||
      typeof c.isolated !== "boolean" ||
      !(
        c.source === 0 ||
        ((byId.get(c.source)??w.life?.records.find(r=>r.animal.id===c.source)?.animal??w.district?.departures?.find(d=>d.id===c.source))?.species === byId.get(+key)?.species &&
          c.source !== +key)
      )
    )
      return false;
  }
  return (
    Array.isArray(v.history) &&
    v.history.length <= 12 &&
    v.history.every(
      (r) =>
        r &&
        (byId.has(r.id) || !!w.life?.records.some(m=>m.animal.id===r.id&&m.at>=r.at) || !!w.district?.departures?.some(d=>d.id===r.id)) &&
        nat(r.at) &&
        r.at <= w.time &&
        Number.isFinite(r.before) &&
        r.before >= 0 &&
        r.before <= 100 &&
        validWeatherInjury(w,r.weatherInjury,r.at) &&
        (r.weatherInjury === undefined
          ? r.finding !== "熱浪脫水" && r.finding !== "寒流失養"
          : r.before < 100 && (r.finding === "棲熱" || r.finding === "水質受損" ||
            r.finding === (r.weatherInjury.kind === "熱浪" ? "熱浪脫水" : "寒流失養"))) &&
        validWaterInjury(w,r.waterInjury,r.at) &&
        (r.waterInjury === undefined || (r.before < 100 &&
          (r.finding === "水質受損" || r.finding === "棲熱"))) &&
        symptoms.includes(r.finding) &&
        results.includes(r.outcome),
    )
  );
}
