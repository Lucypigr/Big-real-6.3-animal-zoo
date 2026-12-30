import { fares, tick, type Fare, type World } from "./world.ts";
import { dayTicks, statement } from "./finance.ts";
import { binCost, installBin, price } from "./cleaning.ts";
import { toggleClerk } from "./gift.ts";
import { cashSupport } from "./sandboxCash.ts";

import { setShift } from "./shifts.ts";
const options = ["全天", "早班", "晚班"] as const;
export type Policy = {
  fee: Fare;
  bins: number[];
  shops: number[];
  shift?: (typeof options)[number];
};

export function rotationOptions(w: World, plan: Policy, rows: CashRow[]) {
  if (!w.staff || plan.shift) return [];
  return options
    .filter((shift) => shift !== w.shifts?.補給員?.shift)
    .map((shift) => ({ ...plan, shift }))
    .filter(
      (p) => !rows.some((r) => JSON.stringify(p) === JSON.stringify(r.plan)),
    );
}
export const horizon = 10 * dayTicks;

// Only offer whole, affordable packages. The player sees all affected
// sites before accepting. No automatic changes to existing orders or staff.
export function policies(w: World, fee: Fare): Policy[] {
  const bins = w.cleaning?.staff
    ? w.land.flatMap((c, p) =>
        (c.type === "茶屋" || c.gift || w.amenities?.sites[p]) &&
        !w.cleaning!.sites[p]?.bin
          ? [p]
          : [],
      )
    : [];
  const shops = w.retail?.sites.filter((p) => w.land[p].gift?.open) ?? [];
  const rows: Policy[] = [{ fee, bins: [], shops: [] }];
  if (bins.length && bins.length * binCost <= w.cash)
    rows.push({ fee, bins, shops: [] });
  if (shops.length) for (const r of rows.slice()) rows.push({ ...r, shops });
  return rows;
}

export function prepare(w: World, plan: Policy) {
  if (
    !w.finance ||
    !fares.includes(plan.fee) ||
    !policies(w, plan.fee).some(
      (p) =>
        p.bins.join() === plan.bins.join() &&
        p.shops.join() === plan.shops.join(),
    )
  )
    return;
  const draft = structuredClone(w);
  draft.pricing.fee = plan.fee;
  for (const p of plan.bins) if (installBin(draft, p)) return;
  for (const p of plan.shops) if (toggleClerk(draft, p)) return;
  if (
    plan.shift !== undefined &&
    (!options.includes(plan.shift) || setShift(draft, "補給員", plan.shift))
  )
    return;
  return draft;
}

export function projectCash(w: World, plan: Policy) {
  const trial = prepare(w, plan);
  if (!trial) throw Error("方案已失效");
  const start = trial.cash,
    cost = trial.spent - w.spent;
  let low = start,
    first = start < 0 ? 0 : null,
    health = Infinity;
  const food = trial.land.filter((c) => c.type === "食臺");
  let empty = 0;
  const days: number[] = [];
  for (let i = 0; i <= horizon; i++) {
    if (i) tick(trial);
    if (trial.cash < 0 && first === null) first = i;
    low = Math.min(low, trial.cash);
    for (const a of trial.animals) health = Math.min(health, a.health);
    if (i) for (const c of food) if (!c.stock) empty++;
    if (i && i % dayTicks === 0) days.push(trial.cash);
  }
  const a = w.finance!.totals,
    b = trial.finance!.totals;
  const support = cashSupport(trial) - cashSupport(w);
  const transfers = b.received - a.received - (b.sent - a.sent);
  const credit = b.draws - a.draws - (b.repayments - a.repayments);
  const out = trial.spent - w.spent;
  // Use real ledger entries, including the two partial days at either
  // end. The ten-day horizon fits inside the thirty-day rolling history.
  const opening = statement(w)!;
  let income = -opening.income;
  // rollLedger runs before the clock advances, so exact-day starts
  // and newly opened books need not span the same number of pages.
  for (let ago = 0; ; ago++) {
    const day = statement(trial, false, ago);
    if (!day) throw Error("缺少試算期初日帳");
    income += day.income;
    if (day.from === opening.from) break;
  }
  if (w.cash + income - out + support + transfers + credit !== trial.cash)
    throw Error("現金流與帳本不符");
  return {
    plan,
    cost,
    start,
    days,
    low,
    first,
    end: trial.cash,
    health: Number.isFinite(health) ? health : null,
    empty,
    tickets: trial.tickets - w.tickets,
    refused: trial.pricing.declined - w.pricing.declined,
    gifts: (trial.retail?.income ?? 0) - (w.retail?.income ?? 0),
    income,
    out,
    wages: b.wages - a.wages,
    supplies: b.supplies - a.supplies,
    maintenance: b.maintenance - a.maintenance,
    cleaning: trial.cleaning ? price(trial.cleaning) - price(w.cleaning!) : 0,
    support,
    credit,
    transfers,
  };
}
export type CashRow = ReturnType<typeof projectCash>;

// Evaluate ticket-only changes first. Limit the second pass to the
// current price and the price with the highest simulated closing cash.
export function cashStudy(
  w: World,
  emit: (row: CashRow, total?: number) => void,
) {
  let best: CashRow | undefined;
  for (const fee of [
    w.pricing.fee,
    ...fares.filter((f) => f !== w.pricing.fee),
  ]) {
    const row = projectCash(w, policies(w, fee)[0]);
    if (!best || row.end > best.end) best = row;
    emit(row);
  }
  const rest = [...new Set([w.pricing.fee, best!.plan.fee])].flatMap((f) =>
    policies(w, f).slice(1),
  );
  for (const plan of rest)
    emit(projectCash(w, plan), fares.length + rest.length);
}

export function remaining(w: World, rows: CashRow[]) {
  const existing = new Set(rows.map((r) => JSON.stringify(r.plan)));
  return fares
    .flatMap((f) => policies(w, f))
    .filter((p) => !existing.has(JSON.stringify(p)));
}
