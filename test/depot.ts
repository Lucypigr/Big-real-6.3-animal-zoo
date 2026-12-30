import { test } from "node:test";
import assert from "node:assert/strict";
import { safeHarbour, riverPark } from "../src/riverPark.ts";
import { decode } from "../src/archive.ts";
import { installation, toggleDepot, orderLot, deliveryPrice, cargo } from "../src/depot.ts";
import { borrow, statement } from "../src/finance.ts";
import { drillForecast } from "../src/drillForecast.ts";
import {
  fresh,
  edit,
  tick,
  supply,
  cancelSupply,
  setCircuit,
  hire,
  gate,
  type World,
} from "../src/world.ts";
const restore = (w: World) =>
  decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
function until(w: World, f: () => boolean, n = 1000) {
  for (let i = 0; i < n && !f(); i++) tick(w);
  assert.ok(f(), JSON.stringify([w.time, w.keeper, w.depot]));
}
test("安全港從副本報價，拒絕覆蓋及不足預算，疏散試算不扣款", () => {
  const blank = fresh(),
    before = structuredClone(blank);
  const w = safeHarbour(blank).world!;
  assert.deepEqual(blank, before);
  assert.equal(w.cash, 257);
  assert.ok(safeHarbour(w).error);
  const poor = { ...blank, cash: 5742 };
  assert.ok(safeHarbour(poor).error);
  assert.equal(poor.cash, 5742);
  w.open = true;
  until(w, () => w.time === 234);
  const copy = structuredClone(w);
  const r = drillForecast(w);
  assert.deepEqual(w, copy);
  assert.equal(r.minimum, -201);
  assert.equal(r.refuge, 8);
  assert.equal(r.complete, true);
  assert.ok(drillForecast(blank).error);
});
test("寄售、快運取代原單、切換供應、損壞存檔", () => {
  const w = fresh();
  w.cash = 119;
  assert.ok(toggleDepot(w));
  assert.equal(w.depot, undefined);
  const v = safeHarbour(fresh()).world!;
  const cash = v.cash;
  assert.equal(orderLot(v), "");
  assert.ok(orderLot(v));
  assert.equal(orderLot(v, true), "");
  assert.ok(orderLot(v, true));
  assert.equal(v.cash, cash - 18);
  assert.equal(toggleDepot(v), "");
  assert.equal(deliveryPrice(v), 35);
  until(v, () => v.time === 29);
  assert.equal(v.depot!.stock, 6);
  const loaded = restore(v);
  tick(loaded);
  assert.equal(loaded.depot!.stock, 12);
  assert.equal(toggleDepot(loaded), "");
  assert.ok(orderLot(loaded));
  assert.equal(deliveryPrice(loaded), 28);
  assert.equal(statement(loaded).closing, loaded.cash);
  for (const patch of [
    { used: 1 },
    { stock: 13 },
    { order: { remaining: 1, express: false } },
    { expedited: 500 },
    { active: 1 },
  ]) {
    const bad = structuredClone(loaded);
    Object.assign(bad.depot!, patch);
    assert.throws(() => restore(bad));
  }
});
for (const cart of [false, true])
  test("卸貨才扣款、返回及退車保留貨物 " + cart, () => {
    const w = riverPark(fresh(), true).world!;
    assert.equal(toggleDepot(w), "");
    if (cart) assert.equal(setCircuit(w, true), "");
    const p = 79;
    w.land[p].stock = 1;
    assert.equal(supply(w, p), "");
    until(w, () => w.keeper!.t > 0);
    assert.equal(cargo(w), cart ? 6 : 1);
    assert.ok(toggleDepot(w));
    cancelSupply(w, p);
    hire(w, false);
    until(w, () => !w.keeper);
    assert.equal(w.depot!.stock, 6);
    assert.equal(w.depot!.used, 0);
    hire(w, true);
    if (cart) assert.equal(setCircuit(w, true), "");
    assert.equal(supply(w, p), "");
    until(w, () => w.keeper!.work > 0);
    const next = restore(w);
    until(next, () => next.depot!.used === 1);
    assert.equal(next.depot!.stock, 5);
    assert.equal(next.finance!.totals.deliveries[p], 28);
    assert.equal(next.keeper!.delivered, 1);
    assert.deepEqual(next, restore(next));
  });
test("入口缺貨暫停並保留手動排程，到貨後取貨", () => {
  const w = fresh();
  assert.equal(edit(w, 22, "步道"), "");
  assert.equal(edit(w, 37, "茶屋"), "");
  hire(w, true);
  toggleDepot(w);
  w.depot!.auto = false;
  for (let i = 0; i < 6; i++) {
    w.land[37].stock = 0;
    assert.equal(supply(w, 37), "");
    until(w, () => w.depot!.used === i + 1);
  }
  w.land[37].stock = 0;
  assert.equal(supply(w, 37), "");
  until(w, () => w.keeper!.status.includes("缺貨"));
  assert.equal(w.keeper!.p, gate);
  assert.equal(w.keeper!.requested, 37);
  assert.equal(orderLot(w), "");
  for (let n = 0; n < 179; n++) tick(w);
  assert.equal(w.depot!.used, 6);
  assert.equal(w.keeper!.job, null);
  until(w, () => w.depot!.used === 7);
  assert.equal(w.depot!.stock, 5);
  assert.deepEqual(w, restore(w));
});

