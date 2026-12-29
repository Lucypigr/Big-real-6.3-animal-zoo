import { emptyRegister, registerRows, registerPage, consistent, type Register } from "./register.ts";
import { adFee } from "./marketing.ts";
import { underwrite, cashSupport } from "./sandboxCash.ts";
import { supportIncome } from "./funding.ts";
import type { World } from "./world.ts";

// Accounting follows the park clock, independently of playback speed or wall time.
export const dayTicks = 600;
export const terms = [600, 1800, 3600] as const;
export const supplyReserve = 70;
export const relief = 600;
type Loan = { amount: number; balance: number; due: number; extended: boolean };
type Costs =
  | "disaster"
  | "vet"
  | "safety"
  | "transport"
  | "utilities"
  | "research"
  | "construction"
  | "animals"
  | "care"
  | "supplies"
  | "wages"
  | "maintenance";
const counters = () => ({
  disaster: 0,
  vet: 0,
  safety: 0,
  transport: 0,
  sent: 0,
  received: 0,
  utilities: 0,
  research: 0,
  construction: 0,
  animals: 0,
  care: 0,
  supplies: 0,
  wages: 0,
  maintenance: 0,
  draws: 0,
  repayments: 0,
  interest: 0,
  cups: {} as Record<number, number>,
  deliveries: {} as Record<number, number>,
});
type Counters = ReturnType<typeof counters>;
type Snapshot = Counters & {
  register?: Register;
  tick: number;
  fares: number;
  cable: number;
  salvage: number;
  tickets: number;
  sales: number;
  gifts?: number;
  education?: number;
  rooms?: number;
  amenities?: number;
  marketing?: number;
  float?: number;
  sponsored?: number;
  management?: number;
  grants?: number;
  donations?: number;
  outreach?: number;
  spent: number;
};
export type Finance = {
  register?: Register;
  version: 1;
  opened: number;
  totals: Counters;
  days: Snapshot[];
  months: Snapshot[];
  loan?: Loan;
};
function snapshot(w: World, totals: Counters, register=w.finance?.register): Snapshot {
  return {
    ...totals,
    ...(register ? {register:structuredClone(register)} : {}),
    cups: { ...totals.cups },
    deliveries: { ...totals.deliveries },
    tick: w.time,
    fares: (w.transport?.income ?? 0) + (w.boat?.income ?? 0),
    cable: (w.cable?.income ?? 0)+(w.balloon?.income ?? 0),
    salvage: w.salvage ?? 0,
    tickets: w.tickets,
    sales: w.sales,
    ...(w.expedition?.backing ? { float: w.expedition.backing.float, sponsored: w.expedition.backing.paid } : {}),
    ...(w.funding ? {
      management: w.funding.management,
      grants: w.funding.grants,
      donations: w.funding.donations,
      outreach: w.funding.outreach,
    } : {}),
    ...(w.campaign ? { marketing:w.campaign.cost } : {}),
    ...(w.inns ? { rooms:w.inns.income } : {}),
    ...(w.amenities?{amenities:w.amenities.income}:{}),
    ...(w.docent ? { education:w.docent.income } : {}),
    ...(w.retail ? {gifts:w.retail.income} : {}),
    spent: w.spent,
  };
}

