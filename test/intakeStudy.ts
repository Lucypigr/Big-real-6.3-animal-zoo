import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, fresh, edit } from "../src/world.ts";
import {
  compareIntake,
  metrics,
  intakeStudy,
  compareRows,
} from "../src/intakeStudy.ts";
import { admission } from "../src/admission.ts";
import { decode } from "../src/archive.ts";
import { dayTicks } from "../src/finance.ts";
import { care } from "../src/care.ts";

test("同池五尾虹鱒改落點，實際餵食、健康和現金符合兩天預測", () => {
  const w = demo("虹鱒");
  const original = structuredClone(w);
  const progress: number[] = [];
  const comparison = compareIntake(w, "虹鱒", 81, "一對", (n) =>
    progress.push(n),
  );
  assert.deepEqual(w, original);
  const { base, selected, options } = comparison;
  assert.equal(base.cohort.length, 3);
  assert.equal(options.length, 4);
  assert.deepEqual(progress, [1, 2, 3, 4, 5, 6]);
  const best = options[0];
  assert.ok(compareRows(best, selected) < 0);
  assert.ok(metrics(selected).low < 100);
  assert.equal(metrics(best).low, 100);
  assert.ok(metrics(selected).wait > metrics(best).wait);
  for (const r of [selected, best]) {
    const a = admission(w, "虹鱒", r.places[0], "一對");
    assert.deepEqual(a.places, r.places);
    assert.ok(a.next);
    const live = decode(
      JSON.stringify({ world: a.next, date: "2026-12-30" }),
    ).world;
    const stats = live.animals.map((a) => ({
      last: a.hunger,
      count: 0,
      first: 0,
      low: a.health,
    }));
    let cash = live.cash;
    for (let step = 1; step <= 2 * dayTicks; step++) {
      tick(live);
      cash = Math.min(cash, live.cash);
      live.animals.forEach((fish, i) => {
        const s = stats[i];
        if (fish.hunger < s.last) {
          s.count++;
          s.first ||= step;
        }
        s.last = fish.hunger;
        s.low = Math.min(s.low, fish.health);
      });
    }
    assert.equal(live.cash, r.cash);
    assert.equal(cash, r.minCash);
    assert.deepEqual(
      stats.map((s) => [s.count, s.first, s.low]),
      r.cohort.map((s) => [s.meals, s.firstMeal, s.low]),
    );
  }
});
test("無食臺時不把接近或上一餐算成新進食，第二格不足仍拒絕", () => {
  const w = fresh();
  for (const p of [81, 82]) assert.equal(edit(w, p, "池塘"), "");
  assert.throws(() => compareIntake(w, "錦鯉", 81, "一對"), /第二/);
  const plan = admission(w, "錦鯉", 81, "雌");
  assert.ok(plan.next);
  const report = intakeStudy(plan.next);
  assert.equal(metrics(report).missed, 1);
  assert.equal(report.cohort[0].meals, 0);
  assert.ok(metrics(report).low < 100);
  assert.equal(plan.next.time, 0);
  assert.equal(w.animals.length, 0);
});
test("跨區居民不算進首餐統計，原有動物與新加入者一起競爭", () => {
  const w = demo("赤狐");
  assert.equal(edit(w, 0, "赤狐"), "");
  const zone = care(w, w.animals[0]).cells;
  const report = compareIntake(w, "赤狐", 81, "一對");
  assert.deepEqual(
    report.base.cohort.map((a) => a.id),
    [1, 2],
  );
  for (const row of [report.selected, ...report.options]) {
    assert.ok(row.places.every((p) => zone.has(p)));
    assert.deepEqual(
      row.cohort.map((a) => a.id),
      [1, 2, 4, 5],
    );
  }
});