test("封園期間耗盡現金，待款不消耗庫存，復園還能繼續配送", () => {
  const w = riverPark(fresh(), true).world!;
  toggleDepot(w);
  w.depot!.auto = false;
  for (let i = 0; i < 6; i++) {
    w.land[79].stock = 0;
    assert.equal(supply(w, 79), "");
    until(w, () => w.depot!.used === i + 1 || w.keeper?.status === "待款 $28");
    if (w.keeper?.status === "待款 $28") break;
  }
  const low = restore(w);
  assert.equal(low.keeper!.status, "待款 $28");
  assert.equal(low.depot!.stock, 1);
  assert.equal(low.keeper!.requested, 79);
  low.open = true;
  until(low, () => low.depot!.stock === 0, 2400);
  assert.equal(low.depot!.used, 6);
  assert.equal(statement(low).closing, low.cash);
});

import estates from "../src/estate.json" with { type: "json" };
import { pendingLoads, rescueMinimum, rescueStatus } from "../src/depot.ts";
import { supplyAll } from "../src/world.ts";
function seven() {
  const w = restore(estates[0] as unknown as World);
  assert.equal(toggleDepot(w), "");
  assert.equal(supplyAll(w).added.length, 7);
  return w;
}
test("八景園七站含在途只計一次，開啟預訂可提早收貨，不預扣卸貨費", () => {
  const w = seven();
  const base = restore(w);
  w.depot!.ahead = true;
  const live = restore(w);
  tick(base);
  tick(live);
  assert.equal(pendingLoads(live), 7);
  assert.equal(live.cash, base.cash);
  assert.equal(base.depot!.order, undefined);
  assert.equal(live.depot!.order?.remaining, 180);
  until(live, () => live.depot!.arrivals === 2);
  until(base, () => base.depot!.arrivals === 2);
  assert.equal(live.time - w.time, 181);
  assert.equal(base.time - w.time, 823);
  assert.equal(live.depot!.stock + live.depot!.used, 12);
  const fewer = seven();
  fewer.depot!.ahead = true;
  cancelSupply(fewer, 129);
  tick(fewer);
  assert.equal(fewer.depot!.order, undefined);
});
test("缺貨加急只收一次，保留貨款與周轉金，跨存讀後實際送達第七站", () => {
  const w = seven();
  w.depot!.auto = false;
  w.depot!.rescue = true;
  until(w, () => w.depot!.stock === 0, 1600);
  const prior = restore(w);
  const cash = w.cash;
  const low = structuredClone(w);
  low.cash = rescueMinimum() - 1;
  assert.match(rescueStatus(low), /尚缺 \$1/);
  tick(low);
  assert.equal(low.depot!.expedited, 0);
  assert.ok(low.depot!.rescue);
  low.cash++;
  tick(low);
  assert.equal(low.depot!.expedited, 1);
  assert.equal(low.cash, rescueMinimum() - 18);
  const cancelled = structuredClone(w);
  cancelSupply(cancelled, 129);
  tick(cancelled);
  assert.equal(cancelled.depot!.order, undefined);
  assert.equal(cancelled.cash, cash);
  assert.equal(toggleDepot(cancelled), "");
  assert.equal(cancelled.depot!.rescue, undefined);
  assert.equal(orderLot(prior), "");
  tick(prior);
  assert.deepEqual(prior.depot!.order, { remaining: 30, express: true });
  assert.equal(prior.depot!.rescue, undefined);
  assert.equal(prior.cash, cash - 18);
  const live = restore(prior);
  until(live, () => live.depot!.arrivals === 2);
  assert.equal(live.time - prior.time, 30);
  assert.equal(live.keeper!.job, 129);
  assert.equal(live.depot!.used, 6);
  until(live, () => live.depot!.used === 7);
  assert.equal(live.depot!.stock, 5);
  assert.equal(live.depot!.expedited, 1);
  assert.ok(live.land[129].stock > 0);
  assert.equal(statement(live).closing, live.cash);
  assert.deepEqual(restore(live), live);
});
test("拒絕不相容的訂貨設定，近抵倉的普運不扣加急費", () => {
  const w = seven();
  for (const patch of [
    { rescue: 1 },
    { ahead: "yes" },
    { auto: false, ahead: true },
    { active: false, rescue: true },
  ]) {
    const bad = structuredClone(w);
    Object.assign(bad.depot!, patch);
    assert.throws(() => restore(bad));
  }
  w.depot!.auto = false;
  until(w, () => w.depot!.used === 6, 1600);
  assert.equal(orderLot(w), "");
  until(w, () => w.depot!.order?.remaining === 31);
  w.depot!.rescue = true;
  tick(w);
  assert.equal(w.depot!.expedited, 0);
  assert.equal(w.depot!.order?.remaining, 30);
  assert.equal(w.depot!.rescue, true);
});

test("排程後封路不花快運費，恢復工作門再加急", () => {
  const w = fresh();
  assert.equal(edit(w, 37, "茶屋"), "");
  hire(w, true);
  assert.equal(toggleDepot(w), "");
  w.depot!.auto = false;
  for (let i = 0; i < 6; i++) {
    w.land[37].stock = 0;
    assert.equal(supply(w, 37), "");
    until(w, () => w.depot!.used === i + 1);
  }
  until(w, () => w.keeper!.p === gate);
  w.land[37].stock = 0;
  assert.equal(supply(w, 37), "");
  for (const p of [36, 38, 52, 22]) assert.equal(edit(w, p, "圍欄"), "");
  w.depot!.rescue = true;
  const cash = w.cash;
  assert.equal(rescueStatus(w), "查庫存與通路");
  tick(w);
  assert.equal(w.cash, cash);
  assert.equal(w.depot!.order, undefined);
  assert.equal(edit(w, 22, "工作門"), "");
  tick(w);
  assert.equal(w.depot!.expedited, 1);
  until(w, () => w.depot!.used === 7);
  assert.equal(w.land[37].stock, 10);
});