export function openLedger(w: World) {
  if (w.finance) return w.finance;
  // Old parks only have aggregate counters. Do not invent historic transactions.
  const totals = counters();
  const register=emptyRegister(w.time);
  const first = snapshot(w, totals, register);
  return (w.finance = {
    version: 1,
    register,
    opened: w.time,
    totals,
    days: [first],
    months: [first],
  } as Finance);
}
export function allocate(w: World, kind: Costs, amount: number, p?: number) {
  const t = w.finance?.totals;
  if (!t) return;
  t[kind] += amount;
  underwrite(w, amount);
  if (kind === "supplies" && p !== undefined)
    t.deliveries[p] = (t.deliveries[p] ?? 0) + amount;
}
export function recordTea(w: World, p: number, amount: number) {
  const t = w.finance?.totals;
  if (t) t.cups[p] = (t.cups[p] ?? 0) + amount;
}
export function borrow(w: World, amount: number) {
  if (w.finance?.loan) return "尚有未清貸款";
  if (!terms.some((t) => t === amount)) return "無此貸款方案";
  const f = openLedger(w);
  f.loan = { amount, balance: amount, due: w.time + dayTicks, extended: false };
  w.cash += amount;
  f.totals.draws += amount;
  return "";
}
export function emergency(w: World) {
  const f = w.finance;
  if (!f?.loan || f.loan.extended || w.cash >= supplyReserve)
    return "每筆貸款僅可在資金低於 $70 時追加一次";
  f.loan.extended = true;
  f.loan.balance += relief;
  w.cash += relief;
  f.totals.draws += relief;
  return "";
}
export function installment(loan: Loan, all = false) {
  const principal = all
    ? loan.balance
    : Math.min(loan.balance, loan.amount / 6);
  const interest = loan.balance / 50;
  return { principal, interest, total: principal + interest };
}
export function repay(w: World, all = false) {
  const f = w.finance,
    l = f?.loan;
  if (!f || !l) return "沒有未清貸款";
  const { principal, interest, total } = installment(l, all);
  if (w.cash < total) return "還款還差 $" + (total - w.cash);
  w.cash -= total;
  w.spent += interest;
  f.totals.interest += interest;
  underwrite(w, interest);
  f.totals.repayments += principal;
  l.balance -= principal;
  if (!l.balance) delete f.loan;
  else l.due = Math.max(w.time, l.due) + dayTicks;
  return "";
}
// Run before incrementing time. Tick 600 closes day 1, then tick 601 starts day 2.
export function rollLedger(w: World) {
  const f = w.finance;
  if (!f || w.time === 0 || w.time % dayTicks || w.time === f.opened) return;
  const start = snapshot(w, f.totals);
  f.days.push(start);
  if (f.days.length > 30) f.days.shift();
  if (w.time % (30 * dayTicks) === 0) {
    f.months.push(start);
    if (f.months.length > 12) f.months.shift();
  }
}
// Retry from actual cash after admissions and deliveries. No compound penalty in distress.
export function collectDue(w: World) {
  const l = w.finance?.loan;
  if (l && w.time >= l.due && w.cash >= installment(l).total + supplyReserve)
    repay(w);
}
export function statement(w: World, monthly = false, ago = 0) {
  const f = w.finance;
  if (!f) return;
  const history = monthly ? f.months : f.days;
  const i = history.length - 1 - ago;
  const from = history[i];
  if (!from) return;
  const to = history[i + 1] ?? snapshot(w, f.totals);
  const delta = (key: Exclude<keyof Snapshot, "cups" | "deliveries" | "register">) =>
    (to[key] ?? 0) - (from[key] ?? 0);
  const spent = delta("spent");
  const income =
    delta("tickets") +
    delta("sales") +
    delta("gifts") +
    delta("rooms") +
    delta("amenities") +
    delta("education") +
    delta("management") +
    delta("grants") +
    delta("donations") +
    delta("fares") +
    delta("salvage") +
    delta("cable");
  const opening =
    w.cash -
    (cashSupport(w) - (from.float ?? 0) - (from.sponsored ?? 0)) -
    ((w.transport?.income ?? 0) + (w.boat?.income ?? 0) - from.fares) -
    ((w.cable?.income ?? 0)+(w.balloon?.income ?? 0) - from.cable) -
    ((w.salvage ?? 0) - from.salvage) -
    (f.totals.received - from.received) +
    (f.totals.sent - from.sent) -
    (w.tickets - from.tickets) -
    (supportIncome(w) - (from.management ?? 0) - (from.grants ?? 0) - (from.donations ?? 0)) -
    ((w.retail?.income ?? 0) - (from.gifts ?? 0)) -
    ((w.inns?.income ?? 0) - (from.rooms ?? 0)) -
    ((w.amenities?.income ?? 0) - (from.amenities ?? 0)) -
    ((w.docent?.income ?? 0) - (from.education ?? 0)) -
    (w.sales - from.sales) +
    (w.spent - from.spent) -
    (f.totals.draws - from.draws) +
    (f.totals.repayments - from.repayments);
  const net = income - spent;
  const change =
    net +
    delta("sponsored") +
    delta("float") +
    delta("received") -
    delta("sent") +
    delta("draws") -
    delta("repayments");
  const unclassified =
    spent -
    delta("marketing") -
    delta("outreach") -
    delta("disaster") -
    delta("vet") -
    delta("safety") -
    delta("transport") -
    delta("utilities") -
    delta("research") -
    delta("construction") -
    delta("animals") -
    delta("maintenance") -
    delta("wages") -
    delta("supplies") -
    delta("care") -
    delta("interest");
  const sites = [
    ...new Set([...Object.keys(to.cups), ...Object.keys(to.deliveries)]),
  ]
    .map(Number)
    .map((p) => ({
      p,
      sales: (to.cups[p] ?? 0) - (from.cups[p] ?? 0),
      supplies: (to.deliveries[p] ?? 0) - (from.deliveries[p] ?? 0),
    }))
    .filter((row) => row.sales || row.supplies);
  return {
    period: Math.floor(from.tick / (dayTicks * (monthly ? 30 : 1))) + 1,
    from: from.tick,
    to: to.tick,
    opening,
    closing: opening + change,
    change,
    net,
    delta,
    unclassified,
    income,
    register:registerRows(from,to,sites),
    sites,
  };
}
const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
function validTotals(t: Counters, w: World, sales: number, spent: number) {
  if (
    !t ||
    !Object.keys(counters()).every(
      (k) => k === "cups" || k === "deliveries" || nat(t[k as Costs]),
    )
  )
    return false;
  for (const [sites, max] of [
    [t.cups, sales],
    [t.deliveries, t.supplies],
  ] as const) {
    if (
      !sites ||
      typeof sites !== "object" ||
      Array.isArray(sites) ||
      Object.keys(sites).some(
        (k) =>
          String(+k) !== k ||
          !nat(+k) ||
          +k >= w.land.length ||
          !nat(sites[+k]),
      )
    )
      return false;
    if (Object.values(sites).reduce((a, b) => a + b, 0) > max) return false;
  }
  return (
    t.draws % 600 === 0 &&
    t.repayments % 100 === 0 &&
    t.draws >= t.repayments &&
    t.draws - t.repayments <= 4200 &&
    t.sent % 500 === 0 &&
    t.received % 500 === 0 &&
    t.interest +
      t.transport +
      t.disaster +
      t.vet +
      t.safety +
      t.utilities +
      t.research +
      t.construction +
      t.animals +
      t.care +
      t.supplies +
      t.wages +
      t.maintenance <=
      spent
  );
}
function sameAnchor(a:unknown,b:unknown):boolean {
  if(a===b) return true;
  if(!a||!b||typeof a!=="object"||typeof b!=="object") return false;
  const right=b as Record<string,unknown>;
  return Object.keys(a).length===Object.keys(b).length &&
    Object.entries(a).every(([k,v])=>Object.hasOwn(right,k)&&sameAnchor(v,right[k]));
}
export function validFinance(w: World) {
  const f = w.finance;
  if (f === undefined) return true;
  if (
    !f ||
    f.version !== 1 ||
    !nat(f.opened) ||
    f.opened > w.time ||
    !registerPage(f.register,w.time,f.opened,w.land.length) ||
    !validTotals(f.totals, w, w.sales, w.spent - (w.funding?.outreach ?? 0) - (w.campaign?.cost ?? 0))
  )
    return false;
  const l = f.loan;
  if (
    l !== undefined &&
    (!l ||
      !terms.some((t) => t === l.amount) ||
      typeof l.extended !== "boolean" ||
      !nat(l.due) ||
      l.due < f.opened + dayTicks ||
      l.due > w.time + 12 * dayTicks ||
      !nat(l.balance) ||
      !l.balance ||
      l.balance > l.amount + (l.extended ? relief : 0) ||
      l.balance % (l.amount / 6))
  )
    return false;
  if ((l?.balance ?? 0) !== f.totals.draws - f.totals.repayments) return false;
  for (const [rows, step, limit] of [
    [f.days, dayTicks, 30],
    [f.months, dayTicks * 30, 12],
  ] as const) {
    const current = Math.max(
      Math.floor(f.opened / step),
      Math.floor((w.time - 1) / step),
    );
    if (
      !Array.isArray(rows) ||
      rows.length !== Math.min(limit, current - Math.floor(f.opened / step) + 1)
    )
      return false;
    let next = snapshot(w, f.totals);
    for (let i = rows.length - 1; i >= 0; i--) {
      const s = rows[i];
      if (
        !s ||
        !registerPage(s.register,s.tick,f.opened,w.land.length) ||
        !consistent(s,next) ||
        s.tick !== Math.max(f.opened, (current - rows.length + 1 + i) * step) ||
        ![s.cable, s.salvage, s.fares, s.tickets, s.sales, s.spent].every(
          nat,
        ) ||
        ((s.float !== undefined || s.sponsored !== undefined) &&
          (!w.expedition?.backing || !nat(s.float!) || !nat(s.sponsored!) || s.sponsored! > s.spent ||
            (s.float !== 0 && (s.float! < 1000000 || s.float! > 1000000 + s.spent)))) ||
        (s.marketing !== undefined && (!w.campaign || !nat(s.marketing) || s.marketing % adFee !== 0 || s.marketing>(next.marketing??0))) ||
        (s.amenities!==undefined&&(!w.amenities||!nat(s.amenities)||s.amenities%2!==0||s.amenities>(next.amenities??0))) ||
        (s.rooms !== undefined && (!w.inns || !nat(s.rooms) || s.rooms%2!==0 || s.rooms>(next.rooms??0))) ||
        (s.education !== undefined && (!w.docent || !nat(s.education) || s.education%6!==0 || s.education>(next.education??0))) ||
        (s.gifts !== undefined && (!w.retail || !nat(s.gifts))) ||
        (s.gifts ?? 0) > (next.gifts ?? 0) ||
        (["management", "grants", "donations", "outreach"] as const).some(
          key => s[key] !== undefined && (!w.funding || !nat(s[key]!) || s[key]! > (next[key] ?? 0))
        ) ||
        !validTotals(s, w, s.sales, s.spent - (s.outreach ?? 0) - (s.marketing ?? 0))
      )
        return false;
      for (const key of Object.keys(next) as (keyof Snapshot)[]) {
        if (key === "float" || key === "register") continue;
        if (key === "cups" || key === "deliveries") {
          if (Object.entries(s[key]).some(([p, n]) => n > (next[key][+p] ?? 0)))
            return false;
        } else if ((s[key] ?? 0) > (next[key] ?? 0)) return false;
      }
      next = s;
    }
    if (!consistent({tick:0,maintenance:0,wages:0},next)) return false;
  }
  // Monthly and daily opening balances come from the exact same boundary.
  // Compare values independently of JSON key order, including site counters.
  for(const row of f.months){
    const anchor=f.days.find(d=>d.tick===row.tick);
    if(anchor&&!sameAnchor(row,anchor)) return false;
  }
  return true;
}

