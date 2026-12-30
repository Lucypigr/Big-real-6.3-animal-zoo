import { setShift } from "../src/shifts.ts";
import {
  rotationOptions,
  cashStudy,
  projectCash,
  remaining,
} from "../src/cashStudy.ts";
import assert from "node:assert/strict";
import { demo, tick, edit } from "../src/world.ts";
import { amenityPlan } from "../src/amenities.ts";
import { toggleClerk } from "../src/gift.ts";
import {
  combineStops,
  enableCleaning,
  installBin,
  recruitCleaner,
} from "../src/cleaning.ts";
import { decode } from "../src/archive.ts";
import { statement } from "../src/finance.ts";
const rows = [];
for (const grouped of [false, true])
  for (const extra of [[], [35], [35, 21]]) {
    const base = demo();
    assert.equal(edit(base, 36, "禮品店"), "");
    assert.equal(toggleClerk(base, 36), "");
    if (grouped) base.parties = true;
    let park = base;
    for (const p of extra) {
      const plan = amenityPlan(park, p, p === 35 ? "鮮果攤" : "公廁");
      assert.ok(plan.world, plan.error);
      park = plan.world;
    }
    assert.equal(enableCleaning(park), "");
    assert.equal(installBin(park, 36), "");
    assert.equal(recruitCleaner(park), "");
    assert.equal(combineStops(park, true), "");
    const initial = structuredClone(park);
    const results = [];
    cashStudy(park, (row) => results.push(row));
    const initialCount = results.length;
    for (const plan of remaining(park, results))
      results.push(projectCash(park, plan));
    assert.equal(results.length, 16);
    assert.equal(remaining(park, results).length, 0);
    assert.deepEqual(park, initial);
    const baseline = results.reduce((a, b) => (a.end >= b.end ? a : b));
    for (const plan of rotationOptions(park, baseline.plan, results))
      results.push(projectCash(park, plan));
    assert.equal(results.length, 19);
    const best = results.reduce((a, b) => (a.end >= b.end ? a : b));
    // Independently replay the UI operations, including reloading the park.
    const w = structuredClone(park);
    w.pricing.fee = best.plan.fee;
    for (const p of best.plan.bins) assert.equal(installBin(w, p), "");
    for (const p of best.plan.shops) assert.equal(toggleClerk(w, p), "");
    if (best.plan.shift)
      assert.equal(setShift(w, "補給員", best.plan.shift), "");
    let replay = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
    assert.equal(replay.cash, best.start);
    for (const cash of best.days) {
      for (let i = 0; i < 600; i++) tick(replay);
      assert.equal(replay.cash, cash);
      assert.equal(statement(replay).closing, cash);
      replay = decode(
        JSON.stringify({ world: replay, date: "2026-12-30" }),
      ).world;
    }
    rows.push({
      grouped,
      initialCount,
      sites: 2 + extra.length,
      opening: park.cash,
      results,
    });
  }
console.log(JSON.stringify(rows, null, 2));