import { autoRelay, cancelRelay, relayStart } from "../src/relay.ts";
import { setShift } from "../src/shifts.ts";
import { trainStaff } from "../src/staffSkill.ts";
function pair(type: "食臺" | "茶屋" = "食臺") {
  const w = fresh();
  hire(w, true);
  assert.equal(toggleDepot(w), "");
  for (const p of [37, 55]) assert.equal(edit(w, p, type), "");
  assert.equal(edit(w, 37, "補料"), "");
  w.land[55].stock = 4;
  assert.equal(relayStart(w, 37, 55), "");
  return w;
}
for (const type of ["食臺", "茶屋"] as const)
  test(type + "站間調撥需到兩站，存讀及班次切換不重扣", () => {
    const w = pair(type);
    const initial = w.cash;
    until(w, () => w.depot!.relay!.work === 1);
    assert.equal(w.land[37].stock, 20);
    assert.equal(w.land[55].stock, 4);
    assert.match(edit(w, 37, "拆除"), /調撥/);
    assert.match(edit(w, 55, "補料"), /調撥/);
    assert.ok(toggleDepot(w));
    assert.ok(setCircuit(w, true));
    assert.ok(supply(w, 55));
    hire(w, false);
    assert.ok(w.staff);
    until(w, () => w.depot!.relay!.phase === "送達");
    assert.equal(w.land[37].stock, 15);
    assert.equal(w.land[55].stock, 4);
    assert.equal(w.cash, initial);
    const live = restore(w);
    assert.equal(setShift(live, "補給員", "停班"), "");
    until(live, () => live.depot!.relay!.work > 0);
    assert.equal(live.land[55].stock, 4);
    const copy = restore(live);
    until(copy, () => !copy.depot!.relay);
    assert.equal(copy.land[55].stock, 9);
    assert.equal(copy.depot!.stock, 6);
    assert.equal(copy.depot!.used, 0);
    assert.equal(copy.depot!.moved, 1);
    until(copy, () => copy.keeper!.p === gate);
    tick(copy);
    assert.equal(copy.shifts!.補給員!.on, false);
    assert.deepEqual(restore(copy), copy);
  });
test("取貨前取消及搬運中退回，退回進度可重載，擋下異常貨物", () => {
  const w = pair();
  assert.ok(trainStaff(w, "補給員"));
  cancelRelay(w);
  assert.equal(w.land[37].stock, 20);
  assert.equal(relayStart(w, 37, 55), "");
  until(w, () => w.depot!.relay!.phase === "送達" && w.keeper!.p === 24);
  cancelRelay(w);
  assert.equal(w.land[37].stock, 15);
  const live = restore(w);
  for (const patch of [
    { from: 55 },
    { phase: "已到" },
    { work: 100 },
    { to: -1 },
  ]) {
    const bad = structuredClone(live);
    Object.assign(bad.depot!.relay!, patch);
    assert.throws(() => restore(bad));
  }
  const full = structuredClone(live);
  full.land[37].stock = 16;
  assert.throws(() => restore(full));
  until(live, () => !live.depot!.relay);
  assert.equal(live.land[37].stock, 20);
  assert.equal(live.land[55].stock, 4);
  assert.equal(live.depot!.moved, undefined);
});
test("目的站封路自動退貨，原站最後一條退路不可拆", () => {
  const w = pair();
  until(w, () => w.depot!.relay!.phase === "送達");
  for (const p of [36, 38, 52]) assert.equal(edit(w, p, "圍欄"), "");
  for (const p of [40, 54, 56, 70]) assert.equal(edit(w, p, "圍欄"), "");
  until(w, () => !w.depot!.relay);
  assert.equal(w.land[37].stock, 20);
  assert.equal(w.land[55].stock, 4);
  until(w, () => w.keeper!.p === gate);
  assert.equal(edit(w, 40, "工作門"), "");
  assert.equal(relayStart(w, 37, 55), "");
  assert.match(edit(w, 22, "圍欄"), /退貨通路/);
});

import { planHouse, sample } from "../src/workshop.ts";
test("茶屋調撥鎖定兩端卸貨位置，不能在卸貨中旋轉後牆", () => {
  const w = pair("茶屋");
  until(w, () => w.depot!.relay!.work > 0);
  for (const p of [37, 55])
    assert.match(planHouse(w, p, sample).error!, /調撥/);
  const live = restore(w);
  until(live, () => !live.depot!.relay);
  assert.equal(live.land[55].stock, 9);
});

