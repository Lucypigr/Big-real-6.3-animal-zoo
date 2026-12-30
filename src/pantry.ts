import { allocate, supplyReserve } from "./finance.ts";
import { feedFor } from "./trayMenu.ts";
import { mealPrices, type Feed } from "./mealPrices.ts";
import type { World } from "./world.ts";

export const feeds = Object.keys(mealPrices) as Feed[];
export const pack = 4,
  transit = 30;
export const packPrice = (f: Feed) => mealPrices[f] * 3;
type Bin = {
  sites?: Record<number, number>;
  received: number;
  issued: number;
  remaining?: number;
  declined?: true;
  // While enabled, this bin can only have a policy shipment in flight.
  refills?: number;
};
export type Pantry = Partial<Record<Feed, Bin>>;

export function balance(w: World, f: Feed) {
  const b = w.depot?.pantry?.[f];
  const stock = b ? b.received - b.issued : 0;
  let held = 0,
    eligible = 0;
  for (const a of w.animals) {
    if (feedFor(a.species) !== f) continue;
    if (a.pantryMeal) held++;
    if (!a.mealPlan) eligible++;
  }
  const r = w.depot?.relay;
  const away = r?.parcel?.feed === f && r.phase !== "取貨" ? r.parcel.qty : 0;
  const extra = w.depot?.courier;
  const cargo = extra?.feed === f ? extra.qty : 0;
  const staged = b?.sites
    ? Object.values(b.sites).reduce((n, x) => n + x, 0)
    : 0;
  return { stock, held, free: stock - held - away - cargo - staged, eligible };
}

export const refillLimit = 3;
export function committedMeals(w: World) {
  return feeds.reduce(
    (sum, f) => sum + (w.depot?.pantry?.[f]?.remaining ? packPrice(f) : 0),
    0,
  );
}
export function refillHold(w: World, f: Feed) {
  const b = w.depot?.pantry?.[f];
  if (!b?.refills) return "";
  if (!w.depot?.active) return "停倉暫緩";
  if (b.received - b.issued > pack) return "等候空間";
  if (balance(w, f).free > 1) return "庫存充足";
  // Protect other food commitments both at dispatch and at settlement.
  const due = committedMeals(w) + (b.remaining ? 0 : packPrice(f));
  if (w.cash < due + supplyReserve) return "保留周轉金";
  return "";
}
export function toggleRefill(w: World, f: Feed) {
  const d = w.depot;
  const current = d?.pantry?.[f];
  if (current?.refills) {
    delete current.remaining;
    delete current.refills;
    return "";
  }
  if (!d?.active) return "請先啟用入口倉";
  if (current?.remaining) return "請先等候或撤回手動訂單";
  const b = ((d.pantry ??= {})[f] ??= { received: 0, issued: 0 });
  delete b.declined;
  b.refills = refillLimit;
  return "";
}

// A consignment is independent of keeper cargo. The supplier settles at
// the entrance, even if the player switches back to regular supply in transit.
export function requestPack(w: World, f: Feed) {
  const d = w.depot;
  if (!d?.active) return "請先啟用入口倉";
  const current = d.pantry?.[f];
  if (current?.remaining) return "已有在途食材";
  if (current?.refills) return "請先停止自動補貨";
  if (current && current.received - current.issued > pack)
    return "請先騰出四份空間";
  if (w.cash < packPrice(f)) return "食材經費不足";
  const b = ((d.pantry ??= {})[f] ??= { received: 0, issued: 0 });
  delete b.declined;
  b.remaining = transit;
  return "";
}
export function cancelPack(w: World, f: Feed) {
  const b = w.depot?.pantry?.[f];
  if (!b?.remaining) return "沒有在途食材";
  delete b.remaining;
  delete b.refills;
  return "";
}
export function receivePacks(w: World) {
  const pantry = w.depot!.pantry!;
  for (const f of feeds) {
    const b: Bin | undefined = pantry[f];
    if (!b) continue;
    if (!b.remaining) {
      if (b.refills && w.time % 10 === 0 && !refillHold(w, f))
        b.remaining = transit;
      continue;
    }
    if (b.remaining > 1) {
      b.remaining--;
      continue;
    }
    if (b.refills) {
      // A released reservation or a closed store can make an incoming lot unnecessary.
      if (refillHold(w, f)) {
        delete b.remaining;
        continue;
      }
      if (!--b.refills) delete b.refills;
    }
    delete b.remaining;
    const price = packPrice(f);
    if (w.cash < price) {
      b.declined = true;
      continue;
    }
    w.cash -= price;
    w.spent += price;
    allocate(w, "care", price);
    b.received += pack;
  }
}
export function reservePack(w: World, f: Feed) {
  let count = 0;
  const { free } = balance(w, f);
  for (const a of w.animals) {
    if (count >= free) break;
    if (a.mealPlan || feedFor(a.species) !== f) continue;
    a.mealPlan = -1;
    a.pantryMeal = true;
    count++;
  }
  return count;
}
// Only release unpaid service reservations for stock already on hand.
// Retail orders and meals already served are separate commitments.
export function releasePack(w: World, f: Feed) {
  let count = 0;
  for (const a of w.animals) {
    if (!a.pantryMeal || feedFor(a.species) !== f) continue;
    delete a.pantryMeal;
    delete a.mealPlan;
    count++;
  }
  return count;
}
export function validPantry(w: World) {
  const pantry = w.depot?.pantry;
  if (pantry === undefined)
    return !w.animals.some((a) => a.pantryMeal !== undefined);
  if (
    !pantry ||
    typeof pantry !== "object" ||
    Array.isArray(pantry) ||
    Object.keys(pantry).some((k) => !feeds.includes(k as Feed))
  )
    return false;
  let cost = 0;
  for (const f of feeds) {
    const b: Bin | undefined = pantry[f];
    if (b === undefined) {
      if (w.animals.some((a) => a.pantryMeal && feedFor(a.species) === f))
        return false;
      continue;
    }
    if (
      !b ||
      typeof b !== "object" ||
      (b.refills !== undefined &&
        (!Number.isSafeInteger(b.refills) ||
          b.refills < 1 ||
          b.refills > refillLimit ||
          b.received < (refillLimit - b.refills) * pack ||
          b.declined !== undefined)) ||
      !Number.isSafeInteger(b.received) ||
      !Number.isSafeInteger(b.issued) ||
      b.received < 0 ||
      b.issued < 0 ||
      b.received % pack !== 0 ||
      (b.declined !== undefined &&
        (b.declined !== true || b.remaining !== undefined)) ||
      (b.remaining !== undefined &&
        (!Number.isSafeInteger(b.remaining) ||
          b.remaining < 1 ||
          b.remaining > transit))
    )
      return false;
    if (b.sites !== undefined) {
      if (!b.sites || typeof b.sites !== "object" || Array.isArray(b.sites))
        return false;
      for (const [key, qty] of Object.entries(b.sites)) {
        const p = Number(key);
        if (
          !Number.isInteger(p) ||
          String(p) !== key ||
          w.land[p]?.type !== "食臺" ||
          !Number.isInteger(qty) ||
          qty < 1 ||
          qty > 4
        )
          return false;
      }
    }
    const { free, stock } = balance(w, f);
    if (
      free < 0 ||
      stock > (b.remaining ? pack : 2 * pack) ||
      (b.received / pack) * transit +
        (b.remaining ? transit - b.remaining : 0) >
        w.time
    )
      return false;
    cost += (b.received / pack) * packPrice(f);
  }
  return cost <= w.spent && (!w.finance || cost <= w.finance.totals.care);
}
