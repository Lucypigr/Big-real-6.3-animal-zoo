import {deliveryPrice,bulk,normal} from "./depot.ts";
import {assigned} from "./workzones.ts";
import {
  deliveryPath,
  gate,
  orders,
  supplySites,
  type Keeper,
  type World,
} from "./world.ts";
export const cartCapacity = 10,
  cartPrice = 180,
  cartSpeed = 0.125;
export type Cart = {
  local?: true; // Cart in local service until it returns to the gate.
  load: number;
  trips: number;
  drops: number;
  bulkDrops?:number;
  returning?: true;
  deferred?: Record<number, number>;
};
export function deferCart(w: World, p: number, delay = 100) {
  const cart = w.keeper?.cart;
  if (cart) (cart.deferred ??= {})[p] = w.time + delay;
}
export function planCart(w: World, k: Keeper, occupied: Map<number, number>) {
  const cart = k.cart!;
  if (cart.returning) return;
  if (cart.deferred) {
    for (const [p, until] of Object.entries(cart.deferred))
      if (
        w.time >= until ||
        !["食臺", "茶屋", "驛站", "禮品店"].includes(w.land[Number(p)].type)
      )
        delete cart.deferred[Number(p)];
    if (!Object.keys(cart.deferred).length) delete cart.deferred;
  }
  if (w.cash < deliveryPrice(w)) {
    if (k.p === gate) k.status = "待款 $"+deliveryPrice(w);
    return;
  }
  if (k.p !== gate && !cart.load) return;
  const pending = orders(k);
  let traffic = false;
  const candidates: { p: number; priority: number }[] = [];
  for (const p of supplySites(w)) {
    const c = w.land[p];
    if (c.stock > 10) continue;
    const manual = pending.indexOf(p);
    if (manual < 0 && (!assigned(w,"補給員",p) || cart.deferred?.[p])) continue;
    if (
      manual < 0 &&
      c.type !== "食臺" &&
      c.stock > 2 &&
      (!w.open || c.stock > 6)
    )
      continue;
    const path = deliveryPath(w, k.p, p);
    if (!path) continue;
    // A blocked animal lane is never silently traversed. Prefer another
    // reachable stop while the current one is occupied.
    const busy =
      path.some((n) => occupied.has(n)) && !deliveryPath(w, k.p, p, occupied);
    if (busy) {
      traffic = true;
      continue;
    }
    const priority =
      manual >= 0
        ? -500 + manual
        : (c.type === "食臺" && c.stock <= 2 ? -100 : 0) +
          c.stock * 1.4 +
          path.length;
    candidates.push({ p, priority });
  }
  candidates.sort((a, b) => a.priority - b.priority || a.p - b.p);
  if (!candidates.length) {
    if (k.p === gate)
      k.status = traffic
        ? "等待動物讓路"
        : pending.length
          ? "無路可達，請檢查工作門"
          : "巡迴待命";
    return;
  }
  if (k.p === gate) {
    cart.load = w.depot?.active ? Math.min(w.depot.stock,cartCapacity) : cartCapacity;
    cart.trips++;
  }
  return candidates[0].p;
}
export function validCart(w: World, k: Keeper) {
  const c = k.cart;
  if (c === undefined) return true;
  const nat = (x: number) => Number.isSafeInteger(x) && x >= 0;
  if (
    !c ||
    typeof c !== "object" ||
    Array.isArray(c) ||
    (c.local !== undefined && (c.local !== true || c.load !== 0 || k.job !== null || !w.depot?.active)) ||
    !nat(c.load) ||
    c.load > cartCapacity ||
    !nat(c.trips) ||
    !nat(c.drops) ||
    c.drops > k.delivered ||
    c.trips > w.time ||
    (c.bulkDrops!==undefined&&(!nat(c.bulkDrops)||!c.bulkDrops||c.bulkDrops>c.drops)) ||
    w.spent < cartPrice + c.drops * normal - (c.bulkDrops??0)*(normal-bulk) ||
    c.drops + c.load > cartCapacity * c.trips ||
    (!c.trips && (c.load || c.drops)) ||
    (k.job !== null && !c.load)
  )
    return false;
  if (c.returning !== undefined && (c.returning !== true || k.job !== null))
    return false;
  if (!w.staff && !c.returning) return false;
  if (c.deferred !== undefined) {
    if (
      !c.deferred ||
      typeof c.deferred !== "object" ||
      Array.isArray(c.deferred)
    )
      return false;
    for (const [p, t] of Object.entries(c.deferred))
      if (
        !nat(+p) ||
        String(+p) !== p ||
        +p >= w.land.length ||
        !nat(t) ||
        t > w.time + 100
      )
        return false;
  }
  return true;
}
