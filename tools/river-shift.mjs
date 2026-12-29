// Joint operational test. Start with a paid blank-site blueprint and compare
// an uninterrupted park with a park loaded from a save every 30 seconds.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { fresh, tick } from "../src/world.ts";
import { riverPark } from "../src/riverPark.ts";
import { decode } from "../src/archive.ts";
import { statement } from "../src/finance.ts";
import { paidSince } from "../src/shifts.ts";
import { companions } from "../src/bonds.ts";
import { evidence } from "./evidence.mjs";
const plan = riverPark(fresh(), true);
assert.ok(plan.world, plan.error);
let w = plan.world;
w.open = true;
const uninterrupted = structuredClone(w);
const details = [],
  begin = w.cash;
let simultaneous = 0,
  minimum = 100,
  peak = 0,
  resting = 0;
for (let i = 1; i <= 9000; i++) {
  tick(w);
  tick(uninterrupted);
  const e = w.shifts.補給員;
  if (e.rest && !e.on) resting++;
  if (w.land[w.keeper.p].span && w.guests.some((g) => w.land[g.p].span))
    simultaneous++;
  minimum = Math.min(minimum, ...w.animals.map((a) => a.health));
  peak = Math.max(peak, companions(w, 1)[0]?.score ?? 0);
  if (i % 300) continue;
  w = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
  assert.deepEqual(w, uninterrupted);
  assert.equal(statement(w).closing, w.cash);
  assert.equal(e.worked + e.off, w.time);
  assert.equal(paidSince(w, "補給員"), 20 * Math.floor(e.worked / 100));
  details.push({
    tick: i,
    visits: w.views,
    tea: w.sales,
    cash: w.cash,
    health: minimum,
    deliveries: w.keeper.delivered,
    worked: e.worked,
    off: e.off,
    wages: paidSince(w, "補給員"),
    affinity: companions(w, 1)[0]?.score ?? 0,
  });
}
assert.ok(
  resting &&
    simultaneous &&
    peak >= 20 &&
    w.keeper.delivered > 0 &&
    w.views > 0 &&
    w.sales > 0,
);
assert.equal(minimum, 100);
const report = {
  begin,
  price: plan.cost,
  simultaneous,
  resting,
  peak,
  details,
};
console.log({ simultaneous, resting, peak }, details.at(-1));
writeFileSync(
  process.argv[2] ?? evidence("river-shift"),
  JSON.stringify(report, null, 2) + "\n",
);
