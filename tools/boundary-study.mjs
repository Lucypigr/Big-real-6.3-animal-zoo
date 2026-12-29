import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { evidence } from "./evidence.mjs";
import { boundaryPark, partition } from "../src/partition.ts";
import { fresh, tick, catalog, demo } from "../src/world.ts";
import { felids } from "../src/felids.ts";
import { divert } from "../src/mixing.ts";
import { alarm, startWatch } from "../src/safety.ts";
import { decode } from "../src/archive.ts";
const boundary = [],
  flights = [];
const reload = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
for (const species of [...felids, "異齒龍"]) {
  for (const plan of ["不干預", "一次分流", "隔離"]) {
    let w = boundaryPark(fresh(), species).world;
    let low = 100,
      alerts = 0,
      running = 0,
      fleeing = 0,
      first = 0;
    w.open = true;
    for (let i = 0; i < 6000; i++) {
      tick(w);
      if (w.mixing.alerts.some((p) => p.since === w.time)) alerts++;
      if (w.animals[0].action === "追逐") {
        running++;
        first ||= w.time;
      }
      if (w.animals[1].action === "逃避") fleeing++;
      low = Math.min(low, ...w.animals.map((a) => a.health));
      if (w.time === 39) {
        assert.ok(w.mixing.alerts.length);
        if (plan === "一次分流") assert.equal(divert(w), "");
        if (plan === "隔離") {
          const result = partition(w);
          assert.equal(result.error, "");
          assert.deepEqual(result.cells, [112]);
          w = result.world;
        }
      }
      if (w.time === 39 || !(w.time % 500)) {
        const saved = reload(w);
        assert.deepEqual(saved, w);
        w = saved;
      }
    }
    const {
      time,
      spent,
      tickets,
      sales,
      cash,
      views,
      mixing: { injuries, rescues },
    } = w;
    assert.equal(cash, 6000 + tickets + sales - spent);
    if (plan === "隔離") {
      assert.equal(injuries, 0);
      assert.equal(alerts, 1);
      assert.equal(low, 100);
    }
    boundary.push({
      species,
      plan,
      time,
      alerts,
      first,
      running,
      fleeing,
      injuries,
      rescues,
      low,
      spent,
      tickets,
      sales,
      cash,
      views,
    });
    console.log(species, plan, low, alerts, injuries, views);
  }
}
for (const species of Object.keys(catalog).filter(
  (s) => catalog[s].domain === "飛行",
)) {
  let w = demo(species);
  assert.equal(startWatch(w), "");
  for (let i = 0; i < 400; i++) tick(w);
  assert.equal(alarm(w), "");
  const stages = {};
  let low = 100;
  for (let i = 0; w.watch.incident && i < 900; i++) {
    const e = w.watch.incident;
    stages[e.stage] ??= w.time;
    if (e.stage === "越界") assert.equal(w.guests.length, 0);
    if (i % 17 === 0) {
      const saved = reload(w);
      assert.deepEqual(saved, w);
      w = saved;
    }
    tick(w);
    low = Math.min(low, ...w.animals.map((a) => a.health));
  }
  const report = w.watch.report;
  assert.equal(report.cost, 110);
  assert.ok(report.count);
  const before = w.tickets;
  w.open = true;
  for (let i = 0; i < 250; i++) tick(w);
  assert.ok(w.tickets > before);
  flights.push({
    species,
    stages,
    low,
    report,
    newTickets: w.tickets - before,
  });
}
writeFileSync(
  evidence("boundary"),
  JSON.stringify({ boundary, flights }, null, 2) + "\n",
);
