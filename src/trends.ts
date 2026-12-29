import { dayTicks, transfers } from "./finance.ts";
import { cashSupport } from "./sandboxCash.ts";
import { stars, type Visit } from "./reviews.ts";
import type { World } from "./world.ts";

const month = () => dayTicks * 30;
const dayLimit = 60,
  monthLimit = 24;
const anchor = (w: World) => ({
  at: w.time,
  net: w.cash - (w.finance?.loan?.balance ?? 0) - transfers(w) - cashSupport(w),
  tickets: w.tickets,
  denied: w.pricing.declined,
  views: w.views,
  spent: w.spent,
  points:
    (w.institute?.points ?? 0) +
    (w.district?.pointsOut ?? 0) -
    (w.district?.pointsIn ?? 0),
  safety: w.watch?.accidents ?? 0,
});
const blank = () => ({
  entered: 0,
  left: 0,
  stars: 0,
  taught: 0,
  rescue: 0,
  field: 0,
  saved: 0,
  prices: [25, 35, 45, 55].map(() => ({ paid: 0, lost: 0, receipts: 0 })),
});
type Anchor = ReturnType<typeof anchor>;
type Stats = ReturnType<typeof blank>;
export type Period = Stats &
  Omit<Anchor, "at"> & {
    from: number;
    to: number;
    health: number | null;
    species: number;
  };
