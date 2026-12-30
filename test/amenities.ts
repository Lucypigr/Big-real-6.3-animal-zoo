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
