import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  hire,
  edit,
  tick,
  setCircuit,
  gate,
  type World,
} from "../src/world.ts";
import { toggleDepot, toggleBranch, branchStock } from "../src/depot.ts";
import { relayStart } from "../src/relay.ts";
import { recallCourier } from "../src/courier.ts";
import { sendBranch } from "../src/branchRun.ts";
import { decode } from "../src/archive.ts";
function until(w: World, f: () => boolean) {
  for (let i = 0; i < 900 && !f(); i++) tick(w);
  assert.ok(f(), JSON.stringify(w.depot));
}
function restore(w: World) {
  return decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
}
function park(type: "茶屋" | "食臺" = "食臺") {
  const w = fresh();
  hire(w, true);
  toggleDepot(w);
  setCircuit(w, true);
  for (const p of [37, 55, 67]) {
    assert.equal(edit(w, p, type), "");
    assert.equal(toggleBranch(w, p), "");
  }
  assert.equal(edit(w, 37, "補料"), "");
  assert.equal(relayStart(w, 37, 55, 10, "入倉"), "");
  until(w, () => !w.depot!.relay && w.keeper!.p === gate && !w.keeper!.t);
  return restore(w);
}
for (const type of ["茶屋", "食臺"] as const)
  for (const qty of [5, 10] as const)
    test(type + "雙車同時調撥 " + qty + " 份，途中讀回及退貨不增減貨", () => {
      let w = park(type);
      assert.equal(sendBranch(w, 55, 37, qty), "");
      assert.ok(toggleBranch(w, 37));
      assert.match(relayStart(w, 55, 67, 5, "出倉"), /外援/);
      assert.equal(relayStart(w, 67, 67, 5, "入倉"), "");
      assert.equal(branchStock(w, 55), 10);
      until(w, () => !!w.depot!.courier?.t && !!w.keeper!.t);
      w = restore(w);
      until(w, () => w.depot!.courier!.qty > 0 && !!w.depot!.courier!.t);
      assert.equal(branchStock(w, 55), 10 - qty);
      assert.equal(branchStock(w, 37), 0);
      w = restore(w);
      const back = restore(w);
      recallCourier(back);
      const loaded = restore(back);
      recallCourier(loaded);
      until(loaded, () => !loaded.depot!.courier);
      assert.equal(branchStock(loaded, 55), 10);
      assert.equal(branchStock(loaded, 37), 0);
      assert.equal(restore(loaded).depot!.crossings, undefined);
      until(
        w,
        () => w.depot!.courier!.job === 37 && w.depot!.courier!.work === 9,
      );
      assert.equal(branchStock(w, 37), 0);
      w = restore(w);
      tick(w);
      assert.equal(branchStock(w, 37), qty);
      w = restore(w);
      until(w, () => !w.depot!.courier && !w.depot!.relay);
      assert.equal(branchStock(w, 67), 5);
      assert.equal(w.finance!.totals.transport, 12);
      assert.equal(restore(w).depot!.crossings, 1);
    });
test("未取貨召回、主車鎖倉、錯類、缺款、假載重與重複退回", () => {
  const w = park();
  assert.equal(edit(w, 38, "茶屋"), "");
  assert.equal(toggleBranch(w, 38), "");
  assert.ok(sendBranch(w, 55, 38, 5));
  assert.ok(sendBranch(w, 55, 55, 5));
  assert.ok(sendBranch(w, 37, 55, 5));
  const cash = w.cash;
  w.cash = 0;
  assert.ok(sendBranch(w, 55, 37, 5));
  w.cash = cash;
  assert.equal(sendBranch(w, 55, 37, 5), "");
  recallCourier(w);
  assert.equal(branchStock(w, 55), 10);
  assert.equal(w.finance!.totals.transport, 12);
  assert.equal(sendBranch(w, 55, 37, 10), "");
  until(w, () => !!w.depot!.courier!.qty);
  for (const bad of [
    { qty: 0 },
    { job: 55 },
    { cross: { from: 55, to: 37, amount: 5, phase: "送達" } },
    { cross: null },
    { feed: "植物" },
  ]) {
    const copy = structuredClone(w);
    Object.assign(copy.depot!.courier!, bad);
    assert.throws(() => restore(copy));
  }
  recallCourier(w);
  until(w, () => !w.depot!.courier);
  const idle = park();
  assert.equal(relayStart(idle, 55, 67, 5, "出倉"), "");
  assert.match(sendBranch(idle, 55, 37, 5), /補給員/);
});
test("分倉滿載拒單，工作區變更將已出倉貨物退回，重派仍可成交", () => {
  const w = park();
  const full = structuredClone(w);
  full.depot!.branches![37].received = 20;
  assert.match(sendBranch(full, 55, 37, 5), /空間/);
  assert.equal(sendBranch(w, 55, 37, 5), "");
  until(w, () => w.depot!.courier!.qty === 5 && !!w.depot!.courier!.t);
  w.workzones = { 補給員: [[55, 55]] };
  tick(w);
  assert.equal(w.depot!.courier!.cross!.phase, "退回");
  until(w, () => !w.depot!.courier);
  assert.equal(branchStock(w, 55), 10);
  assert.equal(branchStock(w, 37), 0);
  delete w.workzones;
  assert.equal(sendBranch(w, 55, 37, 5), "");
  until(w, () => !w.depot!.courier);
  assert.equal(branchStock(restore(w), 37), 5);
  assert.equal(sendBranch(w, 37, 55, 5), "");
  until(w, () => !w.depot!.courier);
  assert.equal(branchStock(restore(w), 55), 10);
  assert.equal(w.depot!.crossings, 2);
});
