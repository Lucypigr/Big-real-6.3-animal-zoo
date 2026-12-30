import { balance, feeds } from "./pantry.ts";
import { cancelRelay, type Relay } from "./relay.ts";
import { closing, onShift } from "./shifts.ts";
import { unloadTicks } from "./staffSkill.ts";
import { feedFor, trayMenus, type Feed } from "./trayMenu.ts";
import { assigned } from "./workzones.ts";
import {
  deliveryPath,
  gate,
  orders,
  receivingEdges,
  type World,
} from "./world.ts";
import { logEvent } from "./journal.ts";
import { satietyTicks } from "./nutrition.ts";

export type Parcel = { feed: Feed; qty: number };
export function startMealRun(w: World, p: number, feed: Feed, collect = false) {
  const k = w.keeper,
    d = w.depot;
  if (!k || !w.staff || !d?.active) return "請啟用入口倉並聘請補給員";
  if (d.courier?.job === p) return "外援車正在此臺配送";
  if (d.relay || k.job !== null || k.p !== gate || k.t || k.cart?.returning)
    return "請等補給員回到入口";
  if (
    !onShift(w, "補給員") ||
    closing(w, "補給員") ||
    w.skills?.補給員?.remaining ||
    w.watch?.incident
  )
    return "請等補給員當班且解除警報";
  if (!Number.isInteger(p) || w.land[p]?.type !== "食臺") return "請選食臺";
  if (orders(k).includes(p)) return "請先取消本站補給排程";
  if (!assigned(w, "補給員", p)) return "食臺不在補給員工作區";
  if (!deliveryPath(w, gate, p)) return "請檢查工作門和高差";
  const at = d.pantry?.[feed]?.sites?.[p] ?? 0;
  if (!collect && !trayMenus(w).get(p)?.includes(feed))
    return "沒有能到這座食臺的對應動物";
  if (!collect && at) return "請先用完或收回臺上食材";
  const qty = collect ? at : Math.min(4, balance(w, feed).free);
  if (!qty) return "沒有可搬運的食材";
  k.path = [];
  if (k.cart) {
    k.cart.load = 0;
    k.cart.local = true;
  }
  d.relay = {
    from: gate,
    to: p,
    phase: collect ? "取貨" : "送達",
    work: 0,
    parcel: { feed, qty },
  };
  k.status = collect ? "前往收回食材" : "配送加強餐";
  return "";
}
export function validMealRun(w: World, r: Relay) {
  const parcel = r.parcel;
  if (
    !parcel ||
    r.branch !== undefined ||
    r.amount !== undefined ||
    r.aid !== undefined ||
    !feeds.includes(parcel.feed) ||
    !Number.isInteger(parcel.qty) ||
    parcel.qty < 1 ||
    parcel.qty > 4 ||
    r.from !== gate ||
    !Number.isInteger(r.to) ||
    w.land[r.to]?.type !== "食臺" ||
    !w.depot?.pantry?.[parcel.feed] ||
    orders(w.keeper).includes(r.to) ||
    !["取貨", "送達", "退回"].includes(r.phase) ||
    !Number.isInteger(r.work) ||
    r.work < 0 ||
    r.work >= unloadTicks(w)
  )
    return false;
  const k = w.keeper!;
  if (
    r.work &&
    (r.phase === "退回" ||
      k.path.length ||
      !receivingEdges(w, r.to).includes(k.p))
  )
    return false;
  const at = w.depot.pantry[parcel.feed]!.sites?.[r.to] ?? 0;
  return r.phase === "取貨" ? at === parcel.qty : at === 0;
}
// Called on the actual service edge after the keeper has completed unloading.
export function handleParcel(w: World, r: Relay) {
  const d = w.depot!,
    k = w.keeper!,
    { feed, qty } = r.parcel!;
  const bin = d.pantry![feed]!;
  if (
    !assigned(w, "補給員", r.to) ||
    (r.phase === "送達" && !trayMenus(w).get(r.to)?.includes(feed))
  ) {
    cancelRelay(w);
    k.status = "工作區或食性改變，取消食材任務";
    return;
  }
  if (r.phase === "取貨") {
    delete bin.sites![r.to];
    if (!Object.keys(bin.sites!).length) delete bin.sites;
    r.phase = "退回";
    k.status = "食材運回入口";
  } else {
    (bin.sites ??= {})[r.to] = qty;
    delete d.relay;
    k.status = "食材已送達";
  }
}
// Individual orders take priority. Never spend two supplements on one meal.
export function serveLocal(w: World, p: number, a: World["animals"][number]) {
  const d = w.depot!,
    f = feedFor(a.species),
    b = d.pantry![f],
    r = d.relay;
  if (
    !b?.sites?.[p] ||
    (r?.phase === "取貨" && r.to === p && r.parcel?.feed === f)
  )
    return;
  if (!--b.sites[p]) delete b.sites[p];
  if (!Object.keys(b.sites).length) delete b.sites;
  b.issued++;
  a.mealPlan = satietyTicks;
  logEvent(a, w.time, "食臺加強餐", p);
}
