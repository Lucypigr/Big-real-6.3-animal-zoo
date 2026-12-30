import { recruit } from "../src/personnel.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  amenityPlan,
  configure,
  detour,
  problem,
  reservations,
  revert,
  type Use,
} from "../src/amenities.ts";
import { demo, edit, tick, hire, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { upgradeInn } from "../src/inn.ts";
import { enableCleaning, recruitCleaner } from "../src/cleaning.ts";
import { statement } from "../src/finance.ts";
import { upgrade, breaker, network } from "../src/utilities.ts";
import { alarm, startWatch } from "../src/safety.ts";
const save = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function build(w: World, p: number, k: Use) {
  const orig = structuredClone(w),
    q = amenityPlan(w, p, k);
  assert.ok(q.world, q.error);
  assert.deepEqual(w, orig);
  assert.equal(q.world.cash, w.cash - q.cost);
  return save(q.world);
}
function ready() {
  const w = demo();
  w.parties = true;
  return build(build(w, 21, "公廁"), 36, "飲水站");
}
function until(w: World, f: () => boolean, n = 1650) {
  while (!f() && n-- > 0) tick(w);
  assert.ok(f(), JSON.stringify([w.time, w.amenities]));
}
test("飲水後保留購物行程、如廁單獨回補、候位預訂、費率與存讀", () => {
  const w = ready();
  assert.equal(configure(w, 36, 4, 2), "");
  assert.equal(configure(w, 21, 2, 4), "");
  until(w, () => w.land[36].service === 12);
  const c = w.land[36],
    id = c.queue[0],
    g = w.guests.find((g) => g.id === id)!,
    old = g.budget,
    stock = c.stock,
    shop = g.outing!.detour!.resume;
  assert.equal(g.phase, 1);
  assert.equal(w.land[shop!].type, "茶屋");
  assert.ok(configure(w, 36, 2, 4));
  const copy = save(w);
  tick(w);
  tick(copy);
  assert.deepEqual(copy, w);
  assert.equal(g.budget, old - 4);
  assert.equal(c.stock, stock - 1);
  assert.equal(g.outing!.thirst, 0);
  assert.ok(g.outing!.bladder > 0);
  assert.equal(g.goal, shop);
  assert.ok(g.path.length);
  until(w, () => w.land[21].service === 23);
  const wc = w.guests.find((g) => g.id === w.land[21].queue[0])!;
  const budget = wc.budget;
  tick(w);
  assert.equal(wc.outing!.bladder, 0);
  assert.ok(wc.outing!.hunger > 0);
  assert.equal(wc.budget, budget - 2);
  for (let i = 0; i < 165; i++) {
    tick(w);
    assert.ok(reservations(w, 36) <= 2);
  }
  assert.ok(w.finance);
  assert.equal(statement(w)!.delta("amenities"), w.amenities!.income);
  assert.equal(statement(w)!.closing, w.cash);
  for (const p of [21, 36])
    assert.equal(
      w.finance!.register!.amenities[p],
      w.amenities!.sites[p].income,
    );
  save(w);
});
test("排隊時關站可找到另一飲水站，無服務不收費，斷電及警報不中斷回家路線", () => {
  const w = build(ready(), 38, "飲水站");
  until(w, () => w.land[36].service > 2);
  const g = w.guests.find((g) => g.id === w.land[36].queue[0])!,
    before = g.budget,
    c = w.land[36],
    stock = c.stock;
  w.amenities!.sites[36].open = false;
  tick(w);
  assert.equal(g.goal, 38);
  assert.ok(g.path.length);
  assert.equal(g.budget, before);
  assert.equal(c.stock, stock);
  assert.equal(c.service, 0);
  until(w, () => w.land[38].service > 3);
  assert.equal(upgrade(w, 0), "");
  assert.equal(upgrade(w, 1), "");
  assert.equal(upgrade(w, 2), "");
  assert.equal(network(w)!.byCell.get(21)!.water, 4);
  assert.equal(network(w)!.byCell.get(38)!.water, 2);
  assert.equal(breaker(w), "");
  tick(w);
  assert.equal(w.land[38].service, 0);
  assert.equal(problem(w, 38), "停水電");
  save(w);
  assert.equal(breaker(w), "");
  until(w, () => w.land[38].service > 0);
  assert.equal(startWatch(w), "");
  assert.equal(alarm(w), "");
  assert.ok(w.guests.every((g) => !g.outing?.detour));
  save(w);
});
test("清潔員實際到場、補給員送貨，回收後可恢復消費，不把收入誤記為茶飲", () => {
  const w = ready();
  assert.equal(recruit(w), "");
  assert.equal(enableCleaning(w), "");
  hire(w, true);
  until(w, () => problem(w, 36) === "待清掃");
  save(w);
  assert.ok(w.personnel!.wear[36] > 0);
  const income = w.amenities!.income;
  assert.equal(recruitCleaner(w), "");
  let seen = false;
  until(w, () => {
    seen ||= w.cleaning?.staff?.p === 36;
    return w.cleaning!.trips > 0 && w.amenities!.income > income;
  });
  assert.ok(seen);
  until(w, () => !!w.finance!.totals.deliveries[36]);
  assert.ok(w.cleaning!.disposed > 0);
  assert.ok(w.land[36].stock > 0);
  save(w);
});
test("一般驛站與衛生站互轉，旅宿互斥，失效資料拒絕，還原後保留收入", () => {
  const b = demo();
  assert.equal(edit(b, 21, "驛站"), "");
  const w = build(b, 21, "公廁");
  w.parties = true;
  assert.equal(w.cash, b.cash - 80);
  assert.ok(upgradeInn(w, 21));
  assert.ok(edit(w, 21, "拆除"));
  assert.equal(configure(w, 21, 4, 4), "");
  until(w, () => w.amenities!.income > 0);
  for (const mutate of [
    (c: World) => (c.amenities!.sites[21].fee = -1),
    (c: World) => c.amenities!.income++,
    (c: World) => (c.amenities!.sites[21].served = -3),
    (c: World) => (c.amenities!.sites[21].limit = 99),
  ]) {
    const m = structuredClone(w);
    mutate(m);
    assert.throws(() => save(m));
  }
  w.open = false;
  w.amenities!.sites[21].open = false;
  until(w, () => !w.guests.length);
  const income = w.amenities!.income;
  assert.equal(revert(w, 21), "");
  assert.equal(w.amenities!.retired.income, income);
  assert.equal(upgradeInn(w, 21), "");
  assert.ok(amenityPlan(w, 21, "公廁").error);
  save(w);
});

function fruitStand() {
  const w = demo();
  w.parties = true;
  return build(w, 36, "鮮果攤");
}

test("鮮果攤僅取餐後扣款扣庫存，重載不重複，獨立記帳且不代替飲水", () => {
  const w = fruitStand();
  const c = w.land[36];
  assert.equal(configure(w,36,4,2),"");
  until(w, () => c.service === 19);
  const g = w.guests.find(g => g.id === c.queue[0])!;
  assert.equal(g.p,36);
  assert.equal(g.phase,2);
  assert.ok(g.outing!.hunger>=48);
  assert.equal(w.amenities!.served,0);
  assert.ok(configure(w,36,0,4));
  const {budget} = g;
  const stock=c.stock;
  const restored=save(w);
  tick(w);
  tick(restored);
  assert.deepEqual(w,restored);
  assert.equal(g.outing!.hunger,0);
  assert.ok(g.outing!.thirst>0);
  assert.equal(c.stock,stock-1);
  assert.equal(g.budget,budget-4);
  assert.equal(w.finance!.register!.amenities[36],4);
  assert.equal(statement(w)!.delta("amenities"),4);
  assert.equal(statement(w)!.closing,w.cash);
  assert.equal(save(w).amenities!.served,1);
});
test("取餐被關站打斷時改去第二攤，首攤不扣款、不耗料，還原後仍可讀取",()=>{
  const w = build(fruitStand(),38,"鮮果攤");
  until(w,()=>w.land[36].service>1 || w.land[38].service>1);
  const p=w.land[36].service>1 ? 36 : 38;
  const q=p===36?38:36;
  const g=w.guests.find(g=>g.id===w.land[p].queue[0])!;
  const cash=g.budget, stock=w.land[p].stock;
  w.amenities!.sites[p].open=false;
  assert.ok(revert(w,p));
  tick(w);
  assert.equal(g.goal,q);
  assert.equal(g.budget,cash);
  assert.equal(w.land[p].stock,stock);
  assert.equal(w.land[p].service,0);
  assert.equal(w.amenities!.sites[p].lost,1);
  until(w,()=>g.outing!.hunger===0);
  assert.equal(g.budget,cash-4);
  assert.equal(w.amenities!.sites[q].income,4);
  until(w,()=>!reservations(w,p));
  assert.equal(revert(w,p),"");
  save(w);
});
test("鮮果攤缺清潔停業，清運後續賣、發生耗損且補給入帳",()=>{
  const w=fruitStand();
  assert.equal(recruit(w),"");
  assert.equal(enableCleaning(w),"");
  until(w,()=>problem(w,36)==="待清掃");
  assert.ok(w.personnel!.wear[36]>0);
  const sales=w.amenities!.income;
  assert.equal(recruitCleaner(w),"");
  until(w,()=>w.cleaning!.trips>0 && w.amenities!.income>sales,3000);
  until(w,()=>!!w.finance!.totals.deliveries[36],3000);
  assert.ok(w.cleaning!.disposed>0);
  assert.equal(save(w).amenities!.income,w.amenities!.served*4);
});
test("鮮果不搶購物行程，未達門檻或預算不足不訂位，同距離選價格低的攤位",()=>{
  const w = build(fruitStand(),38,"鮮果攤");
  until(w,()=>w.guests.length>0);
  const g=w.guests[0];
  g.p=37;
  g.phase=1;
  g.goal=50;
  g.outing!.hunger=90;
  assert.equal(detour(w,g),false);
  g.phase=2;
  g.budget=3;
  assert.equal(detour(w,g),false);
  g.budget=8;
  g.outing!.hunger=47;
  assert.equal(detour(w,g),false);
  assert.equal(configure(w,38,2,2),"");
  g.outing!.hunger=48;
  assert.equal(detour(w,g),true);
  assert.equal(g.goal,38);
  assert.equal(g.budget,8);
  assert.equal(w.amenities!.income,0);
});

import { hireVendor, assignVendor, atCounter } from "../src/vendor.ts";
import { paidSince, setShift } from "../src/shifts.ts";
import { gate } from "../src/world.ts";

test("果攤員到攤才加速，取餐前讀檔只收單筆，工資含路程",()=>{
  const w=fruitStand(), base=save(w);
  assert.equal(hireVendor(w,36),"");
  assert.ok(hireVendor(w,36));
  assert.equal(atCounter(w,36),false);
  tick(w);
  assert.deepEqual(save(w),w);
  until(w,()=>atCounter(w,36));
  const arrival=w.time;
  until(w,()=>w.land[36].service===13);
  const live=save(w);
  tick(live);
  until(base,()=>base.amenities!.served===1);
  assert.equal(live.time,base.time-6);
  assert.equal(live.amenities!.vendor!.served,1);
  assert.equal(live.amenities!.income,4);
  assert.equal(live.land[36].stock,base.land[36].stock);
  assert.equal(paidSince(live,"果攤員"),8);
  assert.equal(live.finance!.totals.wages,base.finance!.totals.wages+48);
  console.log({arrival,staffed:live.time,self:base.time});
  assert.deepEqual(save(live),live);
  until(live,()=>live.shifts!.果攤員!.closing);
  assert.equal(atCounter(live,36),false);
  until(live,()=>!live.shifts!.果攤員!.on);
  until(live,()=>atCounter(live,36));
  assert.deepEqual(save(live),live);
});
test("調派不中斷半步，休班回入口，召回後才可拆攤",()=>{
  const w=build(fruitStand(),38,"鮮果攤");
  assert.equal(hireVendor(w,36),"");
  tick(w);
  const v=w.amenities!.vendor!, k=structuredClone(v.staff);
  assert.equal(assignVendor(w,38),"");
  assert.deepEqual(k,v.staff);
  until(w,()=>atCounter(w,38));
  assert.equal(atCounter(w,36),false);
  assert.equal(setShift(w,"果攤員","停班"),"");
  until(w,()=>v.staff.p===gate);
  const h=v.hours;
  tick(w);
  assert.equal(v.hours,h);
  w.amenities!.sites[38].open=false;
  assert.ok(revert(w,38));
  assert.equal(assignVendor(w),"");
  assert.equal(revert(w,38),"");
  assert.deepEqual(save(w),w);
});
test("果攤員拒絕超支、錯誤職場、偽造工時及非法移動",()=>{
  const w=fruitStand();
  assert.ok(hireVendor(w,gate));
  const poor=save(w);
  poor.cash=39;
  assert.ok(hireVendor(poor,36));
  assert.equal(poor.amenities!.vendor,undefined);
  assert.equal(hireVendor(w,36),"");
  tick(w);
  for(const patch of [{site:gate},{served:1},{hours:2},{staff:null},{staff:{...w.amenities!.vendor!.staff,path:[36]}}]){
    const bad=save(w);
    Object.assign(bad.amenities!.vendor!,patch);
    assert.throws(()=>save(bad));
  }
});

test("停業與警報期間果攤員返程，恢復營業重新到場",()=>{
  const w=fruitStand();
  assert.equal(startWatch(w),"");
  assert.equal(hireVendor(w,36),"");
  until(w,()=>atCounter(w,36));
  w.amenities!.sites[36].open=false;
  assert.equal(atCounter(w,36),false);
  until(w,()=>w.amenities!.vendor!.staff.p===gate);
  w.amenities!.sites[36].open=true;
  until(w,()=>atCounter(w,36));
  assert.equal(alarm(w),"");
  assert.equal(atCounter(w,36),false);
  tick(w);
  assert.equal(w.shifts!.果攤員!.closing,true);
  assert.deepEqual(save(w),w);
  until(w,()=>atCounter(w,36));
});

import { startCircuit } from "../src/vendorRoute.ts";

test("巡攤依預訂移動，途中存讀、跨攤結帳、固定與召回",()=>{
  const one=fruitStand();
  assert.ok(startCircuit(one));
  assert.equal(hireVendor(one,35).length>0,true);
  assert.equal(hireVendor(one,36),"");
  assert.ok(startCircuit(one));
  const w=build(fruitStand(),35,"鮮果攤");
  assert.equal(hireVendor(w,35),"");
  assert.equal(startCircuit(w),"");
  assert.ok(startCircuit(w));
  const v=w.amenities!.vendor!;
  until(w,()=>atCounter(w,36));
  until(w,()=>v.site===35 && v.staff.t>0);
  assert.equal(v.staff.p,36);
  assert.equal(atCounter(w,35),false);
  const live=save(w), a=live.amenities!;
  assert.deepEqual(live,w);
  until(live,()=>atCounter(live,35) && live.land[35].service===13);
  const checkout=save(live);
  tick(checkout);
  const paid=checkout.amenities!;
  assert.equal(paid.sites[35].assisted,2);
  assert.equal(paid.sites[36].assisted,1);
  assert.equal(paid.vendor!.served,3);
  assert.equal(paid.income,a.income+4);
  assert.equal(statement(checkout).closing,checkout.cash);
  const again=save(checkout);
  tick(again);
  assert.equal(again.amenities!.income,paid.income);
  assert.equal(assignVendor(again,35),"");
  assert.equal(again.amenities!.vendor!.circuit,undefined);
  assert.equal(startCircuit(again),"");
  assert.equal(assignVendor(again),"");
  until(again,()=>again.amenities!.vendor!.staff.p===gate);
  assert.equal(again.amenities!.vendor!.site,undefined);
  assert.deepEqual(save(again),again);
});

test("巡攤避開關攤，全部停業返程停薪，重開與停班",()=>{
  const w=build(fruitStand(),35,"鮮果攤");
  assert.equal(hireVendor(w,35),"");
  assert.equal(startCircuit(w),"");
  const {sites,vendor}=w.amenities!;
  until(w,()=>atCounter(w,35));
  sites[35].open=false;
  until(w,()=>atCounter(w,36));
  sites[36].open=false;
  until(w,()=>!w.shifts!.果攤員!.on && vendor!.staff.p===gate);
  const hours=vendor!.hours;
  for(let i=0;i<10;i++) tick(w);
  assert.equal(vendor!.hours,hours);
  assert.equal(vendor!.site,undefined);
  assert.deepEqual(save(w),w);
  sites[35].open=true;
  until(w,()=>atCounter(w,35));
  assert.equal(setShift(w,"果攤員","停班"),"");
  until(w,()=>vendor!.staff.p===gate);
  assert.equal(setShift(w,"果攤員","全天"),"");
  until(w,()=>atCounter(w,35));
  assert.equal(vendor!.circuit,true);
  assert.deepEqual(save(w),w);
});

test("拒絕虛報分攤人次與非法模式，舊檔不追填",()=>{
  const w=build(fruitStand(),35,"鮮果攤");
  assert.equal(hireVendor(w,35),"");
  until(w,()=>w.amenities!.vendor!.served>0);
  const a=w.amenities!;
  for(const assisted of [-1,0,1.5,a.sites[35].served+1]){
    const bad=save(w);
    bad.amenities!.sites[35].assisted=assisted;
    assert.throws(()=>save(bad));
  }
  const invalid=save(w);
  Object.assign(invalid.amenities!.vendor!,{circuit:1});
  assert.throws(()=>save(invalid));
  const bad=save(w);
  bad.amenities!.vendor!.served=0;
  assert.throws(()=>save(bad));
  delete a.sites[35].assisted;
  assert.deepEqual(save(w),w);
});

test("三攤同時預訂，優先可趕到的多筆訂單，原攤有人則留守",()=>{
  const w=build(build(fruitStand(),35,"鮮果攤"),38,"鮮果攤");
  assert.equal(hireVendor(w,36),"");
  until(w,()=>atCounter(w,36) && w.guests.length>=3);
  const book=(i:number,p:number)=>{
    const g=w.guests[i];
    g.p=p;
    g.t=0;
    g.phase=2;
    g.budget=8;
    g.outing!.hunger=90;
    for(const [id,s] of Object.entries(w.amenities!.sites)) s.open=+id===p;
    assert.ok(detour(w,g));
    assert.equal(g.goal,p);
    for(const s of Object.values(w.amenities!.sites)) s.open=true;
  };
  book(0,35);
  book(1,38);
  book(2,38);
  // G3 to I3 takes 34 ticks. With both visitors already there only
  // the second checkout is reachable, so the nearer F3 wins the tie.
  const near=structuredClone(w);
  assert.equal(startCircuit(near),"");
  assert.equal(near.amenities!.vendor!.site,35);
  for(const g of w.guests.slice(1,3)){
    g.p=36;
    g.path=[37,38];
  }
  assert.equal(startCircuit(w),"");
  assert.equal(w.amenities!.vendor!.site,38);
  assert.equal(assignVendor(w,35),"");
  assert.equal(startCircuit(w),"");
  assert.equal(w.amenities!.vendor!.site,35);
});
