import { closedForRepair } from "./personnel.ts";
import { supplied } from "./utilities.ts";
import { gate, guestSpeed, route, serviceRules, type World } from "./world.ts";

// Movement discards the fractional overrun on every cell boundary.
function travel(cells: number, progress = 0) {
  return cells
    ? Math.ceil((1 - progress) / guestSpeed) +
        (cells - 1) * Math.ceil(1 / guestSpeed)
    : 0;
}
export function teaLoad(w: World, p: number) {
  const c = w.land[p],
    { ticks } = serviceRules.茶屋;
  const arrivals: number[] = [];
  for (const g of w.guests) {
    if (g.phase !== 1 || g.goal !== p || c.queue.includes(g.id)) continue;
    // An edit can truncate a journey to one step before replanning.
    const end = g.path.at(-1) ?? g.p;
    const extra = end === p ? 0 : route(w, end, false, (d) => d === p)?.length;
    if (extra !== undefined) arrivals.push(travel(g.path.length + extra, g.t));
  }
  arrivals.sort((a, b) => a - b);
  const queued = c.queue.length;
  const backlog = Math.max(0, queued * ticks - c.service);
  return {
    arrivals,
    queued,
    backlog,
    spare: c.stock - queued - arrivals.length,
  };
}

// Only the forecast supplies these sets. A refusal requires an otherwise
// viable counter, not merely an expensive shop somewhere on the map.
export type TeaAudit = Map<number, Set<number>>;
export function teaRoute(
  w: World,
  from: number,
  retry = false,
  buyer?: Buyer,
  audit?: TeaAudit,
) {
  const { ticks, limit } = serviceRules.茶屋;
  let best: number[] | null = null,
    score = Infinity;
  for (const [p, c] of w.land.entries()) {
    if (
      c.type !== "茶屋" ||
      closedForRepair(w, p) ||
      !c.stock ||
      c.queue.length >= limit ||
      !supplied(w, p)
    )
      continue;
    const price = teaPrice(c);
    const refused =
      buyer && c.teaPrice !== undefined && price > teaLimit(buyer);
    if (refused && !audit) continue;
    const path = route(w, from, false, (d) => d === p);
    if (!path?.length) continue;
    const { arrivals, queued, backlog } = teaLoad(w, p);
    const eta = travel(path.length);
    let ready = backlog,
      ahead = queued;
    for (const arrival of arrivals) {
      if (arrival > eta) break;
      ready = Math.max(ready, arrival) + ticks;
      ahead++;
    }
    // Queue positions are granted only at the counter. Promotions, stock
    // and charges still occur in the original FIFO service loop.
    const wait = Math.max(0, ready - eta);
    if (Math.ceil(wait / ticks) >= limit) continue;
    if (retry && ahead >= c.stock) continue;
    if (refused) {
      audit?.get(p)?.add(buyer.id);
      continue;
    }
    const risk = ahead >= c.stock ? limit * ticks : 0;
    const cost = eta + wait + risk + (price - serviceRules.茶屋.fee) * 5;
    if (cost < score || (cost === score && path.length < best!.length)) {
      best = path;
      score = cost;
    }
  }
  return best;
}

export function teaReport(w: World, p: number) {
  const c = w.land[p];
  const load = teaLoad(w, p);
  const connected = !!route(w, gate, false, (d) => d === p);
  const status = !connected
    ? "道路未通"
    : closedForRepair(w, p)
      ? "故障 · 請至員工管理"
      : !supplied(w, p)
        ? "水電中斷"
        : !c.stock
          ? "缺貨"
          : load.queued >= serviceRules.茶屋.limit
            ? "客滿"
            : load.spare <= 0
              ? "庫存吃緊"
              : "可供應";
  return { ...load, connected, status };
}

export const teaPrices = [8, 12, 16] as const;
export type TeaPrice = (typeof teaPrices)[number];
export type TeaMix = { low: number; high: number };
type TeaSite = World["land"][number];
type Buyer = World["guests"][number];
export const teaPrice = (c: TeaSite) => c.teaPrice ?? serviceRules.茶屋.fee;
export function setTeaPrice(w: World, p: number, price: TeaPrice) {
  const c = w.land[p];
  if (c?.type !== "茶屋" || !teaPrices.includes(price))
    return "請選擇茶屋及指定價格";
  const before = teaPrice(c);
  if (before === price) return "";
  // Honour the lowest posted price while walking to this counter or in its FIFO.
  if (price > before) {
    for (const g of w.guests)
      if (g.phase === 1 && g.goal === p)
        g.teaOffer = {
          p,
          cap: Math.min(before, g.teaOffer?.p === p ? g.teaOffer.cap : before),
        };
  }
  if (price === serviceRules.茶屋.fee) delete c.teaPrice;
  else c.teaPrice = price;
  return "";
}
export function teaCharge(c: TeaSite, g: Buyer) {
  return Math.min(
    teaPrice(c),
    g.teaOffer?.p === g.p ? g.teaOffer.cap : Infinity,
  );
}
// The standard tier retains old routes. Premium demand uses a stable spending
// preference per visitor without consuming any of the animal simulation RNG.
export function teaLimit(g: Buyer) {
  return Math.min(g.budget, g.id % 3 === 0 ? 12 : 16);
}
export function countTea(w: World, c: TeaSite, price: number) {
  c.cups = (c.cups ?? 0) + 1;
  if (price === serviceRules.茶屋.fee) return;
  for (const row of [w, c]) {
    const mix = (row.teaMix ??= { low: 0, high: 0 });
    if (price === 8) mix.low++;
    else mix.high++;
  }
}
export function teaRevenue(c: TeaSite) {
  return (
    (c.cups ?? 0) * serviceRules.茶屋.fee +
    4 * ((c.teaMix?.high ?? 0) - (c.teaMix?.low ?? 0))
  );
}
export function totalCups(w: World) {
  return (
    (w.sales + 4 * ((w.teaMix?.low ?? 0) - (w.teaMix?.high ?? 0))) /
    serviceRules.茶屋.fee
  );
}
export function validTea(w: World) {
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  const valid = (m: TeaMix | undefined) =>
    m === undefined || (!!m && nat(m.low) && nat(m.high));
  if (!valid(w.teaMix)) return false;
  let low = w.teaMix?.low ?? 0,
    high = w.teaMix?.high ?? 0;
  let regular = totalCups(w) - low - high;
  if (!nat(regular)) return false;
  for (const c of w.land) {
    if (
      c.teaPrice !== undefined &&
      (c.type !== "茶屋" || !teaPrices.includes(c.teaPrice))
    )
      return false;
    if (!valid(c.teaMix) || (c.teaMix && c.type !== "茶屋")) return false;
    const l = c.teaMix?.low ?? 0,
      h = c.teaMix?.high ?? 0;
    const normal = (c.cups ?? 0) - l - h;
    if (normal < 0) return false;
    low -= l;
    high -= h;
    regular -= normal;
  }
  // Demolished shops still contribute to historical sales and waste.
  return low >= 0 && high >= 0 && regular >= 0;
}
