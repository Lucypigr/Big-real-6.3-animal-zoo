import { drillForecast } from "../src/drillForecast.ts";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { safeHarbour } from "../src/riverPark.ts";
import { fresh, tick } from "../src/world.ts";
import { alarm } from "../src/safety.ts";
import { repairBoat, dispatchBoat } from "../src/boat.ts";
import { decode } from "../src/archive.ts";
import { statement, borrow } from "../src/finance.ts";
import { evidence } from "./evidence.mjs";
const rows = [];
for (const strategy of ["early", "reserve", "forecast"]) {
  const reserve = strategy === "early" ? 0 : 650;
  let prediction,
    retry = 0;
  let w = safeHarbour(fresh()).world;
  w.open = true;
  let visitors = 0,
    aboard = 0,
    alarmCash = 0,
    alarmTime = 0,
    pre = 0,
    minimum = Infinity,
    health = 100,
    reopened = false,
    loads = 0;
  const stages = new Set();
  for (let n = 1; n <= 9000; n++) {
    tick(w);
    const b = w.boat,
      l = b.line;
    if (
      !alarmTime &&
      w.cash >= reserve &&
      l.elapsed > 22 &&
      w.guests.length >= 9 &&
      n >= retry
    ) {
      const preview = drillForecast(w);
      if (
        !preview.error &&
        (strategy !== "forecast" ||
          (preview.complete && preview.drop === 0 && preview.minimum >= 0))
      ) {
        assert.equal(alarm(w), "");
        prediction = preview;
        visitors = w.guests.length;
        aboard = l.riders.length;
        alarmTime = n;
        alarmCash = w.cash;
        pre = b.income;
        assert.equal(l.mode, "召回");
      } else retry = n + 50;
    }
    if (alarmTime && !reopened) {
      minimum = Math.min(w.cash, minimum);
      assert.equal(pre, b.income);
      if (w.watch.incident) stages.add(w.watch.incident.stage);
      else {
        assert.equal(w.guests.length, 0);
        assert.equal(l.riders.length, 0);
        assert.equal(w.watch.report.count, visitors);
        if (w.cash < 0) assert.equal(borrow(w, 600), "");
        w.open = true;
        reopened = true;
      }
    }
    if (!w.watch.incident) {
      if (l.mode === "待修") repairBoat(w);
      if (!["候船", "航行", "召回"].includes(l.mode)) dispatchBoat(w);
    }
    health = Math.min(health, ...w.animals.map((a) => a.health));
    if (w.watch.incident ? n % 13 === 0 : n % 300 === 0) {
      const loaded = decode(
        JSON.stringify({ world: w, date: "2026-12-30" }),
      ).world;
      assert.deepEqual(loaded, w);
      assert.equal(statement(w).closing, w.cash);
      w = loaded;
      loads++;
    }
  }
  assert.ok(reopened && aboard && w.shelters.sheltered && w.boat.income > pre);
  assert.equal(w.depot.used, w.keeper.delivered);
  assert.equal(w.depot.stock + w.depot.used, 6 * w.depot.arrivals);
  assert.equal(prediction.minimum, minimum);
  assert.equal(prediction.elapsed, w.watch.report.elapsed);
  assert.equal(prediction.refuge, w.shelters.sheltered);
  const result = {
    strategy,
    prediction,
    loan: w.finance.loan?.balance ?? 0,
    reserve,
    visitors,
    aboard,
    alarmTime,
    alarmCash,
    minimum,
    stages: [...stages],
    sheltered: w.shelters.sheltered,
    report: w.watch.report,
    loads,
    health,
    stock: w.depot.stock,
    used: w.depot.used,
    served: w.boat.served,
    cash: w.cash,
  };
  console.log(result);
  rows.push(result);
}
assert.ok(
  rows[0].minimum < 0 &&
    rows[1].minimum >= 0 &&
    rows[1].prediction.drop > 0 &&
    rows[2].health === 100 &&
    rows[2].minimum >= 0,
);
writeFileSync(
  process.argv[2] ?? evidence("harbour"),
  JSON.stringify(rows, null, 2) + "\n",
);
