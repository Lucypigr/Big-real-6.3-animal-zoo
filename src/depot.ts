import { reservedBranch } from "./branchRun.ts";
import { validCourier, type Courier } from "./courier.ts";
import { receivePacks, type Pantry } from "./pantry.ts";
import { type Relay, validRelay, localStore, lockedStore } from "./relay.ts";
import { allocate, openLedger, supplyReserve } from "./finance.ts";
import { closing, onShift } from "./shifts.ts";
import { deliveryPath, orders, gate, type World } from "./world.ts";
export const installation = 120,
  normal = 35,
  bulk = 28,
  lot = 6,
  eta = 180,
  rushFee = 18,
  rushTime = 30;
export type Depot = {
  version: 1;
  active: boolean;
  auto: boolean;
  pantry?: Pantry;
  courier?: Courier;
  crossings?:number;
  relay?: Relay;
  branches?: Record<number, { received: number; issued: number }>;
  mutualAid?: true;
  moved?: number;
  ahead?: true;
  rescue?: true;
  stock: number; // Includes consignments on loan to the keeper until unloading.
  arrivals: number;
  used: number;
  expedited: number;
  order?: { remaining: number; express: boolean };
};
export const deliveryPrice = (w: World) => (w.depot?.active ? bulk : normal);
export function cargo(w: World) {
  const k = w.keeper;
  if (!w.depot?.active || !k) return 0;
  return k.cart?.load ?? Number(k.job !== null);
}
function spend(w: World, n: number) {
  openLedger(w);
  w.cash -= n;
  w.spent += n;
  allocate(w, "construction", n);
}
export const branchCost = 60;
export const branchCapacity = 20;
export function branchStock(w: World, p: number) {
  const b = w.depot?.branches?.[p];
  return b ? b.received - b.issued : 0;
}
export function toggleBranch(w: World, p: number) {
  const d = w.depot;
  if (!d?.active || !Number.isInteger(p) || !localStore(w, p))
    return "請啟用入口倉並選擇食臺或茶屋";
  if (reservedBranch(w,p))return "外援車調撥中";
  if (lockedStore(w, p)) return "調撥中無法變更分倉";
  if (d.branches?.[p]) {
    if (branchStock(w, p)) return "請先清空分倉";
    delete d.branches[p];
    if (!Object.keys(d.branches).length) delete d.branches;
  } else {
    if (!deliveryPath(w, gate, p)) return "分倉須有補給通路";
    if (w.cash < branchCost) return "分倉建設資金不足";
    spend(w, branchCost);
    (d.branches ??= {})[p] = { received: 0, issued: 0 };
  }
  return "";
}
function validBranches(w: World, d: Depot) {
  const completed=d.crossings??0;
  if(d.crossings!==undefined&&(!Number.isSafeInteger(completed)||completed<1||completed*20>w.time))return false;
  const stores = d.branches;
  if (stores === undefined) return true;
  if (!stores || typeof stores !== "object" || Array.isArray(stores))
    return false;
  const entries = Object.entries(stores);
  if (
    !entries.length ||
    w.spent <
      installation +
        entries.length * branchCost +
        d.expedited * rushFee +
        d.used * bulk
  )
    return false;
  let transfers = 0;
  for (const [key, b] of entries) {
    const p = Number(key);
    if (
      !Number.isInteger(p) ||
      String(p) !== key ||
      !localStore(w, p) ||
      !b ||
      ![b.received, b.issued].every(
        (n) => Number.isSafeInteger(n) && n >= 0 && n % 5 === 0,
      ) ||
      b.issued > b.received ||
      b.received - b.issued > branchCapacity
    )
      return false;
    transfers += Math.ceil(b.received / 10) + Math.ceil(b.issued / 10);
  }
  const pending = d.relay?.branch === "出倉" && d.relay.phase !== "取貨";
  // Each completed branch run produces an issue and a receipt.
  const loaded=!!d.courier?.cross&&!!d.courier.qty;
  return transfers <= (d.moved ?? 0) + Number(pending) + 2*completed + Number(loaded);
}
export function toggleDepot(w: World) {
  if (w.depot?.courier) return "請先等外援車回倉";
  if (w.depot?.relay) return "請先完成站間調撥";
  const k = w.keeper;
  if (k && (k.p !== gate || k.t || k.job !== null))
    return "請等補給員回到入口卸車";
  if (!w.depot) {
    if (w.cash < installation) return "入口倉建設資金不足";
    spend(w, installation);
    w.depot = {
      version: 1,
      active: true,
      auto: true,
      stock: lot,
      arrivals: 1,
      used: 0,
      expedited: 0,
    };
  } else w.depot.active = !w.depot.active;
  if (!w.depot.active) {
    delete w.depot.rescue;
    delete w.depot.mutualAid;
  }
  if (k?.cart) {
    k.cart.load = 0;
    delete k.cart.local;
  }
  return "";
}
export function orderLot(w: World, express = false) {
  const d = w.depot;
  if (!d?.active) return "請先啟用入口倉";
  if (d.stock > lot) return "須騰出六箱空間";
  if (d.order && (!express || d.order.remaining <= rushTime))
    return "已有在途訂單";
  if (express) {
    if (w.cash < rushFee) return "快運費不足";
    openLedger(w);
    w.cash -= rushFee;
    w.spent += rushFee;
    allocate(w, "transport", rushFee);
    d.expedited++;
    delete d.rescue;
  }
  d.order = { remaining: express ? rushTime : eta, express };
  return "";
}
export const rescueMinimum = () => supplyReserve + rushFee + bulk;
export function pendingLoads(w: World) {
  const k = w.keeper;
  if (!w.staff || !k) return 0;
  // Stock includes boxes on the truck. Only its current stop is committed.
  return (
    Number(k.job !== null && w.land[k.job].stock <= 10) +
    orders(k).filter((p) => w.land[p].stock <= 10).length
  );
}
export function rescueStatus(w: World) {
  const d = w.depot,
    k = w.keeper;
  if (!d?.active || !d.rescue) return "";
  if (d.relay) return "等候調撥完成";
  if (d.stock) return "尚有庫存";
  if (d.order && d.order.remaining <= rushTime) return "即將到貨，免加急";
  if (!w.staff || !k || k.requested === null) return "等候手動排程";
  if (k.job !== null || k.p !== gate || k.t || k.cart?.returning)
    return "等候回倉";
  if (
    !onShift(w, "補給員") ||
    closing(w, "補給員") ||
    w.skills?.補給員?.remaining ||
    w.watch?.incident
  )
    return "等候當班及安全解除";
  if (w.cash < rescueMinimum()) return "尚缺 $" + (rescueMinimum() - w.cash);
  if (!orders(k).some((p) => w.land[p].stock <= 10 && deliveryPath(w, gate, p)))
    return "查庫存與通路";
  return "可加急";
}
export function depotTick(w: World) {
  const d = w.depot!;
  if (d.pantry) receivePacks(w);
  if (d.order) {
    if (--d.order.remaining === 0) {
      d.stock += lot;
      d.arrivals++;
      delete d.order;
    }
  }
  if (!d.active) return;
  // Upgrade the same shipment, never start a second delivery.
  if (d.rescue && !d.stock && rescueStatus(w) === "可加急") orderLot(w, true);
  if (
    !d.order &&
    d.auto &&
    (d.stock <= lot / 2 ||
      (d.ahead && d.stock <= lot && pendingLoads(w) > d.stock))
  )
    orderLot(w);
}
export function validDepot(w: World) {
  const d = w.depot;
  if (d === undefined) return !w.keeper?.cart?.bulkDrops;
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    !d ||
    d.version !== 1 ||
    !validBranches(w, d) ||
    !validRelay(w) ||
    !validCourier(w) ||
    typeof d.active !== "boolean" ||
    typeof d.auto !== "boolean" ||
    (d.mutualAid !== undefined && (d.mutualAid !== true || !d.active)) ||
    (d.ahead !== undefined && (d.ahead !== true || !d.auto)) ||
    (d.rescue !== undefined && (d.rescue !== true || !d.active)) ||
    ![d.stock, d.used, d.arrivals, d.expedited].every(nat) ||
    !d.arrivals ||
    d.arrivals > 1 + Math.floor(w.time / rushTime) ||
    d.stock > lot * 2 ||
    d.used > w.time ||
    d.stock + d.used !== lot * d.arrivals ||
    d.expedited > d.arrivals - 1 + Number(!!d.order?.express) ||
    w.spent < installation + d.expedited * rushFee + d.used * bulk ||
    cargo(w) > d.stock ||
    (w.keeper?.cart?.bulkDrops ?? 0) > d.used
  )
    return false;
  const o = d.order;
  return (
    o === undefined ||
    !!(
      o &&
      typeof o.express === "boolean" &&
      (!o.express || d.expedited) &&
      nat(o.remaining) &&
      o.remaining > 0 &&
      o.remaining <= (o.express ? rushTime : eta) &&
      d.stock <= lot
    )
  );
}
