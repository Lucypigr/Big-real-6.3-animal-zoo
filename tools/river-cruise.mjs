import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { fresh, tick } from "../src/world.ts";
import { cruisePark } from "../src/riverPark.ts";
import { repairBoat, dispatchBoat } from "../src/boat.ts";
import { decode } from "../src/archive.ts";
import { statement } from "../src/finance.ts";
import { evidence } from "./evidence.mjs";
const plan = cruisePark(fresh());
let w = plan.world;
w.open = true;
const control = structuredClone(w),
  details = [];
let minimum = 100;
for (let t = 1; t <= 9000; t++) {
  for (const s of [w, control]) {
    tick(s);
    if (s.boat.line.mode === "待修") {
      assert.equal(repairBoat(s), "");
      assert.equal(dispatchBoat(s), "");
    }
  }
  minimum = Math.min(minimum, ...w.animals.map((a) => a.health));
  if (t % 300) continue;
  w = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
  assert.deepEqual(w, control);
  const { income, costs, trips, served, repairs } = w.boat;
  assert.equal(statement(w).closing, w.cash);
  assert.equal(income, served * 8);
  assert.equal(costs, 360 + trips * 5 + repairs * 32);
  details.push({
    t,
    income,
    costs,
    trips,
    served,
    repairs,
    cash: w.cash,
    views: w.views,
    sales: w.sales,
    minimum,
  });
}
console.log(details.at(-1));
assert.ok(
  w.boat.repairs > 1 &&
    w.sales &&
    w.views &&
    w.keeper.delivered &&
    minimum === 100,
);
writeFileSync(
  process.argv[2] ?? evidence("river-cruise"),
  JSON.stringify({ cost: plan.cost, details }, null, 2) + "\n",
);
