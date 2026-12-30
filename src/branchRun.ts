import { branchStock, branchCapacity } from "./depot.ts";
import { assigned } from "./workzones.ts";
import { gate, type World } from "./world.ts";
import { courierFee, pathTo, hireCourier, type Courier } from "./courier.ts";

export type Cross = {
  from: number;
  to: number;
  amount: 5 | 10;
  phase: "取貨" | "送達" | "退回";
};
export function reservedBranch(w: World, p: number) {
  const r = w.depot?.courier?.cross;
  return !!r && (r.from === p || r.to === p);
}
function keeperUses(w: World, p: number) {
  const r = w.depot?.relay;
  return r?.branch === "入倉"
    ? r.to === p
    : r?.branch === "出倉" && r.from === p;
}
function pair(w: World, from: number, to: number) {
  const bins = w.depot?.branches;
  return (
    Number.isInteger(from) &&
    Number.isInteger(to) &&
    from !== to &&
    !!bins?.[from] &&
    !!bins[to] &&
    w.land[from]?.type === w.land[to]?.type
  );
}
export function sendBranch(w: World, from: number, to: number, amount: 5 | 10) {
  const d = w.depot;
  if (!d?.active) return "請啟用入口倉";
  if (d.courier) return "請等外援車回倉";
  if (w.watch?.incident) return "請先解除警報";
  if (!pair(w, from, to)) return "請選兩座同類分倉";
  if (keeperUses(w, from) || keeperUses(w, to)) return "補給員正在使用分倉";
  if (amount !== 5 && amount !== 10) return "每趟五份或十份";
  if (branchStock(w, from) < amount) return "分倉存量不足";
  if (branchStock(w, to) + amount > branchCapacity) return "接收分倉空間不足";
  for (const p of [from, to]) {
    if (!assigned(w, "補給員", p)) return "分倉不在工作區";
    if (!pathTo(w, gate, p)) return "請檢查兩倉補給通路";
  }
  if (w.cash < courierFee) return "外援車資不足";
  const c = hireCourier(w, from, "分倉", 0);
  c.cross = { from, to, amount, phase: "取貨" };
  return "";
}
// Keep both bins locked until unloading. A recall after pickup reverses the
// original issue at the donor's service edge, never at the entrance.
export function transferAtEdge(w: World, c: Courier) {
  const d = w.depot!,
    r = c.cross!,
    bins = d.branches!;
  if (r.phase === "取貨") {
    bins[r.from].issued += r.amount;
    c.qty = r.amount;
    c.job = r.to;
    r.phase = "送達";
  } else {
    if (r.phase === "退回") bins[r.from].issued -= r.amount;
    else {
      bins[r.to].received += r.amount;
      d.crossings = (d.crossings ?? 0) + 1;
    }
    c.qty = 0;
    c.job = null;
    delete c.cross;
  }
}
export function validCross(w: World, c: Courier) {
  const r = c.cross;
  if (r === undefined) return c.job === null && c.qty === 0;
  if (
    !r ||
    !pair(w, r.from, r.to) ||
    keeperUses(w, r.from) ||
    keeperUses(w, r.to) ||
    !["取貨", "送達", "退回"].includes(r.phase) ||
    (r.amount !== 5 && r.amount !== 10) ||
    c.job !== (r.phase === "送達" ? r.to : r.from) ||
    branchStock(w, r.to) + r.amount > branchCapacity
  )
    return false;
  return r.phase === "取貨"
    ? c.qty === 0 && branchStock(w, r.from) >= r.amount
    : c.qty === r.amount &&
        w.depot!.branches![r.from].issued >= r.amount &&
        branchStock(w, r.from) + r.amount <= branchCapacity;
}