for (const type of ["食臺", "茶屋"] as const) {
  for (const amount of [5, 10]) {
    test(type + "推車調撥 " + amount + " 份與入口倉分帳，重載後恢復巡迴", () => {
      const w = pair(type);
      cancelRelay(w);
      assert.equal(setCircuit(w, true), "");
      const paid = w.cash;
      assert.equal(relayStart(w, 37, 55, amount), "");
      assert.ok(setCircuit(w, false));
      until(w, () => w.depot!.relay!.phase === "送達");
      assert.equal(w.land[37].stock, 20 - amount);
      assert.equal(cargo(w), 0);
      const v = restore(w);
      until(v, () => !v.depot!.relay);
      assert.equal(v.land[55].stock, 4 + amount);
      assert.equal(v.depot!.moved, 1);
      assert.equal(v.depot!.used, 0);
      assert.equal(v.keeper!.cart!.drops, 0);
      assert.equal(v.cash, paid);
      const back = restore(v);
      const target = amount === 10 ? 37 : 55;
      assert.equal(supply(back, target), "");
      until(back, () => back.keeper!.cart!.drops === 1);
      assert.equal(back.keeper!.cart!.local, undefined);
      assert.equal(back.depot!.used, 1);
      assert.equal(back.depot!.stock, 5);
      assert.equal(back.keeper!.cart!.trips, 1);
      assert.deepEqual(restore(back), back);
    });
  }
}
test("推車退貨、運量限制與在途存檔防錯", () => {
  const w = pair();
  cancelRelay(w);
  assert.ok(relayStart(w, 37, 55, 10));
  assert.equal(setCircuit(w, true), "");
  for (const n of [-5, 0, 7, 11, NaN]) assert.ok(relayStart(w, 37, 55, n));
  w.land[37].stock = 12;
  assert.ok(relayStart(w, 37, 55, 10));
  w.land[37].stock = 13;
  assert.equal(relayStart(w, 37, 55, 10), "");
  until(w, () => w.depot!.relay!.phase === "送達" && !!w.keeper!.t);
  assert.equal(w.land[37].stock, 3);
  for (const patch of [{local:false},{returning:true},{load:1,trips:1}]) {
    const bad = structuredClone(w);
    Object.assign(bad.keeper!.cart!,patch);
    assert.throws(() => restore(bad));
  }
  const bad = structuredClone(w);
  Object.assign(bad.depot!.relay!,{amount:11});
  assert.throws(() => restore(bad));
  cancelRelay(w);
  const back = restore(w);
  until(back, () => !back.depot!.relay);
  assert.equal(back.land[37].stock, 13);
  assert.equal(back.land[55].stock, 4);
  assert.equal(back.depot!.moved, undefined);
  assert.equal(back.depot!.stock, 6);
});
test("出發後原站消耗使餘量低於三份，推車不取貨，暫停後可退租", () => {
  const w = pair("茶屋");
  cancelRelay(w);
  assert.equal(setCircuit(w, true), "");
  w.land[37].stock = 13;
  assert.equal(relayStart(w, 37, 55, 10), "");
  until(w, () => w.depot!.relay!.work === 1);
  w.land[37].stock--;
  const v = restore(w);
  until(v, () => !v.depot!.relay);
  assert.equal(v.land[37].stock, 12);
  assert.equal(v.land[55].stock, 4);
  assert.equal(v.depot!.moved, undefined);
  assert.equal(setCircuit(v, false), "");
  const live = restore(v);
  until(live, () => !live.keeper!.cart);
  assert.equal(live.keeper!.p, gate);
  assert.deepEqual(restore(live), live);
});
test("調撥回倉時釋放未用寄售箱，切換前後無重複消耗", () => {
  const w = pair();
  cancelRelay(w);
  assert.equal(setCircuit(w, true), "");
  assert.equal(supply(w, 55), "");
  until(w, () => w.keeper!.cart!.drops === 1);
  until(w, () => w.keeper!.p === gate && !w.keeper!.t);
  assert.equal(cargo(w), 5);
  w.land[55].stock = 10;
  assert.equal(relayStart(w, 37, 55, 10), "");
  assert.equal(cargo(w), 0);
  const copy = restore(w);
  until(copy, () => !!copy.depot!.moved);
  assert.equal(copy.depot!.stock, 5);
  assert.equal(copy.depot!.used, 1);
  assert.equal(copy.keeper!.cart!.drops, 1);
  assert.equal(copy.land[55].stock, 20);
  assert.deepEqual(restore(copy), copy);
});

