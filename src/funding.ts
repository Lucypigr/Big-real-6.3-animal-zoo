import { underwrite } from "./sandboxCash.ts";
import { dayTicks, openLedger } from "./finance.ts";
import { stars } from "./reviews.ts";
import type { World } from "./world.ts";

export const tenders = {
  園務評鑑: {
    partner: "霧溪旅遊協會",
    cost: 45,
    income: 190,
    goal: 8,
    description: "新入園、看過動物、離園評價至少四星",
  },
  科普調查: {
    partner: "河谷生態所",
    cost: 65,
    income: 245,
    goal: 6,
    description: "新入園、參與解說或兩站結業且至少四星",
  },
  救護安置: {
    partner: "林野救護網",
    cost: 55,
    income: 300,
    goal: 1,
    description: "新完成放歸或保護區交接",
  },
} as const;
export type Tender = keyof typeof tenders;
export const choices = Object.keys(tenders) as Tender[];
export const sampleGoal = 45;
export const boxPrice = 55;
const historyLength = 10;
type Auditor = {
  kind: Tender;
  start: number;
  good: number;
  count: number;
  baseline: number;
};
type Tally = { submitted: number; paid: number };
export type Funding = {
  version: 1;
  current?: Auditor;
  history: Auditor[];
  totals: Record<Tender, Tally>;
  box?: 0 | 3 | 8;
  small: number;
  major: number;
  donations: number;
  management: number;
  grants: number;
  outreach: number;
};
const empty = () => ({ submitted: 0, paid: 0 });
function setup(w: World) {
  openLedger(w);
  return (w.funding ??= {
    version: 1,
    history: [],
    totals: { 園務評鑑: empty(), 科普調查: empty(), 救護安置: empty() },
    small: 0,
    major: 0,
    donations: 0,
    management: 0,
    grants: 0,
    outreach: 0,
  } as Funding);
}
export function supportIncome(w: World) {
  const f = w.funding;
  return f ? f.grants + f.donations + f.management : 0;
}
function charge(w: World, n: number) {
  w.cash -= n;
  w.spent += n;
  w.funding!.outreach += n;
  underwrite(w,n);
}
export function box(w: World, amount: 0 | 3 | 8) {
  if (![0, 3, 8].includes(amount)) return "找不到捐款方式";
  if (w.funding?.box === undefined) {
    if (!amount) return "尚未設置捐款箱";
    if (w.cash < boxPrice) return "設置費不足";
    setup(w);
    charge(w, boxPrice);
  }
  w.funding!.box = amount;
  return "";
}
function proof(w: World, t: Tender) {
  if (t === "園務評鑑") return w.views;
  return (
    (w.institute?.cases.reduce(
      (n, c) => n + (t === "救護安置" ? c.restored : c.lessons),
      0,
    ) ?? 0) + (t === "科普調查" ? (w.institute?.course?.completed ?? 0) : 0)
  );
}
export function eligible(w: World, t: Tender) {
  if (!choices.includes(t)) return "查無此合約";
  if (w.funding?.current) return "每園限一份進行中合約";
  if (!w.animals.length) return "請先引進動物";
  if (w.watch?.incident) return "請先解除警報";
  if (t !== "救護安置" && (!w.open || !w.land.some((c) => c.type === "觀景臺")))
    return "請先建觀景臺並開園";
  if (t !== "園務評鑑" && !w.institute) return "請先到圖鑑與研究設置研究站";
  if (
    t === "科普調查" &&
    ((!w.institute?.exhibition && !w.institute?.course?.active && !(w.docent?.duty && w.docent.books)) ||
      w.institute!.materials < 2)
  )
    return "請先開設解說、現場導覽或兩站觀察課並備妥 2 份耗材";
  if (t === "救護安置" && w.institute?.current)
    return "請先結束既有委託，簽約後再開始救護";
  if (w.cash < tenders[t].cost) return "準備費不足";
  return "";
}
export function sign(w: World, t: Tender) {
  const reason = eligible(w, t);
  if (reason) return reason;
  const f = setup(w);
  charge(w, tenders[t].cost);
  if (t === "科普調查") w.institute!.materials -= 2;
  f.current = {
    kind: t,
    start: w.time,
    good: 0,
    count: 0,
    baseline: proof(w, t),
  };
  f.totals[t].submitted++;
  return "";
}
// Invoked once when the visitor physically reaches the exit. Fares, food,
// gifts and transport have already been taken from this visitor's budget.
export function departure(w: World, g: World["guests"][number]) {
  const v = g.visit,
    f = w.funding;
  if (!v || !f || !v.views || v.evacuated || stars(v) < 4) return;
  const a = f.current;
  if (
    a &&
    v.entered > a.start &&
    (a.kind === "園務評鑑" || (a.kind === "科普調查" && v.learned))
  )
    a.count++;
  const amount = f.box;
  if (
    !amount ||
    g.budget < amount ||
    v.donation ||
    (amount === 8 && (!v.learned || stars(v) !== 5))
  )
    return;
  g.budget -= amount;
  v.donation = amount;
  if (amount === 8) f.major++;
  else f.small++;
  w.cash += amount;
  f.donations += amount;
}
export function careFault(w: World) {
  if (w.watch?.incident) return "正在疏散";
  if (!w.animals.length) return "缺少動物";
  const patient = w.animals.find(
    (a) => a.health < 90 || a.thirst > 85 || a.hunger > 85,
  );
  if (!patient) return "";
  return (
    patient.species +
    " #" +
    patient.id +
    " · " +
    (patient.health < 90
      ? "健康偏低"
      : patient.thirst > 85
        ? "口渴過高"
        : "飢餓過高")
  );
}
export function earned(a: Auditor) {
  const d = tenders[a.kind];
  return a.good >= sampleGoal && a.count >= d.goal ? d.income : 0;
}
// Each contract has sixty samples relative to its own signing tick.
// Payment is made before loan collection and cannot be claimed a second time.
export function fundingTick(w: World) {
  const f = w.funding!,
    a = f.current;
  if (!a) return;
  const elapsed = w.time - a.start;
  if (a.kind === "救護安置") a.count = proof(w, a.kind) - a.baseline;
  if (elapsed % 10 === 0 && !careFault(w)) a.good++;
  if (elapsed !== dayTicks) return;
  const payout = earned(a);
  if (payout) {
    f.totals[a.kind].paid++;
    if (a.kind === "科普調查") f.grants += payout;
    else f.management += payout;
    w.cash += payout;
  }
  f.history.push(a);
  if (f.history.length > historyLength) f.history.shift();
  delete f.current;
}
export function settlement(w: World) {
  const a = w.funding?.history.at(-1);
  if (a && a.start + dayTicks === w.time)
    return (
      a.kind + (earned(a) ? " 入帳 $" + earned(a) : " 未達標 · 可重新簽約")
    );
}
const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
export function validFunding(w: World) {
  const f = w.funding;
  if (w.guests.some((g) => g.visit?.donation !== undefined)) return false;
  if (f === undefined) return w.reviews.every((r) => r.donation === undefined);
  if (
    !f ||
    f.version !== 1 ||
    !w.finance ||
    !f.totals ||
    !Array.isArray(f.history) ||
    f.history.length > historyLength ||
    ![f.outreach, f.grants, f.management, f.donations, f.small, f.major].every(
      nat,
    ) ||
    (f.box !== undefined && ![0, 3, 8].includes(f.box)) ||
    (f.box === undefined && f.donations !== 0) ||
    f.small * 3 + f.major * 8 !== f.donations ||
    f.small + f.major > w.views ||
    25 * (f.small + f.major) > w.tickets ||
    f.small < w.reviews.filter((v) => v.donation === 3).length ||
    f.major < w.reviews.filter((v) => v.donation === 8).length
  )
    return false;
  let previous = w.finance.opened;
  const valid = (a: Auditor, settled: boolean) => {
    if (
      !a ||
      !choices.includes(a.kind) ||
      ![a.count, a.good, a.start, a.baseline].every(nat) ||
      a.start < previous ||
      a.start > w.time ||
      a.baseline + a.count > proof(w, a.kind) ||
      (a.kind !== "園務評鑑" && !w.institute)
    )
      return false;
    const dt = w.time - a.start;
    if (
      dt >= dayTicks !== settled ||
      a.good > Math.floor(Math.min(dt, dayTicks) / 10)
    )
      return false;
    previous = a.start + dayTicks;
    return true;
  };
  if (
    !f.history.every((a) => valid(a, true)) ||
    (f.current !== undefined && !valid(f.current, false))
  )
    return false;
  let finished = 0,
    outreach = f.box === undefined ? 0 : boxPrice,
    grants = 0,
    management = 0;
  for (const t of choices) {
    const score = f.totals[t],
      d = tenders[t];
    if (!score || !nat(score.paid) || !nat(score.submitted)) return false;
    const completed = score.submitted - Number(f.current?.kind === t);
    const recent = f.history.filter((a) => a.kind === t);
    const wins = recent.filter(earned).length;
    if (
      completed < recent.length ||
      score.paid < wins ||
      score.paid - wins > completed - recent.length ||
      score.paid * d.goal > proof(w, t)
    )
      return false;
    finished += completed;
    outreach += score.submitted * d.cost;
    if (t === "科普調查") grants += d.income * score.paid;
    else management += d.income * score.paid;
  }
  return (
    f.history.length === Math.min(finished, historyLength) &&
    (finished <= historyLength ||
      (finished - historyLength) * dayTicks <=
        f.history[0].start - w.finance.opened) &&
    f.grants === grants &&
    f.management === management &&
    f.outreach === outreach &&
    outreach > 0 &&
    outreach <= w.spent
  );
}
