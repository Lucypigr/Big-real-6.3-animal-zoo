import { reservedBranch } from "./branchRun.ts";
import {handleParcel,validMealRun,type Parcel} from "./mealRun.ts";
import {
  deliveryPath, atReceiving,
  gate,
  keeperPace,
  move,
  orders,
  receivingEdges,
  x,
  z,
  type World,
} from "./world.ts";
import { branchStock, branchCapacity } from "./depot.ts";
import { assigned } from "./workzones.ts";
import { closing, onShift } from "./shifts.ts";
import { unloadTicks } from "./staffSkill.ts";

// Local stock is already paid for. It never enters the gate's consignment balance.
export type Relay = {
  parcel?: Parcel;
  aid?: true;
  branch?: "入倉" | "出倉";
  amount?: 10; // Five by default, including saves from before cart relays.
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
export function carried(r?: Relay) {
  return !r || r.phase === "取貨" ? 0 : (r.parcel?.qty ?? r.amount ?? portion);
}
export function relayStart(
  w: World,
  from: number,
  to: number,
  amount = portion,
  branch?: Relay["branch"],
) {
  const k = w.keeper,
    d = w.depot;
  if (!d?.active || !w.staff || !k) return "請啟用入口倉並聘請補給員";
  if (d.relay || k.job !== null || k.p !== gate || k.t || k.cart?.returning)
    return "請等補給員回倉並完成退車";
  if (amount !== portion && (amount !== 10 || !k.cart))
    return "十份調撥需先租用巡迴車";
  if (
    !onShift(w, "補給員") ||
    closing(w, "補給員") ||
    w.skills?.補給員?.remaining ||
    w.watch?.incident
  )
    return "請等補給員當班且解除警報";
  if (
    !localStore(w, from) ||
    (from === to && !branch) ||
    w.land[from].type !== w.land[to]?.type
  )
    return "請選兩處同類設施";
  if (orders(k).some((p) => p === from || p === to))
    return "請先取消兩站的補給排程";
  if(branch && reservedBranch(w,branch==="入倉"?to:from))return "外援車正在使用分倉";
  if (branch && !d.branches?.[branch === "入倉" ? to : from])
    return "此站未設分倉";
  if (branch === "入倉" && branchStock(w, to) + amount > branchCapacity)
    return "分倉空間不足";
  if (branch === "出倉" && branchStock(w, from) < amount) return "分倉存量不足";
  if (
    branch !== "出倉" &&
    (w.land[from].stock < amount + 3 || w.land[from].share)
  )
    return "調出站須留三份，並保留親子分享餐";
  if (branch !== "入倉" && w.land[to].stock > 10)
    return "接收站庫存須不超過十份";
  if (!deliveryPath(w, gate, from) || !deliveryPath(w, gate, to))
    return "請檢查兩站工作門與高差";
  k.path = [];
  // At the gate, unused consignments are still in depot.stock.
  // A station transfer must never count as a wholesale delivery.
  if (k.cart) {
    k.cart.load = 0;
    k.cart.local = true;
  }
  d.relay = { from, to, phase: "取貨", work: 0 };
  if (branch) d.relay.branch = branch;
  if (amount === 10) d.relay.amount = 10;
  k.status = "出發調撥";
  return "";
}
// Leave the donor above the normal cart replenishment threshold.
// An aided station can reach at most seven, so it cannot donate straight back.
const donorFloor = 11;
export function autoRelay(w: World, occupied: Map<number, number>) {
  const k = w.keeper;
  if (
    !k ||
    k.requested !== null ||
    k.cart?.returning ||
    !onShift(w, "補給員") ||
    closing(w, "補給員") ||
    w.skills?.補給員?.remaining ||
    w.watch?.incident
  )
    return false;
  const needs: number[] = [],
    donors: number[] = [];
  w.land.forEach((c, p) => {
    if (
      !localStore(w, p) ||
      !assigned(w, "補給員", p) ||
      (k.cart?.deferred?.[p] ?? 0) > w.time
    )
      return;
    if (c.stock <= 2) needs.push(p);
    else if (c.stock >= donorFloor + portion && !c.share) donors.push(p);
  });
  if (!needs.length || (!donors.length && !w.depot?.branches)) return false;
  const priority = (p: number) =>
    (w.land[p].type === "食臺" ? 0 : 3) + w.land[p].stock;
  needs.sort((a, b) => priority(a) - priority(b) || a - b);
  donors.sort((a, b) => w.land[b].stock - w.land[a].stock || a - b);
  for (const type of ["食臺", "茶屋"]) {
    const reachable = (p: number) =>
      w.land[p].type === type && !!deliveryPath(w, gate, p, occupied);
    const to = needs.find(reachable);
    if (to === undefined) continue;
    const reserve = Object.keys(w.depot?.branches ?? {})
      .map(Number)
      .find(
        (p) =>
          !reservedBranch(w,p) && branchStock(w, p) >= portion &&
          assigned(w, "補給員", p) &&
          (k.cart?.deferred?.[p] ?? 0) <= w.time &&
          reachable(p),
      );
    const from = reserve ?? donors.find(reachable);
    if (from === undefined) continue;
    if (
      relayStart(
        w,
        from,
        to,
        portion,
        reserve === undefined ? undefined : "出倉",
      )
    )
      return false;
    w.depot!.relay!.aid = true;
    k.status = "自動支援缺貨站";
    return true;
  }
  return false;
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
    k.status = r.parcel?"食材退回入口":"原站退貨";
  }
}
export function relayTick(w: World, occupied: Map<number, number>) {
  const k = w.keeper!,
    d = w.depot!,
    r = d.relay!;
  const target = r.parcel || r.phase === "送達" ? r.to : r.from;
  if (!atReceiving(w,k.p,target,r.work,occupied)) {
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
  if(r.parcel)return handleParcel(w,r);
  const c = w.land[target],
    amount = r.amount ?? portion;
  if (r.phase === "取貨") {
    if (
      r.aid &&
      (!assigned(w, "補給員", r.from) ||
        !assigned(w, "補給員", r.to) ||
        (!r.branch && c.stock < donorFloor + portion))
    ) {
      cancelRelay(w);
      k.status = "工作區改變或餘量不足，取消支援";
      return;
    }
    if (r.branch === "出倉") {
      if (branchStock(w, r.from) < amount) {
        cancelRelay(w);
        return;
      }
      d.branches![r.from].issued += amount;
    } else if (c.stock < amount + 3 || c.share) {
      cancelRelay(w);
      k.status = "存量不足或留餐，取消調撥";
      return;
    } else c.stock -= amount;
    r.phase = "送達";
    k.status = amount === 10 ? "已取十份" : "已取五份";
  } else {
    // Never reclaim the family slot reserved after dispatch.
    if (
      r.phase === "送達" &&
      r.branch !== "入倉" &&
      c.share &&
      c.stock + amount === 20
    ) {
      cancelRelay(w);
      k.status = "保留親子餐，退回原站";
      return;
    }
    if (r.branch === "入倉" && r.phase === "送達")
      d.branches![target].received += amount;
    else if (r.branch === "出倉" && r.phase === "退回")
      d.branches![target].issued -= amount;
    else {
      c.stock += amount;
      if (c.stock === 20) delete c.share;
    }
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
    (k.cart && (!k.cart.local || k.cart.returning || k.cart.load)) ||
    (r.aid !== undefined &&
      (r.aid !== true || r.amount !== undefined || w.land[r.to]?.stock > 2)) ||
    (r.amount !== undefined && (r.amount !== 10 || !k.cart)) ||
    k.job !== null ||
    k.work ||
    w.skills?.補給員?.remaining
  )
    return false;
  if(r.parcel!==undefined)return validMealRun(w,r);
  if (
    !Number.isInteger(r.from) ||
    !Number.isInteger(r.to) ||
    (r.from === r.to && !r.branch) ||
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
  const amount = r.amount ?? portion;
  if (r.branch !== undefined) {
    if (r.branch === "入倉") {
      if (
        r.aid ||
        !d.branches?.[r.to] ||
        branchStock(w, r.to) + amount > branchCapacity
      )
        return false;
    } else if (r.branch === "出倉") {
      const bin = d.branches?.[r.from];
      if (
        !bin ||
        (r.phase === "取貨"
          ? branchStock(w, r.from) < amount
          : bin.issued < amount ||
            branchStock(w, r.from) + amount > branchCapacity)
      )
        return false;
    } else return false;
  }
  return (
    (r.branch === "入倉" || w.land[r.to].stock <= 10) &&
    (r.phase === "取貨" ||
      ((r.branch === "出倉" || w.land[r.from].stock <= 20 - amount) &&
        !!deliveryPath(w, gate, r.from)))
  );
}