function depleted(type: "茶屋" | "食臺" = "食臺") {
  const w = pair(type);
  cancelRelay(w);
  w.depot!.auto = false;
  for (let i = 1; i <= 6; i++) {
    w.land[55].stock = 0;
    assert.equal(supply(w, 55), "");
    until(w, () => w.depot!.used === i);
  }
  until(w, () => w.keeper!.p === gate);
  w.land[55].stock = 2;
  w.land[37].stock = 16;
  return restore(w);
}
for (const type of ["食臺", "茶屋"] as const) {
  for (const cart of [false, true]) {
    test(type + "缺貨互助只調一次，保留十一份，停用不丟在途存貨 " + cart, () => {
      const w = depleted(type);
      if (cart) assert.equal(setCircuit(w, true), "");
      for (let i=0;i<30;i++) tick(w);
      assert.equal(w.depot!.relay, undefined);
      w.depot!.mutualAid = true;
      const before = w.finance!.totals.supplies;
      until(w, () => w.depot!.relay?.phase === "送達");
      assert.equal(w.depot!.relay!.aid, true);
      assert.equal(w.land[37].stock, 11);
      const live = restore(w);
      delete live.depot!.mutualAid;
      const saved = restore(live);
      until(saved, () => !saved.depot!.relay);
      assert.equal(saved.land[55].stock, 7);
      saved.depot!.mutualAid = true;
      for (let i=0;i<600;i++) tick(saved);
      assert.equal(saved.depot!.moved, 1);
      assert.equal(saved.finance!.totals.supplies,before);
      assert.equal(saved.depot!.used,6);
      assert.equal(saved.keeper!.p, gate);
      assert.deepEqual(restore(saved),saved);
    });
  }
}
test("互助遵守工作區、手動排程、停班，取貨時重查餘額與工作區", () => {
  const w = depleted();
  w.depot!.mutualAid = true;
  const idle = () => {
    for (let i=0;i<20;i++) tick(w);
    assert.equal(w.depot!.relay,undefined);
  };
  assert.equal(supply(w,55),"");
  idle();
  assert.equal(w.keeper!.requested,55);
  cancelSupply(w,55);
  w.workzones = {補給員:[[37,37]]};
  idle();
  w.workzones = {補給員:[[55,55]]};
  idle();
  delete w.workzones;
  setShift(w,"補給員","停班");
  idle();
  setShift(w,"補給員","全天");
  until(w,()=>!!w.depot!.relay?.work);
  const other=restore(w);
  w.land[37].stock--;
  other.workzones={補給員:[[55,55]]};
  for(const v of [w,other]){
    until(v,()=>!v.depot!.relay);
    assert.equal(v.land[55].stock,2);
    assert.equal(v.depot!.moved,undefined);
    assert.deepEqual(restore(v),v);
  }
});
test("有貨有款仍依正常供應，待款才互助，停倉清除互助設定", () => {
  const w = pair();
  cancelRelay(w);
  w.land[55].stock=0;
  w.depot!.mutualAid=true;
  const low=restore(w);
  low.cash=27;
  until(low,()=>!!low.depot!.moved);
  assert.equal(low.land[55].stock,5);
  assert.equal(low.depot!.used,0);
  until(w,()=>w.depot!.used===1);
  assert.equal(w.depot!.moved,undefined);
  until(w,()=>w.keeper!.p===gate);
  assert.equal(toggleDepot(w),"");
  assert.equal(w.depot!.mutualAid,undefined);
  Object.assign(w.depot!,{mutualAid:true});
  assert.throws(()=>restore(w));
});
test("互助在途檔拒絕竄改載量與無效旗標",()=>{
  const w=depleted();
  w.depot!.mutualAid=true;
  until(w,()=>!!w.depot!.relay);
  for(const patch of [{aid:1},{amount:10},{aid:false}]){
    const bad=restore(w);
    Object.assign(bad.depot!.relay!,patch);
    assert.throws(()=>restore(bad));
  }
  Object.assign(w.depot!,{mutualAid:"是"});
  assert.throws(()=>restore(w));
});

import { demo } from "../src/world.ts";
import { begin } from "../src/family.ts";
test("白腹海鵰有留魚的食臺即使補滿也不自動調出", () => {
  const w = demo("白腹海鵰");
  w.seed = 2917;
  assert.equal(toggleDepot(w), "");
  assert.equal(begin(w,1,2), "");
  until(w,()=>w.keeper!.p===gate && !!w.land[95].share,4400);
  assert.equal(edit(w,95,"補料"),"");
  assert.ok(w.land[95].stock >= 16);
  assert.ok(w.land[95].share);
  w.land[96].stock=1;
  w.depot!.mutualAid=true;
  const v=restore(w);
  // Hold both at the same payment shortage. Only the reservation differs.
  const free=restore(w);
  delete free.land[95].share;
  for (const park of [v,free]) {
    park.cash=0;
    autoRelay(park, new Map());
  }
  assert.ok(v.land[95].share);
  assert.equal(v.depot!.relay,undefined);
  assert.equal(free.depot!.relay?.from,95);
  assert.equal(free.depot!.relay?.to,96);
});

import {branchStock,branchCost,toggleBranch} from "../src/depot.ts";
function warehouse(type:"茶屋"|"食臺"="食臺",cart=false) {
  const w=pair(type);
  cancelRelay(w);
  const before=w.cash, cost=w.finance!.totals.construction;
  assert.equal(toggleBranch(w,55),"");
  assert.equal(w.cash,before-branchCost);
  assert.equal(w.finance!.totals.construction,cost+branchCost);
  if(cart)assert.equal(setCircuit(w,true),"");
  return w;
}
function home(w:World) {
  until(w,()=>!w.depot!.relay&&w.keeper!.p===gate&&!w.keeper!.t);
}
for(const type of ["食臺","茶屋"] as const)
  for(const cart of [false,true])
    test(type+(cart?"推車":"徒步")+"分倉跨站備貨、同站領取、途中退貨存讀與撤除",()=>{
      const w=warehouse(type,cart),amount=cart?10:5;
      const cash=w.cash, ledger=structuredClone(w.finance!.totals);
      assert.equal(relayStart(w,37,55,amount,"入倉"),"");
      until(w,()=>w.depot!.relay!.phase==="送達");
      assert.equal(w.land[37].stock,20-amount);
      assert.equal(branchStock(w,55),0);
      assert.ok(toggleBranch(w,55));
      const returned=restore(w);
      cancelRelay(returned);
      home(returned);
      assert.equal(returned.land[37].stock,20);
      assert.equal(branchStock(returned,55),0);
      home(w);
      assert.equal(branchStock(w,55),amount);
      assert.equal(w.land[55].stock,4);
      assert.ok(toggleBranch(w,55));
      assert.match(edit(w,55,"拆除"),/分倉/);
      assert.equal(relayStart(w,55,55,amount,"出倉"),"");
      until(w,()=>w.depot!.relay!.phase==="送達");
      const back=restore(w);
      cancelRelay(back);
      home(back);
      assert.equal(branchStock(back,55),amount);
      assert.equal(back.land[55].stock,4);
      assert.deepEqual(restore(back),back);
      const done=restore(w);
      home(done);
      assert.equal(done.land[55].stock,4+amount);
      assert.equal(branchStock(done,55),0);
      assert.equal(done.depot!.stock,6);
      assert.equal(done.depot!.used,0);
      assert.equal(done.depot!.moved,2);
      assert.equal(toggleBranch(done,55),"");
      assert.equal(done.depot!.branches,undefined);
      const t=done.finance!.totals;
      assert.equal(t.supplies,ledger.supplies);
      assert.equal(t.construction,ledger.construction);
      assert.equal(done.cash,cash-(t.wages-ledger.wages)-(t.maintenance-ledger.maintenance));
      assert.deepEqual(restore(done),done);
    });
