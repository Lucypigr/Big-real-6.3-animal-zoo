import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, demo, tick, type World } from "../src/world.ts";
import { toggleDepot } from "../src/depot.ts";
import { decode } from "../src/archive.ts";
import {
  balance,
  committedMeals,
  requestPack,
  refillHold,
  releasePack,
  reservePack,
  toggleRefill,
} from "../src/pantry.ts";
import { serveMeal } from "../src/nutrition.ts";

const restore = (w: World) =>
  decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
function steps(w: World, n: number) {
  while (n-- > 0) tick(w);
}
test("舊單保留，跨園讀回，停倉退回自動單，取消不自動重訂", () => {
  let w = fresh();
  assert.ok(toggleRefill(w, "植物"));
  toggleDepot(w);
  requestPack(w, "魚料");
  assert.ok(toggleRefill(w, "魚料"));
  w = restore(w);
  assert.equal(toggleRefill(w, "植物"), "");
  assert.ok(requestPack(w, "植物"));
  steps(w, 10);
  assert.equal(committedMeals(w), 60);
  w = restore(w);
  toggleDepot(w);
  steps(w, 30);
  assert.equal(committedMeals(w), 0);
  assert.equal(w.finance!.totals.care, 36);
  assert.equal(balance(w, "植物").stock, 0);
  assert.match(refillHold(w, "植物"), /停倉/);
  toggleDepot(w);
  steps(w, 10);
  assert.equal(committedMeals(w), 24);
  toggleRefill(w, "植物");
  steps(w, 40);
  assert.equal(committedMeals(w), 0);
  assert.equal(restore(w).finance!.totals.care, 36);
});
test("自動補貨留足手動單及周轉金，到貨再檢查，現金恢復才重試", () => {
  const w = fresh();
  toggleDepot(w);
  w.cash = 93;
  toggleRefill(w, "植物");
  steps(w, 10);
  assert.match(refillHold(w, "植物"), /周轉/);
  w.cash = 94;
  steps(w, 10);
  assert.equal(committedMeals(w), 24);
  requestPack(w, "魚料");
  steps(w, 30);
  assert.equal(w.cash, 58);
  assert.equal(balance(w, "魚料").stock, 4);
  assert.equal(w.depot!.pantry!.植物!.refills, 3);
  w.cash = 94;
  steps(w, 40);
  assert.equal(w.cash, 70);
  assert.equal(balance(w, "植物").stock, 4);
  assert.equal(w.depot!.pantry!.植物!.refills, 2);
});
test("釋出庫存取消不必要採購，三批用盡停止，讀回拒收偽造次數", () => {
  let w = demo("錦鯉");
  for (const a of w.animals) a.hunger = 0;
  toggleDepot(w);
  toggleRefill(w, "顆粒");
  steps(w, 40);
  assert.equal(reservePack(w, "顆粒"), 3);
  steps(w, 10);
  assert.equal(committedMeals(w), 30);
  assert.equal(releasePack(w, "顆粒"), 3);
  steps(w, 30);
  assert.equal(w.finance!.totals.care, 30);
  w = restore(w);
  for (const bad of [0, 1.5, 4, -1]) {
    const invalid = structuredClone(w);
    invalid.depot!.pantry!.顆粒!.refills = bad;
    assert.throws(() => restore(invalid));
  }
  for (const qty of [3, 3, 2, 3]) {
    for (const a of w.animals) delete a.mealPlan;
    assert.equal(reservePack(w, "顆粒"), qty);
    for (const a of w.animals) serveMeal(w, a);
    steps(w, 40);
  }
  assert.equal(w.depot!.pantry!.顆粒!.refills, undefined);
  assert.equal(w.finance!.totals.care, 90);
  assert.equal(balance(w, "顆粒").stock, 1);
});
test("兩類同刻出貨不超支，在途存讀與原園逐刻一致", () => {
  let w = fresh();
  toggleDepot(w);
  toggleRefill(w, "植物");
  toggleRefill(w, "魚料");
  steps(w, 10);
  const fake = structuredClone(w);
  fake.depot!.pantry!.植物!.refills = 1;
  assert.throws(() => restore(fake));
  assert.equal(committedMeals(w), 60);
  const copy = restore(w);
  steps(w, 50);
  steps(copy, 50);
  assert.deepEqual(copy.depot, w.depot);
  assert.equal(w.finance!.totals.care, 60);
  assert.equal(copy.cash, w.cash);
  const tight = fresh();
  toggleDepot(tight);
  tight.cash = 129;
  toggleRefill(tight, "植物");
  toggleRefill(tight, "魚料");
  steps(tight, 10);
  assert.equal(committedMeals(tight), 24);
  steps(tight, 40);
  assert.equal(tight.cash, 105);
  assert.equal(balance(tight, "魚料").stock, 0);
});
