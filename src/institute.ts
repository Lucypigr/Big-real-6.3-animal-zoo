import { escortTick, validEscort, type Escort } from "./transfer.ts";
import { rangeTick, rangeReport } from "./range.ts";
import {crossingFee,continueDig,holdDig,validDig,successLimit,isSite,type Dig,type DigRecord} from "./dig.ts";
import { canDispatch, specialistTick, finishHatch, validHatch, hatchExit } from "./hatch.ts";
import { fastTrack } from "./trends.ts";
import {
  fieldSurvey,
  monitor,
  validMonitor,
  type Monitoring,
} from "./monitor.ts";
import { validCourse, type Course } from "./course.ts";
import { validLetters, paths, type Letters } from "./letters.ts";
import { premium, completePledge } from "./alliance.ts";
import { applied } from "./research.ts";
import { shared } from "./federation.ts";
import { invalidateGrid, supplied } from "./utilities.ts";
import { active } from "./expedition.ts";
import { allocate } from "./finance.ts";
import { catalog, type Species } from "./fauna.ts";
import { gate, type World } from "./world.ts";

export function extinct(n: Species) {
  const m = catalog[n];
  return n === "異齒龍" || ("extinct" in m && m.extinct === true);
}
export const projects = {
  發掘: { cost: 80, ticks: 120, role: "古生物研究員", result: "化石入藏" },
  考證: { cost: 60, ticks: 80, role: "古生物研究員", result: "重建完成" },
  培育: { cost: 125, ticks: 150, role: "復育專員", result: "待檢疫" },
  救援: { cost: 65, ticks: 90, role: "野生動物救護員", result: "待檢疫" },
  檢疫: { cost: 40, ticks: 70, role: "獸醫", result: "可安置" },
  康復: { cost: 55, ticks: 100, role: "獸醫", result: "可安置" },
} as const;
type Task = keyof typeof projects;
type Status =
  (typeof projects)[Task]["result"] | "待治療" | "線索中斷" | "培育中止";
type Case = {
  dig?: Dig;
  sponsor?: number;
  species: Species;
  attempt: number;
  phase: Task | Status;
  due?: number;
  careful: boolean;
};
type Note = {
  species: Species;
  lessons: number;
  restored: number;
  admitted: number;
};
export type Institute = {
  digs?: DigRecord[];
  incubations?: number;
  course?: Course;
  monitor?: Monitoring;
  escort?: Escort;
  letters?: Letters;
  version: 1;
  seed: number;
  materials: number;
  attempts: number;
  points: number;
  cases: Note[];
  current?: Case;
  waiting?: Species[];
  exhibition?: Species;
  last?: string;
};
export const foundation = 260,
  shipment = 75;
export function establish(w: World) {
  if (w.institute) return "入口已設研究站";
  if (w.cash < foundation) return "資金不足";
  w.cash -= foundation;
  w.spent += foundation;
  allocate(w, "research", foundation);
  invalidateGrid(w);
  w.institute = {
    version: 1,
    seed: w.seed >>> 0,
    materials: 5,
    attempts: 0,
    points: 0,
    cases: [],
  };
  return "";
}
export function supplies(w: World) {
  const s = w.institute;
  if (!s) return "請先設站";
  if (w.cash < shipment) return "資金不足";
  if (s.materials > 10) return "庫存上限 15 份";
  w.cash -= shipment;
  w.spent += shipment;
  allocate(w, "research", shipment);
  s.materials += 5;
  return "";
}
function entry(s: Institute, species: Species) {
  let note = s.cases.find((n) => n.species === species);
  if (!note) {
    note = { species, lessons: 0, admitted: 0, restored: 0 };
    s.cases.push(note);
  }
  return note;
}
export function exhibit(w: World, n: Species) {
  const s = w.institute;
  if (!s) return "請先設站";
  if (s.exhibition === n) {
    delete s.exhibition;
    return "";
  }
  if (!w.animals.some((a) => a.species === n)) return "請先安置這個物種";
  s.exhibition = n;
  return "";
}
export function covered(w: World, n: Species) {
  const subject = w.institute?.exhibition;
  return (
    !!subject &&
    (subject === n ||
      (applied(w, "生態") && catalog[subject].domain === catalog[n].domain))
  );
}
export function lesson(w: World, n: Species, printed = false) {
  const s = w.institute;
  if (!s || (!printed && (!covered(w, n) || !supplied(w, gate)))) return false;
  const log = entry(s, n);
  if (++log.lessons % 5 === 0) s.points++;
  return true;
}
export function nextTask(w: World, n: Species): Task | undefined {
  const c = w.institute?.current;
  if (!c) return extinct(n) ? "發掘" : "救援";
  if (c.species !== n || c.due !== undefined) return;
  switch (c.phase) {
    case "線索中斷":
      return "發掘";
    case "化石入藏":
      return "考證";
    case "培育中止":
    case "重建完成":
      return "培育";
    case "待檢疫":
      return "檢疫";
    case "待治療":
      return "康復";
  }
}
export function chance(t: Task, careful: boolean) {
  return t === "發掘"
    ? careful
      ? 95
      : 75
    : t === "培育"
      ? careful
        ? 90
        : 70
      : 100;
}
export const commissionCost = (w: World, t: Task) =>
  projects[t].cost + (premium(w, t) ? 15 : 0);