test("分倉空間、同類限制、缺款與損壞存檔",()=>{
  const w=warehouse();
  assert.ok(relayStart(w,55,55,5,"出倉"));
  assert.ok(relayStart(w,37,37,5,"入倉"));
  assert.equal(edit(w,25,"茶屋"),"");
  assert.ok(relayStart(w,25,55,5,"入倉"));
  for(const data of [null,[],{}, {55:{received:5,issued:0}}, {55:{received:3,issued:1}}, {55:{received:0,issued:5}}, {55:{received:25,issued:0}}, {7:{received:0,issued:0}}]){
    const bad=structuredClone(w);
    Object.assign(bad.depot!,{branches:data});
    assert.throws(()=>restore(bad));
  }
  w.cash=branchCost-1;
  assert.ok(toggleBranch(w,37));
  assert.equal(w.cash,branchCost-1);
});
test("缺貨互助優先領用分倉，工作區收窄會在取貨前撤單",()=>{
  const w=warehouse();
  assert.equal(relayStart(w,37,55,5,"入倉"),"");
  home(w);
  w.land[55].stock=0;
  w.land[37].stock=20;
  assert.ok(autoRelay(w,new Map()));
  assert.equal(w.depot!.relay!.branch,"出倉");
  w.workzones={補給員:[[37,37]]};
  until(w,()=>!w.depot!.relay);
  assert.equal(branchStock(w,55),5);
  delete w.workzones;
  home(w);
  assert.ok(autoRelay(w,new Map()));
  home(w);
  assert.equal(w.land[55].stock,5);
  assert.equal(branchStock(w,55),0);
  assert.deepEqual(restore(w),w);
});
test("空倉由工作區分倉實際支援缺貨站，不重扣入口貨款",()=>{
  const w=depleted();
  assert.equal(toggleBranch(w,37),"");
  assert.equal(relayStart(w,37,37,5,"入倉"),"");
  home(w);
  assert.equal(branchStock(w,37),5);
  assert.equal(w.land[37].stock,11);
  w.depot!.mutualAid=true;
  const before=w.finance!.totals.supplies;
  until(w,()=>w.depot!.relay?.phase==="送達");
  assert.equal(w.depot!.relay?.branch,"出倉");
  assert.equal(w.depot!.relay?.aid,true);
  const resumed=restore(w);
  for(const patch of [{branch:"入倉"},{branch:"其他"},{amount:10}]){
    const bad=structuredClone(w);
    Object.assign(bad.depot!.relay!,patch);
    assert.throws(()=>restore(bad));
  }
  home(resumed);
  assert.equal(resumed.land[55].stock,7);
  assert.equal(resumed.land[37].stock,11);
  assert.equal(resumed.depot!.used,6);
  assert.equal(resumed.finance!.totals.supplies,before);
  assert.equal(branchStock(resumed,37),0);
  assert.deepEqual(restore(resumed),resumed);
});
test("分倉二十份滿倉拒絕超收，出倉退回不擠占站內庫存",()=>{
  const w=warehouse("茶屋",true);
  for(let i=0;i<2;i++){
    if(i) assert.equal(edit(w,37,"補料"),"");
    assert.equal(relayStart(w,37,55,10,"入倉"),"");
    home(w);
    assert.equal(branchStock(w,55),10*(i+1));
  }
  assert.match(relayStart(w,37,55,5,"入倉"),/空間/);
  assert.equal(toggleDepot(w),"");
  assert.ok(relayStart(w,55,37,5,"出倉"));
  assert.deepEqual(restore(w),w);
  assert.equal(toggleDepot(w),"");
  assert.equal(relayStart(w,55,37,10,"出倉"),"");
  until(w,()=>w.depot!.relay?.phase==="送達");
  cancelRelay(w);
  const live=restore(w);
  home(live);
  assert.equal(branchStock(live,55),20);
  assert.equal(live.land[55].stock,4);
  assert.deepEqual(restore(live),live);
});

import { balance, cancelPack, feeds, packPrice, requestPack, reservePack } from "../src/pantry.ts";
import { orderMeal } from "../src/nutrition.ts";

test("入口倉食材訂貨、撤單、停倉到貨及容量限制，照護費只在到貨時入帳", () => {
  let w = fresh();
  assert.match(requestPack(w,"植物"),/啟用/);
  assert.equal(toggleDepot(w),"");
  const cash=w.cash;
  for(const f of feeds) {
    assert.equal(requestPack(w,f),"");
    assert.match(requestPack(w,f),/在途/);
    assert.equal(cancelPack(w,f),"");
    assert.match(cancelPack(w,f),/沒有/);
    assert.equal(requestPack(w,f),"");
  }
  assert.equal(toggleDepot(w),"");
  until(w,()=>w.time===29);
  assert.equal(w.cash,cash);
  w=restore(w);
  tick(w);
  const total=feeds.reduce((n,f)=>n+packPrice(f),0);
  assert.equal(w.cash,cash-total);
  assert.equal(statement(w,true)?.delta("care"),total);
  assert.equal(w.depot!.stock,6);
  w=restore(w);
  assert.equal(toggleDepot(w),"");
  assert.equal(requestPack(w,"植物"),"");
  until(w,()=>balance(w,"植物").free===8);
  assert.match(requestPack(w,"植物"),/空間/);
  assert.equal(restore(w).cash,cash-total-packPrice("植物"));
});

