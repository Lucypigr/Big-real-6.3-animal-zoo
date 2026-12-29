import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { fresh, tick } from "../src/world.ts";
import { cruisePark } from "../src/riverPark.ts";
import { dispatchBoat, repairBoat, sailingWait } from "../src/boat.ts";
import { decode } from "../src/archive.ts";
import { sound } from "../src/crowdNoise.ts";
import { statement } from "../src/finance.ts";
import { evidence } from "./evidence.mjs";
const results = [];
for (const dwell of [20, 60]) {
  let w = cruisePark(fresh()).world;
  const capital = w.boat.costs;
  assert.equal(dispatchBoat(w), "");
  assert.equal(sailingWait(w, dwell), "");
  assert.equal(dispatchBoat(w), "");
  w.open = true;
  w.quiet.traffic = true;
  let busy = 0,
    maxQueue = 0,
    pressure = 0,
    motorSeconds = 0,
    shore = 0;
  for (let t = 1; t <= 9000; t++) {
    tick(w);
    const l = w.boat.line;
    if (l.mode === "待修") {
      assert.equal(repairBoat(w), "");
      assert.equal(dispatchBoat(w), "");
    }
    if (l.riders.length) busy++;
    maxQueue = Math.max(maxQueue, l.queue.length);
    if (t % 10 === 0) {
      const reading = sound(w);
      if (reading.traffic.size) motorSeconds++;
      if (reading.index[50] >= 22) shore++;
      if (w.animals.some((a) => a.tension >= 25)) pressure++;
    }
    if (t % 300 === 0) {
      const loaded = decode(
        JSON.stringify({ world: w, date: "2026-12-30" }),
      ).world;
      assert.deepEqual(w, loaded);
      w = loaded;
      assert.equal(w.boat.line.dwell ?? 20, dwell);
      assert.equal(statement(w).closing, w.cash);
    }
  }
  const { served, income, costs, trips, repairs } = w.boat;
  assert.ok(
    busy &&
      motorSeconds &&
      maxQueue &&
      repairs &&
      served > 0 &&
      served <= trips * 4,
  );
  results.push({
    waitSeconds: dwell / 10,
    served,
    trips,
    maxQueue,
    repairs,
    capital,
    income,
    running: costs - capital,
    margin: income - costs + capital,
    parkCash: w.cash,
    motorSeconds,
    shoreOverThresholdSeconds: shore,
    animalStressSeconds: pressure,
  });
}
console.table(results);
writeFileSync(
  process.argv[2] ?? evidence("fleet"),
  JSON.stringify(results, null, 2) + "\n",
);
