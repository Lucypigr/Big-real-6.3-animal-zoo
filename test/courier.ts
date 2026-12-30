import { test } from "node:test";
import assert from "node:assert/strict";
import {
  demo,
  edit,
  gate,
  tick,
  setCircuit,
  supply,
  receivingEdges,
  type World,
} from "../src/world.ts";
import { toggleDepot } from "../src/depot.ts";
import { requestPack, balance, reservePack } from "../src/pantry.ts";
import { startMealRun } from "../src/mealRun.ts";
import { recallCourier, sendCourier } from "../src/courier.ts";
import { decode } from "../src/archive.ts";
function until(w: World, done: () => boolean) {
  for (let t = 0; t < 1200 && !done(); t++) tick(w);
  assert.ok(done(), JSON.stringify(w.depot));
}
function restore(w: World) {
  return decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
}
function park() {
  const w = demo("錦鯉");
  toggleDepot(w);
  requestPack(w, "顆粒");
  until(w, () => w.time === 30);
  return w;
}
test("兩車同途，普通補給與食材各自入帳，中途與卸貨存讀不重發", () => {
  let w = park();
  assert.equal(setCircuit(w, true), "");
  assert.equal(supply(w, 80), "");
  assert.equal(sendCourier(w, 80, "顆粒"), "");
  assert.equal(reservePack(w, "顆粒"), 0);
  until(w, () => w.depot!.courier!.p !== gate && !!w.depot!.courier!.t);
  assert.ok(w.keeper!.t);
  assert.equal(w.keeper!.job, 80);
  w = restore(w);
  assert.equal(balance(w, "顆粒").free, 0);
  until(w, () => !!w.depot!.courier!.work);
  assert.ok(receivingEdges(w, 80).includes(w.depot!.courier!.p));
  assert.equal(w.depot!.pantry!.顆粒!.sites, undefined);
  w = restore(w);
  until(w, () => w.depot!.courier?.job === null);
  assert.equal(w.depot!.courier!.qty, 0);
  assert.equal(w.depot!.pantry!.顆粒!.sites![80], 4);
  w = restore(w);
  until(w, () => !w.depot!.courier && w.depot!.pantry!.顆粒!.issued > 0);
  assert.ok(w.keeper!.delivered > 0);
  assert.equal(w.finance!.totals.transport, 12);
  assert.equal(w.finance!.totals.care, 30);
  assert.equal(balance(restore(w), "顆粒").free, 0);
});
test("召回保留在途食材，防重派、拆站、重複收費與損壞存檔", () => {
  let w = park();
  const cash = w.cash;
  w.cash = 11;
  assert.match(sendCourier(w, 80, "顆粒"), /車資/);
  w.cash = cash;
  assert.equal(sendCourier(w, 80, "顆粒"), "");
  assert.match(startMealRun(w, 80, "顆粒"), /外援/);
  assert.ok(sendCourier(w, 114, "顆粒"));
  assert.ok(toggleDepot(w));
  assert.match(edit(w, 80, "拆除"), /外援/);
  until(w, () => w.depot!.courier!.p !== gate && !!w.depot!.courier!.t);
  for (const bad of [
    { t: 0.3 },
    { job: 12 },
    { qty: 5 },
    { path: [224] },
    { work: 1 },
    { id: -1 },
    { feed: "魚料" },
  ]) {
    const copy = structuredClone(w);
    Object.assign(copy.depot!.courier!, bad);
    assert.throws(() => restore(copy), JSON.stringify(bad));
  }
  recallCourier(w);
  recallCourier(w);
  w = restore(w);
  assert.equal(balance(w, "顆粒").free, 0);
  until(w, () => !w.depot!.courier);
  assert.equal(balance(w, "顆粒").free, 4);
  assert.equal(w.finance!.totals.transport, 12);
  assert.equal(sendCourier(w, 80, "顆粒"), "");
  assert.equal(w.finance!.totals.transport, 24);
});
test("分區縮小召回，解除後恢復，主車任務不被搶占", () => {
  let w = park();
  assert.equal(startMealRun(w, 80, "顆粒"), "");
  assert.ok(sendCourier(w, 80, "顆粒"));
  w = park();
  assert.equal(sendCourier(w, 80, "顆粒"), "");
  until(w, () => w.depot!.courier!.p !== gate);
  w.workzones = { 補給員: [[7, 7]] };
  tick(w);
  assert.equal(w.depot!.courier!.job, null);
  until(w, () => !w.depot!.courier);
  assert.match(sendCourier(w, 80, "顆粒"), /工作區/);
  delete w.workzones;
  assert.equal(sendCourier(w, 80, "顆粒"), "");
});
test("施工封閉食臺兩側，自動帶回庫存；重開通路後可再派", () => {
  const w = park();
  assert.equal(sendCourier(w, 80, "顆粒"), "");
  until(w, () => w.depot!.courier!.p !== gate);
  assert.equal(edit(w, 79, "圍欄"), "");
  assert.equal(edit(w, 95, "圍欄"), "");
  until(w, () => w.depot!.courier?.job === null);
  assert.equal(balance(w, "顆粒").free, 0);
  until(w, () => !w.depot!.courier);
  assert.equal(balance(w, "顆粒").free, 4);
  assert.match(sendCourier(w, 80, "顆粒"), /通道/);
  assert.equal(edit(w, 79, "拆除"), "");
  assert.equal(sendCourier(w, 80, "顆粒"), "");
});
