import { transferAtEdge, validCross, type Cross } from "./branchRun.ts";
import { allocate, openLedger } from "./finance.ts";
import { balance, feeds, pack } from "./pantry.ts";
import { trayMenus, type Feed } from "./trayMenu.ts";
import { assigned } from "./workzones.ts";
import {
  gate,
  links,
  move,
  route,
  serviceWay,
  receivingEdges, atReceiving, deliveryPath,
  type World,
} from "./world.ts";

export const courierFee = 12,
  courierSpeed = 0.125;
export type Courier = {
  id: -19;
  p: number;
  path: number[];
  t: number;
  job: number | null;
  work: number;
  feed: Feed | "分倉";
  cross?: Cross;
  qty: number;
};
export function pathTo(
  w: World,
  p: number,
  job: number | null,
  occupied?: Map<number, number>,
) {
  if (job!==null) return deliveryPath(w,p,job,occupied,serviceWay);
  return route(
    w,
    p,
    true,
    (d) => d===gate,
    (type, d) => serviceWay(type) && !occupied?.has(d),
  );
}
export function canReturn(w: World, c: Courier) {
  return (
    !!pathTo(w, c.t ? c.path[0] : c.p, null) &&
    (!c.cross || !c.qty || !!pathTo(w, gate, c.cross.from))
  );
}
export function sendCourier(w: World, p: number, feed: Feed) {
  const d = w.depot;
  if (!d?.active) return "請啟用入口倉";
  if (d.courier) return "請等外援車回倉";
  if (w.watch?.incident) return "請先解除警報";
  if (
    !Number.isInteger(p) ||
    w.land[p]?.type !== "食臺" ||
    !trayMenus(w).get(p)?.includes(feed)
  )
    return "請選合適的食臺";
  if (!assigned(w, "補給員", p)) return "食臺不在補給員工作區";
  if (d.relay?.parcel && d.relay.to === p) return "補給員正在此臺處理食材";
  if (d.pantry?.[feed]?.sites?.[p]) return "請先用完或收回臺上食材";
  const qty = Math.min(pack, balance(w, feed).free);
  if (!qty) return "沒有可搬運的食材";
  if (!pathTo(w, gate, p)) return "請檢查工作門與補給通道";
  if (w.cash < courierFee) return "外援車資不足";
  hireCourier(w, p, feed, qty);
  return "";
}
export function hireCourier(
  w: World,
  p: number,
  feed: Courier["feed"],
  qty: number,
) {
  const d = w.depot!;
  openLedger(w);
  w.cash -= courierFee;
  w.spent += courierFee;
  allocate(w, "transport", courierFee);
  d.courier = { id: -19, p: gate, path: [], t: 0, job: p, work: 0, feed, qty };
  return d.courier;
}
export function recallCourier(w: World) {
  const c = w.depot?.courier;
  if (!c || c.job === null) return;
  if (c.cross?.phase === "退回") return;
  if (c.cross && c.qty) {
    c.cross.phase = "退回";
    c.job = c.cross.from;
  } else {
    c.job = null;
    delete c.cross;
  }
  c.work = 0;
  c.path = c.t ? c.path.slice(0, 1) : [];
  if (c.job === null && c.p === gate && !c.t) delete w.depot!.courier;
}
// Staff travel on separate lanes. Mark both ends of a moving cart for animals.
export function courierTick(w: World, occupied: Map<number, number>) {
  const d = w.depot!,
    c = d.courier!;
  if (
    c.job !== null &&
    (w.watch?.incident ||
      !assigned(w, "補給員", c.job) ||
      (c.cross && !assigned(w, "補給員", c.cross.to)))
  )
    recallCourier(w);
  if (!d.courier) return;
  if (!c.t) {
    if (c.job === null && c.p === gate) {
      delete d.courier;
      return;
    }
    if (c.job !== null && atReceiving(w,c.p,c.job,c.work,occupied,serviceWay)) {
      c.path = [];
      if (++c.work === 10) {
        if (c.feed === "分倉") {
          c.work = 0;
          transferAtEdge(w, c);
        } else {
          const bin = d.pantry![c.feed]!;
          if (
            !bin.sites?.[c.job] &&
            trayMenus(w).get(c.job)?.includes(c.feed)
          ) {
            (bin.sites ??= {})[c.job] = c.qty;
            c.qty = 0;
          }
          recallCourier(w);
        }
      }
      occupied.set(c.p, c.id);
      return;
    }
    c.work = 0;
    if (!c.path.length || occupied.has(c.path[0])) {
      c.path = pathTo(w, c.p, c.job, occupied) ?? [];
      if (!c.path.length && c.job !== null && !pathTo(w, c.p, c.job))
        recallCourier(w);
    }
  }
  move(c, courierSpeed);
  if (c.job === null && c.p === gate && !c.t) {
    delete d.courier;
    return;
  }
  occupied.set(c.p, c.id);
  if (c.t) occupied.set(c.path[0], c.id);
}
export function validCourier(w: World) {
  const d = w.depot,
    c = d?.courier;
  if (c === undefined) return true;
  const walk = (p: number) =>
    Number.isInteger(p) && !!w.land[p] && serviceWay(w.land[p].type);
  if (
    !c ||
    !d?.active ||
    c.id !== -19 ||
    (c.feed === "分倉"
      ? !validCross(w, c)
      : c.cross !== undefined ||
        !feeds.includes(c.feed) ||
        !d.pantry?.[c.feed]) ||
    !Number.isInteger(c.qty) ||
    c.qty < 0 ||
    (c.feed !== "分倉" && c.qty > pack) ||
    !walk(c.p) ||
    !Number.isFinite(c.t) ||
    !Number.isInteger(c.t / courierSpeed) ||
    c.t < 0 ||
    c.t >= 1 ||
    !Array.isArray(c.path) ||
    c.path.length >= w.land.length ||
    (c.t && !c.path.length) ||
    !c.path.every(
      (p, i) => walk(p) && links(w, i ? c.path[i - 1] : c.p).includes(p),
    ) ||
    !Number.isInteger(c.work) ||
    c.work < 0 ||
    c.work >= 10 ||
    !canReturn(w, c) ||
    !w.finance ||
    w.finance.totals.transport < courierFee
  )
    return false;
  if (c.job === null) return !c.work && (c.p !== gate || !!c.t);
  if (c.feed === "分倉")
    return (
      !c.work || (!c.path.length && receivingEdges(w, c.job).includes(c.p))
    );
  return (
    Number.isInteger(c.job) &&
    w.land[c.job]?.type === "食臺" &&
    c.qty > 0 &&
    !d.pantry![c.feed]!.sites?.[c.job] &&
    !(d.relay?.parcel && d.relay.to === c.job) &&
    (!c.work || (!c.path.length && receivingEdges(w, c.job).includes(c.p)))
  );
}
