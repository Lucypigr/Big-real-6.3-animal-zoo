import { cartCapacity } from "./circuit.ts";
import { deliveryPath, gate, orders, type World } from "./world.ts";
import { deliveryPrice } from "./depot.ts";

// Only plan the next load. Animal traffic is resolved by planCart at dispatch.
export function cartPlan(w: World) {
  const k = w.keeper;
  if (
    !k?.cart ||
    k.cart.returning ||
    !w.staff ||
    k.p !== gate ||
    k.job !== null ||
    k.t ||
    k.cart.local ||
    w.depot?.relay
  )
    return "請等巡迴推車回到入口待命";
  const queue = orders(k);
  const stops = queue.slice(
    0,
    Math.min(
      cartCapacity,
      w.depot?.active ? w.depot.stock : cartCapacity,
      Math.max(0, Math.floor(w.cash / deliveryPrice(w))),
    ),
  );
  if (stops.length < 2) return "至少需要兩站排程及兩箱可用貨款與庫存";
  const urgent = stops.map(
    (p) => w.land[p].type === "食臺" && w.land[p].stock <= 2,
  );
  const legs = new Map<number, { end: number; length: number }>();
  function leg(from: number, i: number) {
    const key = from * cartCapacity + i;
    if (!legs.has(key)) {
      const path = deliveryPath(w, from, stops[i]);
      if (!path) return;
      legs.set(key, { end: path.at(-1) ?? from, length: path.length });
    }
    return legs.get(key)!;
  }
  let before = 0,
    end = gate;
  for (let i = 0; i < stops.length; i++) {
    const edge = leg(end, i);
    if (!edge || w.land[stops[i]].stock > 10)
      return "請檢查通路或撤回已補滿的排程";
    before += edge.length;
    end = edge.end;
  }
  // A station may have multiple unloading edges. Include the actual arrival
  // tile in the state, otherwise a shorter prefix may lose a better continuation.
  let after = before,
    best = stops;
  const seen = new Map<number, number>(),
    prefix: number[] = [];
  function visit(from: number, mask: number, length: number) {
    if (length >= after) return;
    if (!mask) {
      after = length;
      best = prefix.slice();
      return;
    }
    const key = from * (1 << cartCapacity) + mask;
    if ((seen.get(key) ?? Infinity) <= length) return;
    seen.set(key, length);
    const emergency = urgent.some((yes, i) => yes && mask & (1 << i));
    for (let i = 0; i < stops.length; i++) {
      if (!(mask & (1 << i)) || (emergency && !urgent[i])) continue;
      const edge = leg(from, i);
      if (!edge) continue;
      prefix.push(stops[i]);
      visit(edge.end, mask ^ (1 << i), length + edge.length);
      prefix.pop();
    }
  }
  visit(gate, (1 << stops.length) - 1, 0);
  return {
    before,
    after,
    queue,
    sequence: best.concat(queue.slice(stops.length)),
    count: stops.length,
  };
}

export function applyCartPlan(
  w: World,
  preview: Exclude<ReturnType<typeof cartPlan>, string>,
) {
  const plan = cartPlan(w);
  if (typeof plan === "string") return plan;
  if (JSON.stringify(plan) !== JSON.stringify(preview))
    return "排程已變動，請重新試算";
  if (plan.after >= plan.before) return "目前沒有更短的順路方案";
  w.keeper!.requested = plan.sequence[0];
  w.keeper!.backlog = plan.sequence.slice(1);
  return "";
}