export function duration(w: World, n: Species, t: Task, ordinary = false) {
  return Math.ceil(
    projects[t].ticks *
      (!ordinary && premium(w, t) ? 0.75 : 1) *
      (((t === "檢疫" || t === "康復") && applied(w, "醫療")) ||
      (t === "培育" && applied(w, "遺傳"))
        ? 0.75
        : 1) *
      (active(w, "快速研究")
        ? 0.5
        : shared(w, n) && (t === "考證" || t === "救援")
          ? 0.75
          : 1),
  );
}
export function commission(w: World, n: Species, t: Task, careful = false, local = false) {
  const s = w.institute;
  if (!s) return "請先設站";
  if (!Object.hasOwn(catalog, n) || nextTask(w, n) !== t)
    return "請先完成現有委託";
  if (careful && chance(t, false) === 100) return "這項工作不需覆核";
  if (!supplied(w, gate)) return "研究站水電中斷，請先至營運檢修";
  if(local){
    if(careful)return "園內培育與保育點覆核請擇一";
    if(t!=="培育")return "培育室僅接受史前培育";
    const issue=canDispatch(w);
    if(issue)return issue;
  }
  const cost = commissionCost(w, t);
  if (s.materials < 1) return "耗材用完了，請補貨";
  if (s.points < Number(careful)) return "保育點不足，請先開設解說";
  if (w.cash < cost) return "資金不足，請先改善營收";
  w.cash -= cost;
  w.spent += cost;
  allocate(w, "research", cost);
  s.materials--;
  s.points -= Number(careful);
  if (s.waiting?.includes(n)) removeWaiting(s,n);
  if (w.trends && premium(w,t)) fastTrack(w, duration(w,n,t,true) - duration(w,n,t));
  s.current = {
    species: n,
    phase: t,
    due: w.time + duration(w, n, t),
    attempt: ++s.attempts,
    ...(s.current?.sponsor !== undefined ? { sponsor: s.current.sponsor } : {}),
    careful,
  };
  if(local){
    const clinic=w.vet!.clinic!;
    clinic.hatch!.staff={id:-16,p:gate,t:0,path:[],job:clinic.site,work:0,attempt:s.attempts};
  }
  return "";
}
export function explore(w:World,n:Species,site:number,next?:number,third?:number){
  if(!isSite(site))return "請選擇地圖上的調查區";
  if(third!==undefined&&(next===undefined||!isSite(third)||third===site||third===next))return "三區路線需經過三個不同調查區";
  const fee=crossingFee*(third===undefined?1:2);
  if(next!==undefined){
    if(!isSite(next)||next===site)return "請選擇另一個調查區";
    if(w.cash<commissionCost(w,"發掘")+fee)return "跨區經費不足，可改派單區";
  }
  const reason=commission(w,n,"發掘");
  if(reason)return reason;
  const c=w.institute!.current!;
  c.dig={site,half:Math.ceil((c.due!-w.time)/2),wait:0};
  if(next!==undefined){
    c.dig.next=next;
    if(third!==undefined)c.dig.route=[site,next,third];
    w.cash-=fee;
    w.spent+=fee;
    allocate(w,"research",fee);
  }
  return "";
}
// Keep field outcomes independent of visitor traffic and camera sampling.
function roll(c: Pick<Case,"species"|"attempt"|"phase">, seed: number) {
  let x = c.attempt ^ seed;
  for (const ch of c.species + c.phase)
    x = Math.imul(x ^ ch.charCodeAt(0), 16777619);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return ((x ^ (x >>> 16)) >>> 0) % 100;
}
// Only the initial survey or rescue is pre-authorised. The player still
// decides on retries, clinical treatment and the animal's final placement.
export function waitCase(w: World, species: Species) {
  const s = w.institute;
  if (!s || !valid(species)) return "請先設站並選擇物種";
  if (s.current?.species === species || s.waiting?.includes(species)) return "此物種已受理";
  if ((s.waiting?.length ?? 0) >= 5) return "已排滿五件，請先移除候補";
  (s.waiting ??= []).push(species);
  return "";
}
export function removeWaiting(s: Institute, species: Species) {
  if (!s.waiting?.includes(species)) return "未列入候補";
  s.waiting.splice(s.waiting.indexOf(species), 1);
  if (!s.waiting.length) delete s.waiting;
  return "";
}
export function caseHold(w: World) {
  const s = w.institute, n = s?.waiting?.[0];
  if (!n || !s) return "";
  if (s.current) return "等待結案";
  if (!supplied(w,gate)) return "等待水電";
  if (!s.materials) return "等待補貨";
  if (w.cash < commissionCost(w, extinct(n) ? "發掘" : "救援")) return "等待經費";
  return "即將派案";
}
export function fieldTick(w: World) {
  if (w.institute?.escort) escortTick(w);
  if (w.institute?.monitor?.live) fieldSurvey(w);
  if (w.institute?.monitor?.range) rangeTick(w);
  const c = w.institute?.current;
  const waiting = w.institute?.waiting?.[0];
  if (!c && waiting) commission(w,waiting,extinct(waiting) ? "發掘" : "救援");
  const local=w.vet?.clinic?.hatch?.staff?.job!=null;
  const working=specialistTick(w);
  if (!c || c.due === undefined) return;
  if(local&&!working){c.due++;return;}
  if (!supplied(w, gate)) {
    c.due++;
    return;
  }
  if(c.dig && holdDig(w)){c.due++;return;}
  if (c.due > w.time) return;
  if(c.dig && continueDig(w))return;
  const t = c.phase as Task,
    outcome = roll(c, w.institute!.seed);
  if(local)finishHatch(w);
  const limit=c.dig?successLimit(c.species,w.institute!.seed,c.attempt,c.dig):local?85:chance(t,c.careful);
  if(c.dig){
    const log=w.institute!.digs??=[];
    log.push({species:c.species,...(c.dig.first?{first:c.dig.first}:{}),...(c.dig.second?{second:c.dig.second}:{}),site:c.dig.site,at:w.time,attempt:c.attempt,decision:c.dig.decision!,...(c.dig.row===undefined?{}:{row:c.dig.row}),found:outcome<limit});
    if(log.length>6)log.shift();
    delete c.dig;
  }
  if (t === "檢疫" && outcome < 35) c.phase = "待治療";
  else if (outcome >= limit)
    c.phase = t === "發掘" ? "線索中斷" : "培育中止";
  else c.phase = projects[t].result;
  if (w.training && c.phase === "可安置") w.training.clear = true;
  delete c.due;
}
export function reserve(w: World, mode: "放歸" | "保護區", track = false) {
  const s = w.institute,
    c = s?.current;
  if (!s || !c || c.phase !== "可安置") return "尚未完成檢疫";
  if (s.escort) return "請等護送專員返站";
  if ((mode === "放歸") !== canRelease(c.species))
    return "不適合野放，請轉交保護區";
  if (track) {
    if (s.monitor?.live) return "請先結束進行中的追蹤";
    if (w.cash < 60 || !s.materials) return "追蹤需要 $60 和 1 份耗材";
    if (!supplied(w, gate)) return "研究站水電中斷";
  }
  const joint = c.sponsor !== undefined;
  if (c.sponsor !== undefined && !completePledge(w, c.sponsor, c.species))
    return "缺少聯合保育委託，請確認聯營存檔";
  entry(s, c.species).restored++;
  if (track) monitor(w, c.species);
  s.points += joint ? 1 : 2;
  s.last =
    c.species +
    " · " +
    mode +
    (joint ? " · 聯合保育，各得 1 點" : " · +2 保育點");
  delete s.current;
  return "";
}
export const canRelease = (n: Species) => !extinct(n) && n !== "錦鯉";
export function archiveCase(w: World) {
  const s = w.institute,
    c = s?.current;
  if (
    !s ||
    !c ||
    c.due !== undefined ||
    !["線索中斷", "化石入藏", "重建完成", "培育中止"].includes(c.phase)
  )
    return "已有活體，請先完成照護";
  s.last = c.species + " · 研究封存";
  delete s.current;
  return "";
}
export function recordAdmission(s: Institute, n: Species, id: number) {
  entry(s, n).admitted++;
  s.last = n + " · 入園 " + id;
  delete s.current;
}
const count = (x: number) => Number.isSafeInteger(x) && x >= 0;
const valid = (n: Species) =>
  typeof n === "string" && Object.hasOwn(catalog, n);
