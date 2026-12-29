import { dayTicks, statement } from "./finance.ts";
import { title } from "./federation.ts";
import { regions } from "./expedition.ts";
import type { World } from "./world.ts";
export function parks(w: World) {
  return [w, ...(w.peers ?? [])].sort(
    (a, b) => (a.district?.id ?? 0) - (b.district?.id ?? 0),
  );
}
export const parkTitle = (w: World) =>
  w.expedition
    ? w.expedition.mode + " · " + regions[w.expedition.region]
    : title(w);
const step = (monthly: boolean) => dayTicks * (monthly ? 30 : 1);
const history = (w: World, monthly: boolean) =>
  (monthly ? w.finance?.months : w.finance?.days) ?? [];
const numberAt = (at: number, monthly: boolean) =>
  1 + Math.floor(at / step(monthly));
export function periods(w: World, monthly = true) {
  const values = parks(w).flatMap((p) =>
    history(p, monthly).map((s) => numberAt(s.tick, monthly)),
  );
  return [...new Set(values)].sort((a, b) => a - b);
}
export function latest(w: World, monthly = true) {
  const last = history(w, monthly).at(-1);
  return last ? numberAt(last.tick, monthly) : periods(w, monthly).at(-1);
}
export function report(w: World, n: number, monthly = true) {
  const list = history(w, monthly);
  const i = list.findIndex((s) => numberAt(s.tick, monthly) === n);
  if (i < 0) return;
  const r = statement(w, monthly, list.length - 1 - i)!;
  const d = r.delta;
  const full = r.to - r.from === step(monthly);
  const previous = i > 0 ? statement(w, monthly, list.length - i) : undefined;
  const comparison =
    full && previous && previous.to - previous.from === step(monthly)
      ? r.net - previous.net
      : undefined;
  // These are disjoint cash categories. Never recognise borrowing, transfers
  // or sandbox funding as proceeds, or loan principal as an expense.
  const outside = d("management") + d("grants") + d("donations");
  const sales = r.income - outside - d("salvage");
  const investment = d("construction") + d("animals");
  const operating = d("spent") - investment - d("interest");
  const supplies = r.sites.reduce((t, s) => t + s.supplies, 0);
  const fixed = r.register.upkeep;
  const costs = [
    ["基礎維護", fixed],
    ["人事與聘用", d("wages")],
    ["按地補貨", supplies],
    ["宣傳與合約等", d("marketing") + d("outreach") + d("supplies") - supplies],
    ["維修及其他維護", d("maintenance") - fixed],
    ["醫療與獸醫", d("vet") + d("care")],
    ["安全與防災", d("safety") + d("disaster")],
    ["水電", d("utilities")],
    ["科研", d("research")],
    ["交通", d("transport")],
    ["其他", r.unclassified],
  ] as const;
  const top = costs.slice().sort((a, b) => b[1] - a[1])[0];
  const unlocated =
    d("sales") +
    d("gifts") +
    d("rooms") +
    d("amenities") -
    r.register.rows.reduce((a, b) => a + b.gross, 0);
  return {
    r,
    full,
    comparison,
    sales,
    outside,
    operating,
    investment,
    margin: sales + outside - operating,
    transfers: d("received") - d("sent"),
    principal: d("draws") - d("repayments"),
    sandbox: d("sponsored") + d("float"),
    costs,
    top,
    unlocated,
    tail: i === list.length - 1,
  };
}
export function portfolio(w: World, n: number, monthly = true) {
  const rows = parks(w).map((p) => {
    const data = report(p, n, monthly);
    const first = history(p, monthly)[0];
    const reason = data
      ? ""
      : !first
        ? "未開帳"
        : n > latest(p, monthly)!
          ? "尚未到期"
          : n < numberAt(p.finance!.opened, monthly)
            ? "開帳前"
            : "已超出保留期";
    return { park: p, data, reason };
  });
  const available = rows.flatMap((r) => (r.data ? [r.data] : []));
  const sum = (get: (v: (typeof available)[number]) => number) =>
    available.reduce((a, b) => a + get(b), 0);
  return {
    rows,
    count: available.length,
    complete:
      available.length === rows.length && available.every((s) => s.full),
    net: sum((a) => a.r.net),
    income: sum((a) => a.r.income),
    spending: sum((a) => a.r.delta("spent")),
    transfers: sum((a) => a.transfers),
    change: sum((a) => a.r.change),
  };
}
// Day pages may already have expired although the corresponding month is
// retained. Never compare a sum of the remaining tail against the full month.
export function reconcileMonth(w: World, n: number) {
  const data = report(w, n);
  if (!data) return;
  const f = w.finance!;
  const days = f.days.flatMap((s, i) =>
    numberAt(s.tick, true) === n
      ? [statement(w, false, f.days.length - 1 - i)!]
      : [],
  );
  const complete =
    days.length > 0 &&
    days[0].from === data.r.from &&
    days.at(-1)!.to === data.r.to;
  const matches =
    complete &&
    days.every(
      (v, i) => v.opening === (i ? days[i - 1].closing : data.r.opening),
    ) &&
    days.at(-1)!.closing === data.r.closing &&
    days.reduce((s, x) => s + x.income, 0) === data.r.income &&
    days.reduce((s, x) => s + x.delta("spent"), 0) === data.r.delta("spent");
  return { days, complete, matches };
}
