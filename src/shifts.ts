import { gate, type World } from "./world.ts";
import { openLedger, allocate } from "./finance.ts";
import { shifts } from "./personnel.ts";

export const roles = [
  "補給員",
  "保全",
  "獸醫",
  "清潔員",
  "導覽員",
  "售貨員",
  "房務員",
  "果攤員",
] as const;
export type Role = (typeof roles)[number];
type Shift = (typeof shifts)[number];
export const rates = {
  補給員: 20,
  保全: 8,
  獸醫: 16,
  清潔員: 12,
  導覽員: 14,
  售貨員: 8,
  房務員: 4,
  果攤員: 4,
};
type Morale = { start: number; points: number; recovering: boolean; awards: number; last: number };
type FieldTraining = { start: number; baseline: number; taskAt?: number };
type Reserve = {
  siteTicks?: number;
  training?: FieldTraining;
  morale?: Morale;
  since: number;
  enabled: boolean;
  active: boolean;
  worked: number;
  fatigue: number;
  rest: number;
  completed: number;
};
type Entry = {
  training?: FieldTraining;
  reserve?: Reserve;
  since: number;
  shift: Shift;
  worked: number;
  off: number;
  fatigue: number;
  rest: number;
  on: boolean;
  closing: boolean;
  base: number;
  morale?: Morale;
};
export type Schedule = Partial<Record<Role, Entry>>;
export function hired(w: World, r: Role) {
  switch (r) {
    case "補給員":
      return w.staff;
    case "保全":
      return !!w.watch;
    case "獸醫":
      return !!w.vet;
    case "清潔員":
      return !!w.cleaning?.staff;
    case "導覽員":
      return !!w.docent;
    case "果攤員": return !!w.amenities?.vendor;
    case "房務員":
      return !!w.inns && Object.keys(w.inns.sites).length>0;
    case "售貨員":
      return !!w.retail?.sites.some((p) => w.land[p].gift?.hired);
  }
}
function enabled(w: World, r: Role) {
  switch (r) {
    case "補給員":
      return w.staff;
    case "保全":
      return !!w.watch;
    case "獸醫":
      return !!w.vet?.duty;
    case "清潔員":
      return !!w.cleaning?.staff?.duty;
    case "導覽員":
      return !!w.docent?.duty && !!w.docent.books && !w.watch?.incident;
    case "果攤員": {
      const site=w.amenities?.vendor?.site;
      return site!==undefined && !!w.amenities?.sites[site]?.open && !w.watch?.incident;
    }
    case "房務員":
      return !!w.inns && Object.values(w.inns.sites).some(s=>s.open);
    case "售貨員":
      return !!w.retail?.sites.some((p) => w.land[p].gift?.open);
  }
}
function finishing(w: World, r: Role) {
  if(r==="補給員" && w.depot?.relay)return true;
  if (r === "房務員") return w.guests.some(g=>g.outing?.room);
  if (r === "售貨員")
    return w.guests.some((g) => g.phase === 1 && w.land[g.goal]?.gift?.open);
  const k =
    r === "補給員"
      ? w.keeper
      : r === "獸醫"
        ? w.vet?.staff
        : r === "保全"
          ? w.watch?.officer
          : r === "清潔員"
            ? w.cleaning?.staff
            : r==="果攤員" ? w.amenities?.vendor?.staff : w.docent?.staff;
  return (
    !!k &&
    (k.p !== gate ||
      k.t > 0 ||
      k.job !== null ||
      (r === "獸醫" && w.vet?.target !== undefined) ||
      (r === "清潔員" &&
        !!(w.cleaning?.staff?.loose || w.cleaning?.staff?.sorted)))
  );
}
// Some jobs already have accumulated paid-time counters. Keep their
// partial pay intervals intact, including aggregate clerk hours across tills.
function meter(w: World, r: Role) {
  switch (r) {
    case "果攤員": return w.amenities?.vendor?.hours ?? 0;
    case "清潔員":
      return w.cleaning?.staff?.hours ?? 0;
    case "導覽員":
      return w.docent?.hours ?? 0;
    case "房務員":
      return (w.inns?.hours ?? 0) - (w.shifts?.房務員?.reserve?.siteTicks ?? 0);
    case "售貨員":
      return (w.retail?.hours ?? 0) - (w.shifts?.售貨員?.reserve?.siteTicks ?? 0);
    default:
      return undefined;
  }
}
export function setShift(w: World, r: Role, shift: Shift) {
  if (!roles.includes(r) || !hired(w, r)) return "請先聘任";
  if (!shifts.includes(shift)) return "無此班次";
  openLedger(w);
  const records = (w.shifts ??= {});
  const e = (records[r] ??= {
    since: w.time,
    shift,
    worked: 0,
    off: 0,
    fatigue: 0,
    rest: 0,
    on: enabled(w, r),
    closing: false,
    base: meter(w, r) ?? w.time % 100,
  });
  e.shift = shift;
  return "";
}
function worker(w: World, r: Role, reserve: boolean) {
  const entry = w.shifts?.[r];
  return reserve ? entry?.reserve : entry;
}
export function pauseShift(w: World, r: Role, reserve = false) {
  const e = worker(w,r,reserve);
  if (!e) return "請先選擇班次";
  if (e.rest) return "已排休息";
  e.rest = 60;
  return "";
}
// Four points per displayed percent, so rest and overtime accumulate exactly.
export function supportTeam(w: World, r: Role, reserve = false) {
  const e = worker(w,r,reserve);
  if (!e || !hired(w, r)) return "請先聘任並排班";
  if (e.morale) return "已啟用士氣";
  e.morale = { start: w.time, points: 320, recovering: false, awards: 0, last: -1 };
  return "";
}
export const bonusCost = 20;
export function rewardTeam(w: World, r: Role, reserve = false) {
  const m = worker(w,r,reserve)?.morale;
  if (!m || !hired(w, r)) return "請先聘任並啟用士氣";
  if (m.last >= 0 && w.time - m.last < 600) return "每 60 秒限發一次";
  if (m.points >= 400) return "士氣已滿";
  if (w.cash < bonusCost) return "資金不足";
  w.cash -= bonusCost;
  w.spent += bonusCost;
  allocate(w, "wages", bonusCost);
  m.last = w.time;
  m.awards++;
  m.points = Math.min(400, m.points + 80);
  if (m.points >= 240) m.recovering = false;
  return "";
}
export const onShift = (w: World, r: Role) => w.shifts?.[r]?.on ?? true;
export const closing = (w: World, r: Role) => w.shifts?.[r]?.closing ?? false;
export function paidSince(w: World, r: Role) {
  const e = w.shifts?.[r];
  return e
    ? rates[r] *
        (Math.floor((meter(w, r) ?? e.worked + e.base) / 100) -
          Math.floor(e.base / 100))
    : 0;
}
export const standbyFee = 90;
export const supportsReserve = (r: Role) => roles.includes(r);
export const siteTeam = (r: Role) => r === "售貨員" || r === "房務員";
// One attendance tick can cover several counters. Keep the aggregate meter
// for service validation and debit only the team that worked each counter.
export function sitePayDue(w: World, r: "售貨員" | "房務員", total: number) {
  const b = w.shifts?.[r]?.reserve;
  if (b?.active) return ++b.siteTicks! % 100 === 0;
  return (total - (b?.siteTicks ?? 0)) % 100 === 0;
}
export function siteWages(w: World, r: "售貨員" | "房務員") {
  return Math.floor(meter(w, r)! / 100) * rates[r] + reservePay(w,r);
}
export function toggleReserve(w: World, r: Role) {
  if (!supportsReserve(r)) return "此職務沒有替班員";
  const e = w.shifts?.[r];
  if (!e || !hired(w, r)) return "請先聘任並排班";
  if (e.reserve) {
    e.reserve.enabled = !e.reserve.enabled;
    return "";
  }
  if (w.cash < standbyFee) return "招募資金不足";
  w.cash -= standbyFee;
  w.spent += standbyFee;
  allocate(w, "wages", standbyFee);
  e.reserve = {...(siteTeam(r) ? {siteTicks:0} : {}),since:w.time, enabled:true, active:false, worked:0, fatigue:0, rest:0, completed:0};
  return "";
}
export function reservePay(w: World, r: Role) {
  const b = w.shifts?.[r]?.reserve;
  return Math.floor((b?.siteTicks ?? b?.worked ?? 0) / 100) * rates[r];
}
export const fieldFee = 80;
const fieldHours = 100;
export function enrollField(w: World, r: Role, reserve = false) {
  if (!supportsReserve(r)) return "此職務無外勤課";
  const person = worker(w, r, reserve);
  if (!person || !hired(w, r)) return "請先聘任並排班";
  if (person.training) return "已報名";
  if (w.cash < fieldFee) return "資金不足";
  w.cash -= fieldFee;
  w.spent += fieldFee;
  allocate(w, "wages", fieldFee);
  person.training = { start: w.time, baseline: person.worked };
  return "";
}
export function creditFieldTask(w: World, r: Role) {
  const e = w.shifts?.[r];
  if (!e?.on) return;
  const person = e.reserve?.active ? e.reserve : e;
  if (e.reserve?.active) e.reserve.completed++;
  if (person.training) person.training.taskAt ??= person.worked;
}
// The first completed job and the attendance requirement may arrive in either order.
function qualifiedAt(t: FieldTraining) {
  return Math.max(t.baseline + fieldHours, t.taskAt ?? Infinity);
}
export function trainingStatus(person: Entry | Reserve) {
  const t = person.training;
  if (!t) return "";
  if (person.worked >= qualifiedAt(t)) return "耐力結訓 · 疲勞減緩 20%";
  return "耐力 " + Math.min(fieldHours, person.worked - t.baseline) / 10 +
    "/10 秒 · " + (t.taskAt ? "實務完成" : "待完成一單");
}
function workTick(person: Entry | Reserve) {
  person.worked++;
  const t = person.training;
  const since = t ? person.worked - qualifiedAt(t) : 0;
  if (since > 0 && since % 5 === 0) return;
  person.fatigue = Math.min(300, person.fatigue + 1);
}
// Sample fatigue before adding this tick for either worker. A relief
// worker finishing a route is still working, even with a rest queued.
function moraleTick(person: Entry | Reserve, active: boolean, closing: boolean) {
  const m = person.morale;
  if (!m) return;
  if (active) {
    if (closing || person.fatigue >= 240) m.points = Math.max(0, m.points - 2);
    if (m.points < 160) m.recovering = true;
  } else {
    m.points = Math.min(400, m.points + (person.rest ? 1 : 2));
    if (m.points >= 240) m.recovering = false;
  }
}
// Only one person can own the route. Never transfer the equipment or the
// payroll clock mid-trip, even when the primary becomes available again.
function rotate(w: World, r: Role, e: Entry, b: Reserve, ready: boolean) {
  if (b.fatigue >= 300 && !b.rest) b.rest = 60;
  const away = finishing(w, r);
  // An alarm recalls the primary only if the reserve wasn't already on duty.
  // Hold ownership even at the gate while awaiting dispatch or evacuation.
  const alarm = r === "保全" && !!w.watch?.incident;
  const available = alarm ? b.active : !ready && b.enabled && !b.rest && !b.morale?.recovering && e.shift !== "停班" &&
    enabled(w, r) && !(r === "補給員" && w.skills?.補給員?.remaining);
  if (!away) b.active = available;
  moraleTick(b, b.active, !available);
  if (!b.active) {
    b.fatigue = Math.max(0,b.fatigue - (b.rest ? 5 : 2));
    if (b.rest && !--b.rest) b.fatigue = 0;
    return;
  }
  e.on = true;
  e.closing = !available;
  workTick(b);
  if (!siteTeam(r) && b.worked % 100 === 0) {
    const amount = rates[r];
    w.cash -= amount;
    w.spent += amount;
    allocate(w, r === "獸醫" ? "vet" : r === "保全" ? "safety" : "wages", amount);
  }
}
export function clock(w: World) {
  for (const r of roles) {
    const e = w.shifts![r];
    if (!e) continue;
    if (e.fatigue >= 300 && !e.rest) e.rest = 60;
    const scheduled =
      e.shift === "全天" ||
      e.shift === ((w.time - 1) % 600 < 300 ? "早班" : "晚班");
    const rescue = r === "保全" && !!w.watch?.incident;
    const m = e.morale;
    const ready = rescue || (scheduled && !e.rest && !m?.recovering && enabled(w, r));
    e.closing = !ready && finishing(w, r);
    e.on = ready || e.closing;
    if (e.reserve) rotate(w, r, e, e.reserve, ready);
    const primary = e.on && !e.reserve?.active;
    moraleTick(e, primary, e.closing);
    if (!primary) {
      e.off++;
      e.fatigue = Math.max(0, e.fatigue - (e.rest ? 5 : 2));
      if (e.rest && !--e.rest) e.fatigue = 0;
      continue;
    }
    workTick(e);
    if (meter(w, r) === undefined && (e.worked + e.base) % 100 === 0) {
      const pay = rates[r];
      w.cash -= pay;
      w.spent += pay;
      allocate(
        w,
        r === "獸醫" ? "vet" : r === "保全" ? "safety" : "wages",
        pay,
      );
    }
  }
}
export function shiftStatus(w: World, r: Role) {
  const e = w.shifts?.[r];
  if (!e) return "沿用原班";
  if (r === "保全" && w.watch?.incident) return e.reserve?.active ? "替班救援中" : "警報召回";
  if (r === "清潔員" && e.closing && !finishing(w,r)) return e.reserve?.active ? "替班交接" : "正班交接";
  if (siteTeam(r) && e.closing) return (e.reserve?.active ? "替班" : "正班") + (r==="房務員"?"等待退房":"收銀中");
  if (e.reserve?.active) return e.closing ? "替班返程" : "替班值勤";
  if (e.closing) return "收班返程";
  if (e.rest) return "排休 " + Math.ceil(e.rest / 10) + " 秒";
  if (e.morale?.recovering) return "士氣恢復中";
  if (!e.on && e.shift !== "停班" && e.reserve?.enabled && e.reserve.morale?.recovering)
    return "替班士氣恢復中";
  if (!enabled(w, r)) return "未啟用勤務";
  if (e.since === w.time) return "待排班";
  return e.on ? "值勤" : "下班";
}
export function validShifts(w: World) {
  const m = w.shifts;
  if (m === undefined) return true;
  if (
    !m ||
    typeof m !== "object" ||
    Array.isArray(m) ||
    !w.finance ||
    !Object.keys(m).length ||
    Object.keys(m).some((r) => !roles.includes(r as Role))
  )
    return false;
  let wages = 0;
  for (const r of roles) {
    const e = m[r];
    if (e === undefined) continue;
    if (
      !e ||
      !shifts.includes(e.shift) ||
      ![e.since, e.worked, e.off, e.fatigue, e.rest, e.base].every(
        (v) => Number.isSafeInteger(v) && v >= 0,
      ) ||
      e.since < w.finance.opened ||
      e.since + e.worked + e.off !== w.time ||
      e.fatigue > Math.min(300, e.worked) ||
      e.rest > 60 ||
      typeof e.on !== "boolean" ||
      typeof e.closing !== "boolean" ||
      (e.closing && !e.on) ||
      (r !== "補給員" && r !== "售貨員" && r !== "房務員" && !hired(w, r)) ||
      (r === "房務員" && !w.inns?.builds) ||
      (r === "售貨員" && !w.retail?.hires)
    )
      return false;
    for (const person of [e, e.reserve]) {
      const t = person?.training;
      if (person && t !== undefined) {
        if (!t || Array.isArray(t) || !supportsReserve(r) ||
            !Number.isSafeInteger(t.start) || !Number.isSafeInteger(t.baseline) ||
            t.baseline < 0 || t.baseline > person.worked ||
            t.start < person.since + t.baseline ||
            t.start + person.worked - t.baseline > w.time ||
            (t.taskAt !== undefined && (!Number.isSafeInteger(t.taskAt) ||
              t.taskAt <= t.baseline || t.taskAt > person.worked ||
              (person === e.reserve && !e.reserve.completed)))) return false;
        wages += fieldFee;
      }
      const team = person?.morale;
      if (!person || team === undefined) continue;
      if (!team || Array.isArray(team) ||
          ![team.start, team.points, team.awards, team.last].every(Number.isSafeInteger) ||
          team.start < person.since || team.start > w.time ||
          team.points < 0 || team.points > 400 ||
          typeof team.recovering !== "boolean" ||
          (team.recovering ? team.points >= 240 : team.points < 160) ||
          team.awards < 0 || team.last > w.time ||
          (team.awards === 0 ? team.last !== -1 :
            team.last < team.start + (team.awards - 1) * 600)) return false;
      wages += team.awards * bonusCost;
    }
    const counter = meter(w, r);
    if (
      counter === undefined
        ? e.base !== e.since % 100
        : counter < e.base ||
          counter - e.base < e.worked ||
          (r !== "售貨員" && r !== "房務員" && counter - e.base !== e.worked)
    )
      return false;
    const b = e.reserve;
    if (b !== undefined) {
      if (!b || Array.isArray(b) || !supportsReserve(r) ||
          typeof b.enabled !== "boolean" || typeof b.active !== "boolean" ||
          ![b.since,b.worked,b.completed,b.fatigue,b.rest].every(n=>Number.isSafeInteger(n)&&n>=0) ||
          b.since < e.since || b.since + b.worked > w.time || b.worked > e.off ||
          b.fatigue > Math.min(300,b.worked) || b.rest > 60 ||
          (b.active && (!b.worked || !e.on)) ||
          (siteTeam(r) ? !Number.isSafeInteger(b.siteTicks) ||
            b.siteTicks! < b.worked || b.siteTicks! > b.worked * (r === "售貨員" ? w.retail!.hires : w.inns!.builds) ||
            meter(w,r)! < e.base + e.worked ||
            (r === "售貨員" ? b.completed > w.retail!.cards + w.retail!.carvings :
              b.completed * 18 > w.inns!.income)
            : b.siteTicks !== undefined) ||
          // A vendor can arrive for the last tick of a self-service order.
          (siteTeam(r) ? b.completed > b.siteTicks! : b.completed * (r === "補給員" ? 5 : r === "清潔員" ? 10 : r === "獸醫" ? 20 : 1) > b.worked) ||
          (r === "保全" && (!w.watch || b.completed > w.watch.rounds + w.watch.drills + w.watch.accidents)) ||
          (r === "清潔員" && b.completed > (w.cleaning?.trips ?? 0)) ||
          (r === "獸醫" && b.completed > (w.vet?.checks ?? 0))) return false;
      wages += standbyFee;
    }
    const pay = paidSince(w, r) + reservePay(w, r);
    if (r === "獸醫") {
      if (pay > w.finance.totals.vet) return false;
    } else if (r === "保全") {
      if (pay > w.finance.totals.safety) return false;
    } else wages += pay;
  }
  return wages <= w.finance.totals.wages;
}