test("到貨時缺款不發貨，補款重訂，拒載超額庫存與偽造進度",()=>{
  const w=fresh();
  toggleDepot(w);
  requestPack(w,"魚料");
  const cash=w.cash;
  w.cash=0;
  until(w,()=>w.time===30);
  assert.ok(w.depot!.pantry!.魚料!.declined);
  assert.equal(balance(w,"魚料").stock,0);
  assert.match(requestPack(w,"魚料"),/經費不足/);
  w.cash=cash;
  requestPack(w,"魚料");
  until(w,()=>w.time===60);
  assert.equal(restore(w).depot!.pantry!.魚料!.received,4);
  for(const bad of [{remaining:31},{received:8},{received:3},{issued:5},{issued:-1},{remaining:0},{declined:false}]) {
    const copy=structuredClone(w);
    Object.assign(copy.depot!.pantry!.魚料!,bad);
    assert.throws(()=>restore(copy));
  }
});

test("錦鯉只用對應食材，保留與撤回不扣庫存，取食後不重複扣錢",()=>{
  let w=demo("錦鯉");
  toggleDepot(w);
  requestPack(w,"顆粒");
  requestPack(w,"植物");
  until(w,()=>w.time===30);
  assert.equal(reservePack(w,"植物"),0);
  assert.equal(reservePack(w,"顆粒"),3);
  assert.equal(reservePack(w,"顆粒"),0);
  w=restore(w);
  assert.deepEqual(balance(w,"顆粒"),{stock:4,held:3,free:1,eligible:0});
  const corrupt=structuredClone(w);
  corrupt.depot!.pantry!.顆粒!.issued=2;
  assert.throws(()=>restore(corrupt));
  delete corrupt.depot!.pantry!.顆粒;
  assert.throws(()=>restore(corrupt));
  assert.match(orderMeal(w,w.animals[0]),/取消/);
  assert.equal(balance(w,"顆粒").free,2);
  assert.match(orderMeal(w,w.animals[0]),/已保留/);
  until(w,()=>balance(w,"顆粒").stock===1);
  w=restore(w);
  assert.equal(statement(w,true)?.delta("care"),54);
  assert.equal(balance(w,"植物").stock,4);
  for(const a of w.animals) {
    assert.ok(!a.pantryMeal);
    assert.equal(a.journal?.filter(e=>e.kind==="倉儲加強餐").length,1);
  }
});

import {releasePack} from "../src/pantry.ts";
import {catalog,type Species} from "../src/world.ts";
import {feedFor} from "../src/trayMenu.ts";

test("批次釋出只歸還庫存的預留份數，不撤回零購或退還已付照護費",()=>{
  const w=demo("錦鯉");
  toggleDepot(w);
  orderMeal(w,w.animals[0]);
  requestPack(w,"顆粒");
  until(w,()=>w.time===30);
  assert.equal(reservePack(w,"顆粒"),2);
  const cash=w.cash;
  assert.equal(releasePack(w,"顆粒"),2);
  assert.equal(releasePack(w,"顆粒"),0);
  assert.equal(w.cash,cash);
  assert.equal(w.animals[0].mealPlan,-1);
  assert.equal(balance(w,"顆粒").free,4);
  until(w,()=>w.animals[0].mealPlan!>0);
  assert.equal(statement(w,true)?.delta("care"),40);
  assert.equal(balance(w,"顆粒").free,4);
});

test("全物種加強餐逐隻兌現，飼料庫與照護費守恆",()=>{
  for (const species of Object.keys(catalog) as Species[]) {
    const w=demo(species), f=feedFor(species);
    if(w.cash<installation+packPrice(f)) assert.equal(borrow(w,600),"",species);
    assert.equal(toggleDepot(w),"",species);
    assert.equal(requestPack(w,f),"",species);
    until(w,()=>w.time===30);
    const a=w.animals[0];
    assert.match(orderMeal(w,a),/已保留/,species);
    assert.equal(balance(w,f).held,1,species);
    until(w,()=>!a.pantryMeal,2400);
    assert.equal(a.action,"進食",species);
    assert.equal(a.mealPlan,300,species);
    assert.equal(balance(w,f).stock,3,species);
    assert.equal(statement(w,true)?.delta("care"),packPrice(f),species);
    assert.equal(balance(restore(w),f).free,3,species);
  }
});

test("三類食材同刻到貨超過預算，缺款批次不阻擋較便宜的下一批",()=>{
  const w=demo("絲萊龍");
  w.open=false;
  hire(w,false);
  assert.equal(edit(w,17,"圍欄"),"");
  assert.equal(w.cash,installation+55);
  assert.equal(toggleDepot(w),"");
  for(const f of ["顆粒","魚料","植物"] as const) assert.equal(requestPack(w,f),"");
  until(w,()=>w.time===30);
  assert.equal(w.cash,1);
  assert.equal(statement(w,true)?.delta("care"),54);
  assert.equal(balance(w,"植物").stock,4);
  assert.equal(balance(w,"魚料").stock,0);
  assert.equal(balance(w,"顆粒").stock,4);
  assert.ok(restore(w).depot!.pantry!.魚料!.declined);
});

