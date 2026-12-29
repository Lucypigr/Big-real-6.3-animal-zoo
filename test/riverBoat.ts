import assert from "node:assert/strict";
import { fresh, tick } from "../src/world.ts";
import { cruisePark } from "../src/riverPark.ts";
import { decode } from "../src/archive.ts";
import { statement } from "../src/finance.ts";
const seed = fresh();
for (const cash of [4813, 5252, 5253, 5257, 5258, 6000]) {
  const blank = { ...structuredClone(seed), cash },
    copy = structuredClone(blank);
  const plan = cruisePark(blank);
  assert.deepEqual(blank, copy);
  if (cash < 5258) {
    assert.ok(plan.error);
    continue;
  }
  const w = plan.world;
  assert.ok(w);
  assert.equal(w.cash, cash - 5253);
  assert.deepEqual(w.boat?.line?.path, [34, 35, 36]);
  assert.ok(cruisePark(w).error);
  assert.equal(statement(w).closing, w.cash);
  if (cash === 6000) {
    w.open = true;
    for (let n = 0; n < 500 && !w.boat?.line?.riders.length; n++) tick(w);
    assert.ok(w.boat?.line?.riders.length);
    assert.deepEqual(
      decode(JSON.stringify({ world: w, date: "2026-12-30" })).world,
      w,
    );
  }
}
