import { shiftTile as moveBy, tileAt } from "./board.ts";
import { compareAccess } from "./brush.ts";
import {
  N,
  edit,
  gate,
  links,
  near,
  pondAccess,
  publicWay,
  route,
  toolCost,
  x,
  z,
  type World,
} from "./world.ts";
import type { Estimate, Road } from "./roads.ts";
import { network } from "./utilities.ts";

// The terrain remains visible under the deck; simulation reserves its full
// footprint for pedestrians, with no movement across the side rails.
export type Span = { axis: number; bed: "草地" | "池塘"; level: number };
const bank = (w: World, p: number) => ["步道", "入口"].includes(w.land[p].type);
export function bridgeAnchor(w: World, p: number) {
  return near(p, w).some((n) => w.land[n].span?.axis === (x(p)===x(n)?N:1));
}
export function validBridges(w: World) {
  let count = 0;
  for (const [p, c] of w.land.entries()) {
    if (c.type !== "棧橋") {
      if (c.span !== undefined) return false;
      continue;
    }
    const s = c.span;
    if (
      !s ||
      Object.keys(s).length !== 3 ||
      ![1, N].includes(s.axis) ||
      !Number.isInteger(s.level) ||
      Math.abs(s.level) > 3 ||
      (s.bed === "池塘"
        ? s.level !== c.h
        : s.bed !== "草地" || s.level >= c.h) ||
      c.stock ||
      c.service ||
      c.queue.length
    )
      return false;
    for (const q of [1,-1].map(d=>moveBy(p,s.axis===1?d:0,s.axis===N?d:0))) {
      if (
        !near(p, w).includes(q) ||
        w.land[q].h !== c.h ||
        !(bank(w, q) || w.land[q].span?.axis === s.axis)
      )
        return false;
    }
    if (!route(w, gate, false, (n) => n === p)) return false;
    count++;
  }
  if (!count) return true;
  if (count * toolCost("棧橋") > w.spent) return false;
  for (const a of [...w.guests, ...w.animals]) {
    if ("species" in a && w.land[a.p].span) return false;
    let prev = a.p;
    for (const p of a.path) {
      if (
        (w.land[p].span || w.land[prev].span) &&
        !("species" in a) &&
        !links(w, prev).includes(p)
      )
        return false;
      prev = p;
    }
  }
  return true;
}
export function estimateBridge(w: World, b: Road): Estimate {
  const q: Estimate = {
    cells: [],
    changed: [],
    errors: new Map(),
    price: 0,
    slopes: 0,
  };
  const fail = (p: number, s: string) => {
    q.errors.set(p, s);
    return q;
  };
  if (!Array.isArray(b.points)) return fail(gate, "請重選兩岸");
  const [a, d] = b.points;
  if (
    b.points.length !== 2 ||
    b.width !== 1 ||
    b.door !== undefined ||
    !b.points.every((p) => Number.isSafeInteger(p) && w.land[p])
  )
    return fail(gate, "請重選兩岸");
  if (x(a) !== x(d) && z(a) !== z(d)) return fail(d, "兩岸須在同一橫列或直行");
  const axis = x(a) === x(d) ? N : 1;
  if (Math.abs(x(a)-x(d))+Math.abs(z(a)-z(d))<2) return fail(d, "兩岸中間至少一格水域或谷地");
  const low=tileAt(Math.min(x(a),x(d)),Math.min(z(a),z(d))),high=low===a?d:a;
  for(let p=low;;p=moveBy(p,+(axis===1),+(axis===N))){q.cells.push(p);if(p===high)break}
  const middle = q.cells.slice(1, -1),
    h = w.land[a].h;
  if (w.land[d].h !== h) return fail(d, "兩岸須同高，請先整地");
  const remove = middle.every((p) => w.land[p].span?.axis === axis);
  const next = structuredClone(w);
  const run = (p: number, action: "棧橋" | "步道" | "拆除", span?: Span) => {
    const reason = edit(next, p, action, false, undefined, { span });
    if (reason) return reason;
    q.changed.push(p);
    q.price += toolCost(action);
    return "";
  };
  for (const p of [a, d]) {
    if (bank(w, p)) continue;
    if (remove || w.land[p].type !== "草地")
      return fail(p, "請點選橋頭的步道、入口或空地");
    const reason = run(p, "步道");
    if (reason) return fail(p, reason);
  }
  for (const p of middle) {
    const c = w.land[p];
    if (remove) {
      if (
        w.guests.some((g) => g.path.includes(p)) ||
        w.keeper?.path.includes(p)
      )
        return fail(p, "行人或補給員在途，請稍候");
      const reason = run(p, "拆除");
      if (reason) return fail(p, reason);
      continue;
    }
    if (c.type !== "草地" && c.type !== "池塘")
      return fail(p, c.type + "占用，請避開或選原橋兩岸拆橋");
    if (c.type === "池塘") {
      if (c.h !== h) return fail(p, "水面與橋頭須同一階");
      if (c.naturalPond || w.utilities?.waterLoss[p] || pondAccess(w, p).count)
        return fail(p, "需保留原生水域、缺水或已有動物的池塘");
    } else if (c.h >= h) return fail(p, "跨谷架空需低於橋頭，請先降低地形");
    const reason = run(p, "棧橋", { axis, bed: c.type, level: c.h });
    if (reason) return fail(p, reason);
  }
  if (remove) {
    for (const p of [a, d]) {
      if (route(next, gate, false, (n) => n === p)) continue;
      if (bridgeAnchor(next, p))
        return fail(p, "此岸還接有其他橋梁，請保留入口通道");
      const reason = run(p, "拆除");
      if (reason) return fail(p, reason);
    }
    if (
      next.land.some(
        (c, p) =>
          publicWay(c.type) && !route(next, gate, false, (n) => n === p),
      )
    )
      return fail(a, "拆橋會留下孤立設施，請先建替代步道");
    q.warning =
      "拆除整座棧橋並恢復原地形" +
      (q.changed.length > middle.length ? "，一併拆除孤立橋頭" : "");
  } else {
    if (!route(next, gate, false, (n) => n === a))
      return fail(a, "請將一岸接回入口");
    q.warning = "橋面供行人及員工通行。橋下暫不計入動物棲地，拆橋可還原。";
  }
  if (!validBridges(next)) return fail(a, "橋頭不完整，請保留兩岸步道");
  const access = compareAccess(w, next);
  if (access) return fail(a, access);
  const grid = network(next),
    before = grid && network(w);
  if (
    grid?.sites.some(
      (s) => s.issue && s.issue !== before?.byCell.get(s.p)?.issue,
    )
  )
    q.warning += " 請檢查水電供應。";
  q.world = next;
  return q;
}