import {startMealRun} from "../src/mealRun.ts";
import {receivingEdges} from "../src/world.ts";

function parcelPark(cart=false) {
  const w=demo("錦鯉");
  assert.equal(toggleDepot(w),"");
  assert.equal(requestPack(w,"顆粒"),"");
  until(w,()=>w.time===30);
  if(cart)assert.equal(setCircuit(w,true),"");
  return w;
}
for(const cart of [false,true])test((cart?"推車":"步行")+"送加強餐，在途撤回、鄰格卸貨、回收與存讀皆不重發",()=>{
  let w=parcelPark(cart);
  assert.equal(startMealRun(w,80,"顆粒"),"");
  assert.equal(balance(w,"顆粒").free,0);
  assert.equal(reservePack(w,"顆粒"),0);
  until(w,()=>w.keeper!.p!==gate && w.keeper!.t>0);
  w=restore(w);
  cancelRelay(w);
  assert.equal(balance(w,"顆粒").free,0);
  until(w,()=>!w.depot!.relay);
  assert.equal(w.keeper!.p,gate);
  assert.equal(balance(w,"顆粒").free,4);
  assert.equal(startMealRun(w,80,"顆粒"),"");
  until(w,()=>!!w.depot!.relay?.work);
  w=restore(w);
  assert.ok(receivingEdges(w,80).includes(w.keeper!.p));
  assert.equal(w.depot!.pantry!.顆粒!.sites,undefined);
  until(w,()=>!w.depot!.relay);
  assert.equal(w.depot!.pantry!.顆粒!.sites![80],4);
  assert.match(edit(w,80,"拆除"),/收回/);
  until(w,()=>w.keeper!.p===gate);
  assert.equal(startMealRun(w,80,"顆粒",true),"");
  until(w,()=>w.depot!.relay?.phase==="退回");
  w=restore(w);
  assert.equal(balance(w,"顆粒").free,0);
  until(w,()=>!w.depot!.relay);
  assert.equal(balance(w,"顆粒").free,4);
  assert.equal(statement(w,true)?.delta("care"),30);
  assert.equal(restore(w).depot!.pantry!.顆粒!.issued,0);
});
test("未預約動物只吃抵達那一臺的對應餐，另一岸不扣，剩餘份數重載一致",()=>{
  const w=parcelPark();
  assert.match(startMealRun(w,80,"植物"),/對應動物/);
  assert.equal(startMealRun(w,80,"顆粒"),"");
  until(w,()=>w.depot!.pantry!.顆粒!.issued===1);
  const a=w.animals.find(a=>a.journal?.some(e=>e.kind==="食臺加強餐"&&e.value===80))!;
  assert.equal(a.mealPlan,300);
  assert.equal(a.mealSource,80);
  assert.equal(restore(w).depot!.pantry!.顆粒!.sites![80],3);
  assert.equal(statement(w,true)?.delta("care"),30);
});
test("配送途中工作區改變後退回，拒絕超載、假站及重複分配",()=>{
  let w=parcelPark();
  assert.equal(startMealRun(w,80,"顆粒"),"");
  until(w,()=>w.keeper!.p!==gate);
  const forged=structuredClone(w);
  forged.depot!.relay!.parcel!.qty=5;
  assert.throws(()=>restore(forged));
  forged.depot!.relay!.parcel!.qty=4;
  forged.depot!.pantry!.顆粒!.sites={80:4};
  assert.throws(()=>restore(forged));
  forged.depot!.pantry!.顆粒!.sites={[gate]:1};
  assert.throws(()=>restore(forged));
  w.workzones={補給員:[[37,37]]};
  until(w,()=>w.depot!.relay?.phase==="退回");
  w=restore(w);
  until(w,()=>!w.depot!.relay);
  assert.equal(balance(w,"顆粒").free,4);
  assert.match(startMealRun(w,80,"顆粒"),/工作區/);
});

test("已預留的餐不隨補給員出庫，食臺餐不蓋過個體預約",()=>{
  const w=parcelPark();
  assert.match(orderMeal(w,w.animals[1]),/已保留/);
  assert.equal(startMealRun(w,80,"顆粒"),"");
  assert.equal(w.depot!.relay!.parcel!.qty,3);
  assert.equal(balance(w,"顆粒").free,0);
  until(w,()=>!w.depot!.relay);
  assert.equal(w.depot!.pantry!.顆粒!.sites![80],3);
  until(w,()=>!w.animals[1].pantryMeal);
  const events=w.animals[1].journal!;
  assert.equal(events.filter(e=>e.kind==="倉儲加強餐").length,1);
  assert.equal(events.filter(e=>e.kind==="食臺加強餐").length,0);
  assert.equal(restore(w).depot!.pantry!.顆粒!.issued,1);
});

test("既有巡迴任務優先，不從途中領取入口倉食材",()=>{
  const w=demo("錦鯉");
  toggleDepot(w);
  setCircuit(w,true);
  requestPack(w,"顆粒");
  until(w,()=>w.time===30);
  assert.notEqual(w.keeper!.job,null);
  const before=structuredClone(w);
  assert.match(startMealRun(w,80,"顆粒"),/回到入口/);
  assert.deepEqual(w,before);
});