export function validInstitute(w: World) {
  const s = w.institute;
  if(!validHatch(w)||!hatchExit(w))return false;
  if (s === undefined) return true;
  if (
    !s ||
    s.version !== 1 ||
    !count(s.seed) ||
    s.seed > 0xffffffff ||
    !count(s.materials) ||
    s.materials > 15 ||
    !count(s.attempts) ||
    !count(s.points) ||
    !Array.isArray(s.cases) ||
    s.cases.length > Object.keys(catalog).length
  )
    return false;
  if (
    s.last !== undefined &&
    (typeof s.last !== "string" || s.last.length > 80)
  )
    return false;
  if (s.waiting !== undefined && (!Array.isArray(s.waiting) || !s.waiting.length ||
      s.waiting.length > 5 || new Set(s.waiting).size !== s.waiting.length ||
      s.waiting.some(n => !valid(n) || n === s.current?.species))) return false;
  if (s.exhibition !== undefined && !valid(s.exhibition)) return false;
  let lessons = 0,
    credit = 0,
    total = 0;
  const seen = new Set<Species>();
  for (const note of s.cases) {
    if (
      !note ||
      !valid(note.species) ||
      seen.has(note.species) ||
      ![note.lessons, note.restored, note.admitted].every(count)
    )
      return false;
    seen.add(note.species);
    lessons += note.lessons;
    credit += Math.floor(note.lessons / 5) + note.restored * 2;
    total += (note.restored + note.admitted) * (extinct(note.species) ? 4 : 2);
  }
  if (w.district) {
    credit += w.district.pointsIn - w.district.pointsOut;
    total += w.district.workOut - w.district.workIn;
  }
  if (!validDig(w,extinct)) return false;
  for (const r of s.digs ?? []) {
    if (!r.first && r.decision !== "試掘") continue;
    const outcome = roll({ species:r.species, attempt:r.attempt, phase:"發掘" },s.seed);
    if (r.found !== (outcome < successLimit(r.species,s.seed,r.attempt,r))) return false;
  }
  if (!validEscort(w)) return false;
  if (!validMonitor(w) || !validCourse(w)) return false;
  credit += s.monitor?.completed ?? 0;
  const study = s.monitor?.range;
  if (study) credit += study.prior + Number(rangeReport(study,w.time,s.seed).success);
  credit += Math.floor((s.course?.completed ?? 0) / 4);
  if (!validLetters(s, w.time)) return false;
  for (const item of s.letters?.history ?? [])
    credit += paths[item.choice].points;
  if (lessons > w.views || credit < s.points || total > s.attempts)
    return false;
  const c = s.current;
  if (c === undefined) return true;
  if (
    !c ||
    !valid(c.species) ||
    !count(c.attempt) ||
    c.attempt !== s.attempts ||
    (!c.attempt && !(w.district?.workIn && c.phase === "待檢疫")) ||
    typeof c.careful !== "boolean" ||
    typeof c.phase !== "string"
  )
    return false;
  const fossil = extinct(c.species);
  if (
    !["待檢疫", "檢疫", "待治療", "康復", "可安置"].includes(c.phase) &&
    !(
      fossil
        ? [
            "發掘",
            "考證",
            "培育",
            "化石入藏",
            "重建完成",
            "線索中斷",
            "培育中止",
          ]
        : ["救援"]
    ).includes(c.phase)
  )
    return false;
  if (!Object.hasOwn(projects, c.phase)) return c.due === undefined;
  const job = projects[c.phase as Task];
  return (
    c.due !== undefined &&
    count(c.due) &&
    c.due > w.time &&
    c.due - w.time <= job.ticks &&
    (!c.careful || chance(c.phase as Task, false) < 100)
  );
}
