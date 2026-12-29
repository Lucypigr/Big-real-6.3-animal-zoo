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
};
type Entry = {
  since: number;
  shift: Shift;
  worked: number;
  off: number;
  fatigue: number;
  rest: number;
  on: boolean;
  closing: boolean;
  base: number;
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
    case "房務員":
      return !!w.inns && Object.values(w.inns.sites).some(s=>s.open);
    case "售貨員":
      return !!w.retail?.sites.some((p) => w.land[p].gift?.open);
  }
}
function finishing(w: World, r: Role) {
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
            : w.docent?.staff;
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
// The last three jobs already have accumulated paid-time counters. Keep their
// partial pay intervals intact, including aggregate clerk hours across tills.
function meter(w: World, r: Role) {
  switch (r) {
    case "清潔員":
      return w.cleaning?.staff?.hours ?? 0;
    case "導覽員":
      return w.docent?.hours ?? 0;
    case "房務員":
      return w.inns?.hours ?? 0;
    case "售貨員":
      return w.retail?.hours ?? 0;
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
export function pauseShift(w: World, r: Role) {
  const e = w.shifts?.[r];
  if (!e) return "請先選擇班次";
  if (e.rest) return "已排休息";
  e.rest = 60;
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
export function clock(w: World) {
  for (const r of roles) {
    const e = w.shifts![r];
    if (!e) continue;
    if (e.fatigue >= 300 && !e.rest) e.rest = 60;
    const scheduled =
      e.shift === "全天" ||
      e.shift === ((w.time - 1) % 600 < 300 ? "早班" : "晚班");
    const rescue = r === "保全" && !!w.watch?.incident;
    const ready = rescue || (scheduled && !e.rest && enabled(w, r));
    e.closing = !ready && finishing(w, r);
    e.on = ready || e.closing;
    if (!e.on) {
      e.off++;
      e.fatigue = Math.max(0, e.fatigue - (e.rest ? 5 : 2));
      if (e.rest && !--e.rest) e.fatigue = 0;
      continue;
    }
    e.worked++;
    e.fatigue = Math.min(300, e.fatigue + 1);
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
  if (r === "保全" && w.watch?.incident) return "警報召回";
  if (e.closing) return "收班返程";
  if (e.rest) return "排休 " + Math.ceil(e.rest / 10) + " 秒";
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
    const counter = meter(w, r);
    if (
      counter === undefined
        ? e.base !== e.since % 100
        : counter < e.base ||
          counter - e.base < e.worked ||
          (r !== "售貨員" && r !== "房務員" && counter - e.base !== e.worked)
    )
      return false;
    const pay = paidSince(w, r);
    if (r === "獸醫") {
      if (pay > w.finance.totals.vet) return false;
    } else if (r === "保全") {
      if (pay > w.finance.totals.safety) return false;
    } else wages += pay;
  }
  return wages <= w.finance.totals.wages;
}