// v0.2.0 ledgers predate inter-park and transit accounting.
export function upgradeLedger(w: World) {
  const f = w.finance;
  if (!f || !f.totals) return;
  const rows = [...f.days, ...f.months];
  if (!Object.hasOwn(f.totals, "sent") && !w.district && !w.transport) {
    const added = { safety: 0, transport: 0, sent: 0, received: 0 };
    Object.assign(f.totals, added);
    for (const row of rows) Object.assign(row, added, { fares: 0 });
  }
  // v0.2.1 snapshots had neither veterinary expenses nor salvage income.
  if (
    !w.vet &&
    w.salvage === undefined &&
    !Object.hasOwn(f.totals, "vet") &&
    rows.every((r) => !Object.hasOwn(r, "vet") && !Object.hasOwn(r, "salvage"))
  ) {
    f.totals.vet = 0;
    for (const r of rows) Object.assign(r, { vet: 0, salvage: 0 });
  }
  // v0.2.2 predates cable fares and disaster prevention contracts.
  if (
    !w.hazards &&
    !w.cable &&
    !Object.hasOwn(f.totals, "disaster") &&
    rows.every(
      (r) => !Object.hasOwn(r, "disaster") && !Object.hasOwn(r, "cable"),
    )
  ) {
    f.totals.disaster = 0;
    for (const r of rows) Object.assign(r, { disaster: 0, cable: 0 });
  }
}
export function transfers(w: World) {
  const t = w.finance?.totals;
  return t ? t.received - t.sent : 0;
}
