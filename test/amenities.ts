import { recruit } from "../src/personnel.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  amenityPlan,
  configure,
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
