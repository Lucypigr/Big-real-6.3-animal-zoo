import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, pondAccess, deliveryPath, gate } from "../src/world.ts";
import { admission } from "../src/admission.ts";
import { compareIntake, metrics } from "../src/intakeStudy.ts";
import { openLedger } from "../src/finance.ts";
import { decode } from "../src/archive.ts";
import { familySpace } from "../src/family.ts";
import { pondPlan } from "../src/pondPlan.ts";

test("付款前比較四岸，原園未異動；擴池、引進分帳，重載後實際取食與預測一致", () => {
  const w = demo("虹鱒");
  openLedger(w);
  const before = structuredClone(w);
  const result = compareIntake(w, "虹鱒", 81, "一對", undefined, true);
  assert.equal(result.gap, 6);
  assert.equal(result.options.length, 4);
  assert.equal(new Set(result.options.map((r) => r.side)).size, 4);
  assert.ok(metrics(result.selected).low < 100);
  assert.equal(metrics(result.options[0]).low, 100);
  for (const row of result.options) {
    const planned = admission(w, "虹鱒", 81, "一對", row.side);
    assert.ok(planned.next);
    assert.deepEqual(planned.expansion, row.expansion);
    assert.equal(planned.cost, 900);
    const live = decode(
      JSON.stringify({ date: "2026-12-30", world: planned.next }),
    ).world;
    assert.equal(live.finance!.totals.construction, 480);
    assert.equal(live.finance!.totals.animals, 420);
    assert.equal(pondAccess(live, 81).cells.size, 15);
    assert.equal(live.next, w.next + 2);
    assert.equal(live.time, w.time);
    assert.equal(familySpace(live, live.animals[3]).gap, 3);
    assert.equal(pondPlan(live, live.animals[3].id).cells.length, 3);
    for (const tile of [80, 114]) assert.ok(deliveryPath(live, gate, tile));
    let min = 100;
    const meals = new Map<number, number>();
    for (let i = 1; i <= row.duration; i++) {
      tick(live);
      for (const a of live.animals) {
        min = Math.min(min, a.health);
        if (a.hunger === 0 && !meals.has(a.id)) meals.set(a.id, i);
      }
    }
    assert.equal(metrics(row).low, min);
    assert.deepEqual(
      row.cohort.map((r) => r.firstMeal),
      live.animals.map((a) => meals.get(a.id)),
    );
    assert.equal(row.cash, live.cash);
  }
  assert.deepEqual(w, before);
});

test("少一元、岸地不足和非法方向不會先買魚；資金補齊後可重試", () => {
  const w = demo("虹鱒");
  w.cash = 899;
  const before = structuredClone(w);
  const plan = admission(w, "虹鱒", 81, "一對", 0);
  assert.match(plan.issue!, /尚缺 \$1$/);
  assert.equal(plan.next, undefined);
  assert.deepEqual(w, before);
  w.cash++;
  assert.equal(admission(w, "虹鱒", 81, "一對", 0).next?.cash, 0);
  assert.match(admission(w, "虹鱒", 81, "一對", 4).issue!, /岸向/);
  for (const tile of w.land) if (tile.type === "草地") tile.h = 1;
  const blocked = structuredClone(w);
  assert.match(admission(w, "虹鱒", 81, "一對", 2).issue!, /同高空岸不足/);
  assert.deepEqual(w, blocked);
});

test("單隻可只補成年需要，充足時不追加施工", () => {
  const w = demo("虹鱒");
  const plan = admission(w, "虹鱒", 81, "雌", 1);
  assert.equal(plan.gap, 0);
  assert.equal(plan.expansion?.length, 3);
  assert.equal(plan.next?.animals.length, 4);
  const koi = demo("錦鯉");
  assert.match(admission(koi, "錦鯉", 81, "雄", 0).issue!, /面積已足夠/);
  assert.equal(admission(koi, "錦鯉", 81, "雄").expansion?.length, 0);
});
