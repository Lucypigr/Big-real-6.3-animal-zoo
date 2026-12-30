import {
  deliveryPath,
  gate,
  keeperPace,
  move,
  orders,
  receivingEdges,
  x,
  z,
  type World,
} from "./world.ts";
import { closing, onShift } from "./shifts.ts";
import { unloadTicks } from "./staffSkill.ts";

// Local stock is already paid for. It never enters the gate's consignment balance.
export type Relay = {
  from: number;
  to: number;
  phase: "取貨" | "送達" | "退回";
  work: number;
};
export const portion = 5;
export function localStore(w: World, p: number) {
  const type = w.land[p]?.type;
  return type === "食臺" || type === "茶屋";
}
export const label = (w: World, p: number) =>
  w.land[p].type + " " + (x(p) + 1) + "," + (z(p) + 1);
export function lockedStore(w: World, p: number) {
  const r = w.depot?.relay;
  return !!r && (r.from === p || r.to === p);
}
export function relayStart(w: World, from: number, to: number) {
  const k = w.keeper,
    d = w.depot;
  if (!d?.active || !w.staff || !k) return "請啟用入口倉並聘請補給員";
  if (d.relay || k.job !== null || k.p !== gate || k.t || k.cart)
    return "請等補給員空車回倉並退租巡迴車";
  if (
    !onShift(w, "補給員") ||
    closing(w, "補給員") ||
    w.skills?.補給員?.remaining ||
    w.watch?.incident
  )
    return "請等補給員當班且解除警報";
  if (
    !localStore(w, from) ||
    from === to ||
    w.land[from].type !== w.land[to]?.type
  )
    return "請選兩處同類設施";
  if (orders(k).some((p) => p === from || p === to))
    return "請先取消兩站的補給排程";
  if (w.land[from].stock < 8 || w.land[from].share)
    return "調出站須留三份，並保留親子分享餐";
  if (w.land[to].stock > 10) return "接收站庫存須不超過十份";
  if (!deliveryPath(w, gate, from) || !deliveryPath(w, gate, to))
    return "請檢查兩站工作門與高差";
  k.path = [];
  d.relay = { from, to, phase: "取貨", work: 0 };
  k.status = "出發調撥";
  return "";
}
export function cancelRelay(w: World) {
  const d = w.depot,
    r = d?.relay,
    k = w.keeper;
  if (!d || !r || !k) return;
  k.path = k.t ? k.path.slice(0, 1) : [];
  if (r.phase === "取貨") {
    delete d.relay;
    k.status = "調撥已取消";
    return;
  }
  if (r.phase !== "退回") {
    r.phase = "退回";
    r.work = 0;
    k.status = "原站退貨";
  }
}
export function relayTick(w: World, occupied: Map<number, number>) {
  const k = w.keeper!,
    d = w.depot!,
    r = d.relay!;
  const target = r.phase === "送達" ? r.to : r.from;
  if (!receivingEdges(w, target).includes(k.p)) {
    r.work = 0;
    if (!k.path.length || occupied.has(k.path[0])) {
      const path = deliveryPath(w, k.p, target, occupied);
      if (!path) {
        k.path = [];
        if (!deliveryPath(w, k.p, target)) {
          cancelRelay(w);
          return;
        }
        k.status = "調撥等待讓路";
        return;
      }
      k.path = path;
    }
    k.status = "調撥" + r.phase + "途中";
    move(k, keeperPace(k));
    return;
  }
  k.path = [];
  k.status = "調撥" + r.phase + "中";
  if (++r.work < unloadTicks(w)) return;
  r.work = 0;
  const c = w.land[target];
  if (r.phase === "取貨") {
    if (c.stock < 8 || c.share) {
      cancelRelay(w);
      k.status = "存量不足或留餐，取消調撥";
      return;
    }
    c.stock -= portion;
    r.phase = "送達";
    k.status = "已取五份";
  } else {
    c.stock += portion;
    if (c.stock === 20) delete c.share;
    k.status = r.phase === "退回" ? "退貨完成" : "調撥完成";
    if (r.phase === "送達") d.moved = (d.moved ?? 0) + 1;
    delete d.relay;
  }
}
export function validRelay(w: World) {
  const d = w.depot,
    r = d?.relay,
    k = w.keeper;
  if (
    d?.moved !== undefined &&
    (!Number.isSafeInteger(d.moved) || d.moved < 1 || d.moved > w.time / 10)
  )
    return false;
  if (r === undefined) return true;
  if (
    !r ||
    !d?.active ||
    !w.staff ||
    !k ||
    k.cart ||
    k.job !== null ||
    k.work ||
    w.skills?.補給員?.remaining
  )
    return false;
  if (
    !Number.isInteger(r.from) ||
    !Number.isInteger(r.to) ||
    r.from === r.to ||
    !localStore(w, r.from) ||
    w.land[r.from].type !== w.land[r.to]?.type ||
    orders(k).some((p) => lockedStore(w, p))
  )
    return false;
  if (
    !["取貨", "送達", "退回"].includes(r.phase) ||
    !Number.isInteger(r.work) ||
    r.work < 0 ||
    r.work >= unloadTicks(w)
  )
    return false;
  if (
    r.work &&
    (k.path.length ||
      !receivingEdges(w, r.phase === "送達" ? r.to : r.from).includes(k.p))
  )
    return false;
  return (
    w.land[r.to].stock <= 10 &&
    (r.phase === "取貨" ||
      (w.land[r.from].stock <= 15 && !!deliveryPath(w, gate, r.from)))
  );
}