export type Trends = {
  version: 1;
  start: Anchor;
  day: Stats;
  days: Period[];
  months: Period[];
  partial?: Period;
  prior?: Period;
  chapters: { stage: number; score: number; record: Period }[];
};
function begin(w: World) {
  w.trends ??= {
    version: 1,
    start: anchor(w),
    day: blank(),
    days: [],
    months: [],
    chapters: [],
  };
}
export function observe(w: World) {
  begin(w);
  for (const p of w.peers ?? []) begin(p);
}
export function quote(w: World, size: number, paid: number) {
  const d = w.trends!.day,
    price = d.prices[(w.pricing.fee - 25) / 10];
  if (paid) {
    price.paid += size;
    price.receipts += size * paid;
    d.entered += size;
  } else price.lost += size;
}
export function evaluate(w: World, v: Visit) {
  const d = w.trends!.day;
  d.left++;
  d.stars += stars(v);
  if (v.learned) d.taught++;
}
export function fastTrack(w: World, saved: number) {
  const d = w.trends!.day;
  if (w.district?.policy === "考察增援") d.field++;
  else d.rescue++;
  d.saved += saved;
}
function now(w: World): Period {
  const t = w.trends!,
    a = t.start,
    b = anchor(w);
  return {
    ...t.day,
    from: a.at,
    to: b.at,
    net: b.net - a.net,
    tickets: b.tickets - a.tickets,
    denied: b.denied - a.denied,
    views: b.views - a.views,
    spent: b.spent - a.spent,
    points: b.points - a.points,
    safety: b.safety - a.safety,
    health: w.animals.length
      ? Math.floor(Math.min(...w.animals.map((a) => a.health)))
      : null,
    species: new Set(w.animals.map((a) => a.species)).size,
  };
}
const sums = [
  "entered",
  "left",
  "stars",
  "taught",
  "rescue",
  "field",
  "saved",
  "net",
  "tickets",
  "denied",
  "views",
  "spent",
  "points",
  "safety",
] as const;
function join(a: Period | undefined, b: Period): Period {
  if (!a) return b;
  const r = {
    ...b,
    from: a.from,
    prices: b.prices.map((p, i) => ({
      paid: p.paid + a.prices[i].paid,
      lost: p.lost + a.prices[i].lost,
      receipts: p.receipts + a.prices[i].receipts,
    })),
  };
  for (const k of sums) r[k] += a[k];
  return r;
}
// As with finance, player actions at the last tick belong to that day until the next tick.
export function rollTrends(w: World) {
  const t = w.trends!;
  if (!w.time || w.time % dayTicks || w.time === t.start.at) return;
  const r = now(w);
  t.days.push(r);
  if (t.days.length > dayLimit) t.days.shift();
  t.partial = join(t.partial, r);
  if (w.time % month() === 0) {
    t.months.push(t.partial);
    if (t.months.length > monthLimit) t.months.shift();
    delete t.partial;
  }
  t.prior = join(t.prior, r);
  t.day = blank();
  t.start = anchor(w);
}
export function duration(monthly: boolean) {
  return monthly ? month() : dayTicks;
}
export function periodNumber(r: Period, monthly: boolean) {
  return Math.floor(r.from / duration(monthly)) + 1;
}
export function timeline(w: World, monthly = false) {
  const t = w.trends;
  if (!t) return [];
  const r = now(w);
  return monthly ? [...t.months, join(t.partial, r)] : [...t.days, r];
}
export function lifetime(w: World) {
  return join(w.trends!.prior, now(w));
}
export function continueHistory(old: World, next: World, advance: boolean) {
  if (!old.trends) return next;
  begin(next);
  next.trends!.chapters = structuredClone(old.trends.chapters);
  if (advance)
    next.trends!.chapters.push({
      stage: old.expedition!.stage,
      score: old.expedition!.score!,
      record: structuredClone(lifetime(old)),
    });
  return next;
}
const nat = (v: number) => Number.isSafeInteger(v) && v >= 0;
function valid(r: Period) {
  if (
    !r ||
    !nat(r.from) ||
    !nat(r.to) ||
    r.from > r.to ||
    !nat(r.species) ||
    !(r.health === null
      ? r.species === 0
      : r.species > 0 && nat(r.health) && r.health <= 100) ||
    !sums.every((k) =>
      k === "net" || k === "points" ? Number.isSafeInteger(r[k]) : nat(r[k]),
    ) ||
    r.taught > r.left ||
    r.stars < r.left ||
    r.stars > 5 * r.left ||
    r.net + r.spent < r.tickets ||
    (!r.rescue && !r.field) !== !r.saved ||
    r.spent < (r.rescue + r.field) * 15 ||
    !Array.isArray(r.prices) ||
    r.prices.length !== 4 ||
    !r.prices.every(
      (p, i) =>
        p &&
        nat(p.paid) &&
        nat(p.lost) &&
        nat(p.receipts) &&
        p.receipts >= p.paid &&
        p.receipts <= p.paid * (25 + 10 * i),
    )
  )
    return false;
  return (
    r.prices.reduce((x, p) => x + p.paid, 0) === r.entered &&
    r.prices.reduce((x, p) => x + p.lost, 0) === r.denied &&
    r.prices.reduce((x, p) => x + p.receipts, 0) === r.tickets
  );
}
export function validTrends(w: World) {
  const t = w.trends;
  if (t === undefined) return true;
  if (
    !t ||
    t.version !== 1 ||
    !t.start ||
    !t.day ||
    !Array.isArray(t.days) ||
    !Array.isArray(t.months) ||
    !Array.isArray(t.chapters) ||
    !Object.keys(anchor(w)).every((k) =>
      Number.isSafeInteger(t.start[k as keyof Anchor]),
    ) ||
    t.start.at > w.time ||
    (w.time > t.start.at &&
      Math.floor((w.time - 1) / dayTicks) !==
        Math.floor(t.start.at / dayTicks)) ||
    w.time - t.start.at > dayTicks ||
    !valid(now(w))
  )
    return false;
  const seq = (a: Period[], n: number, limit: number, end: number) =>
    a.length <= limit &&
    a.every(
      (r, i) =>
        valid(r) &&
        r.to > r.from &&
        r.to - r.from <= n &&
        r.to % n === 0 &&
        r.to === (i + 1 === a.length ? end : a[i + 1]?.from),
    );
  if (
    !seq(t.days, dayTicks, dayLimit, t.start.at) ||
    !seq(
      t.months,
      month(),
      monthLimit,
      Math.floor(t.start.at / month()) * month(),
    )
  )
    return false;
  if (
    t.partial !== undefined &&
    (!valid(t.partial) ||
      !t.days.length ||
      t.partial.to !== t.start.at ||
      t.partial.from >= t.partial.to ||
      t.partial.from < Math.floor(t.start.at / month()) * month())
  )
    return false;
  if (
    t.prior !== undefined &&
    (!valid(t.prior) || t.prior.to !== t.start.at || t.prior.from >= t.prior.to)
  )
    return false;
  if (
    !!t.prior !== !!t.days.length ||
    !!t.partial !== !!(t.days.length && t.start.at % month())
  )
    return false;
  const life = lifetime(w);
  if (
    life.tickets > w.tickets ||
    life.spent > w.spent ||
    life.denied > w.pricing.declined ||
    life.views > w.views ||
    life.safety > (w.watch?.accidents ?? 0)
  )
    return false;
  if (t.days.length) {
    const all = t.days.reduce((a, b) => join(a, b));
    if (sums.some((k) => k !== "net" && k !== "points" && all[k] > t.prior![k]))
      return false;
    if (
      t.days.length < dayLimit &&
      (all.from !== t.prior!.from || sums.some((k) => all[k] !== t.prior![k]))
    )
      return false;
  }
  // Rebuild all overlapping aggregates from the finer-grained records.
  // A partial oldest month need not have every day still on file.
  const agrees = (total: Period, parts: Period[]) => {
    if (
      !parts.length ||
      parts[0].from !== total.from ||
      parts.at(-1)!.to !== total.to
    )
      return false;
    const sum = parts.reduce((a, b) => join(a, b));
    return (
      sum.species === total.species &&
      sum.health === total.health &&
      sums.every((k) => sum[k] === total[k]) &&
      sum.prices.every((p, i) => {
        const q = total.prices[i];
        return (
          q.paid === p.paid && q.lost === p.lost && q.receipts === p.receipts
        );
      })
    );
  };
  const segments = t.partial ? [...t.months, t.partial] : t.months;
  if (
    t.prior &&
    (!segments.length ||
      segments[0].from < t.prior.from ||
      (t.months.length < monthLimit && !agrees(t.prior, segments)) ||
      segments.some(
        (m) =>
          m.from >= t.days[0].from &&
          !agrees(
            m,
            t.days.filter((d) => d.from >= m.from && d.to <= m.to),
          ),
      ))
  )
    return false;
  if (!t.prior && segments.length) return false;
  const e = w.expedition;
  return (
    t.chapters.length <= (e?.history.length ?? 0) &&
    t.chapters.every(
      (v, i) =>
        v &&
        e?.mode === "生涯" &&
        nat(v.stage) &&
        v.stage === e.stage - t.chapters.length + i &&
        v.score === e.history[v.stage] &&
        valid(v.record),
    )
  );
}
