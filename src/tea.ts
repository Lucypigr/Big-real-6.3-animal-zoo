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

export function teaRoute(w: World, from: number, retry = false) {
  const { ticks, limit } = serviceRules.茶屋;
  let best: number[] | null = null,
    score = Infinity;
  for (const [p, c] of w.land.entries()) {
    if (
      c.type !== "茶屋" || closedForRepair(w, p) ||
      !c.stock ||
      c.queue.length >= limit ||
      !supplied(w, p)
    )
      continue;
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
    const risk = ahead >= c.stock ? limit * ticks : 0;
    const cost = eta + wait + risk;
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
    : closedForRepair(w, p) ? "故障 · 請至員工管理" : !supplied(w, p)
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
