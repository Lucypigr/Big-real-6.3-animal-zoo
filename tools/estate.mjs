import { fresh, hire, tick, displaySpecies } from "../src/world.ts";
import { seniorAt } from "../src/growth.ts";
import { phases, expand } from "../src/blueprint.ts";
import { decode } from "../src/archive.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const parks = [],
  report = [];
for (const mixed of [false, true]) {
  let w = fresh();
  const stages = [];
  for (const phase of phases) {
    while (w.cash < phase.cost + 400 && w.time < 24000) tick(w);
    const before = w.cash;
    const result = expand(w, phase.index, mixed);
    assert.ok(result.world, result.error);
    w = result.world;
    assert.equal(w.cash, before - phase.cost);
    if (!phase.index) {
      hire(w, true);
      w.open = true;
    }
    w.pricing.fee = [35, 35, 45, 45][phase.index];
    stages.push({
      tick: w.time,
      cost: phase.cost,
      cash: w.cash,
      fee: w.pricing.fee,
    });
  }
  for (let i = 0; i < 1800; i++) tick(w);
  const saved = JSON.stringify({ world: w, date: "2026-12-29" });
  assert.deepEqual(decode(saved).world, w);
  assert.equal(new Set(w.animals.map((a) => a.species)).size, 8);
  assert.ok(
    w.land.filter((c) => c.type === "觀景臺").every((c) => c.sightings > 0),
  );
  assert.ok(w.animals.every((a) => a.health > 90));
  parks.push(structuredClone(w));
  const brief = () => ({
    tick: w.time,
    cash: w.cash,
    admissions: w.tickets,
    sales: w.sales,
    spent: w.spent,
    refused: w.pricing.declined,
    views: w.views,
    decks: w.land.filter((c) => c.type === "觀景臺").map((c) => c.sightings),
    delivered: w.keeper.delivered,
    health: Math.min(...w.animals.map((a) => a.health)),
  });
  const snapshot = brief();
  const fed = new Set(),
    seen = new Set(),
    drank = new Set(),
    stations = new Set();
  let lowest = 100;
  for (let i = 0; i < 18000; i++) {
    const target = w.keeper.job,
      loads = w.keeper.delivered;
    tick(w);
    if (w.keeper.delivered > loads) stations.add(target);
    for (const a of w.animals) {
      if (a.action === "進食") fed.add(a.id);
      if (a.action === "飲水") drank.add(a.species);
      lowest = Math.min(lowest, a.health);
    }
    if (i % 100 === 0) for (const s of displaySpecies(w)) seen.add(s);
  }
  console.log(
    mixed,
    stages,
    snapshot,
    brief(),
    lowest,
    fed.size,
    drank.size,
    seen.size,
    stations.size,
  );
  assert.equal(fed.size, w.animals.length);
  assert.equal(drank.size, 5);
  assert.equal(seen.size, 8);
  assert.equal(stations.size, 9);
  assert.ok(lowest >= 90 && w.cash > snapshot.cash);
  report.push({
    mixed,
    stages,
    snapshot,
    after30min: brief(),
    lowest,
    fed: fed.size,
    drank: [...drank],
    visible: [...seen],
    stations: [...stations],
  });
}
// The shipped 0.1.31 parks exercise migrations. Rebuilding them using
// today's delivery timing would erase the historical play state.
const legacy = JSON.parse(fs.readFileSync("src/estate.json", "utf8"));
assert.equal(legacy.length, 2);
const historic = JSON.parse(
  fs.readFileSync("test/fixtures/estate-f4eeffe.json", "utf8"),
);
const earlierReport = JSON.parse(
  fs.readFileSync("docs/estate-0165.json", "utf8"),
);
assert.equal(historic.length, 2);
for (const [i, world] of historic.entries()) {
  const { tick, cash, views, decks } = earlierReport[i].snapshot;
  assert.deepEqual(
    [
      world.time,
      world.cash,
      world.views,
      world.land.filter((c) => c.type === "觀景臺").map((c) => c.sightings),
    ],
    [tick, cash, views, decks],
  );
}
for (const world of [...legacy, ...historic]) {
  const migrated = decode(JSON.stringify({ world, date: "2026-12-29" })).world;
  assert.equal(migrated.time, world.time);
  assert.equal(migrated.cash, world.cash);
  assert.deepEqual(migrated.animals, world.animals);
  assert.deepEqual(
    decode(JSON.stringify({ world: migrated, date: "2026-12-29" })).world,
    migrated,
  );
}
// 0adafff includes guest visits, full-stay observation and construction reactions.
// Derive adult arrival dates from the original construction report, not
// the current run. Historical save files themselves must stay untouched.
const baseline = JSON.parse(
  fs.readFileSync("test/fixtures/estate-0adafff.json", "utf8"),
);
const operations = JSON.parse(
  fs.readFileSync("docs/estate-01116.json", "utf8"),
);
for (const [i, park] of baseline.entries()) {
  // New builds remember exactly the original oak sites occupied by this
  // blueprint. Keep the 0adafff fixture and its migration checks unchanged.
  for (const tile of [27,62,76,79,88,151,153,163,196,198,203,205]) {
    assert.equal(park.land[tile].type,tile===79?"池塘":"圍欄");
    park.land[tile].clearedOak=true;
  }
  for (const a of park.animals) {
    if (a.rearedSince !== undefined) continue;
    const phase = phases.find((q) => q.lots.some((l) => l.tool === a.species));
    a.adultSince = operations[i].stages[phase.index].tick;
  }
}
assert.deepEqual(baseline, parks);
// Compare new operations against an independent reference for the senior
// schedule. The same parks without arrival dates retain the historical
// adult costs and must still reproduce the complete original 30-minute run.
const seniorReport = JSON.parse(
  fs.readFileSync("docs/estate-023.json", "utf8"),
);
assert.deepEqual(seniorReport, report);
for (const [i, w] of JSON.parse(
  fs.readFileSync("test/fixtures/estate-0adafff.json", "utf8"),
).entries()) {
  const old = operations[i],
    current = report[i];
  for (const k of [
    "mixed",
    "stages",
    "snapshot",
    "stations",
    "visible",
    "fed",
    "drank",
    "lowest",
  ])
    assert.deepEqual(current[k], old[k]);
  const firstSenior = Math.min(...parks[i].animals.map(seniorAt));
  assert.ok(firstSenior > w.time && firstSenior < old.after30min.tick);
  for (let step = 0; step < 18000; step++) tick(w);
  assert.deepEqual(old.after30min, {
    tick: w.time,
    cash: w.cash,
    admissions: w.tickets,
    sales: w.sales,
    spent: w.spent,
    refused: w.pricing.declined,
    views: w.views,
    decks: w.land.filter((c) => c.type === "觀景臺").map((c) => c.sightings),
    delivered: w.keeper.delivered,
    health: Math.min(...w.animals.map((a) => a.health)),
  });
}

// Keep the export workflow separate from the shipped save and the test oracle.
if (process.argv.includes("--write")) {
  const dir = fs.mkdtempSync("/tmp/estate-");
  fs.writeFileSync(dir + "/estate.json", JSON.stringify(parks) + "\n");
  fs.writeFileSync(
    dir + "/report.json",
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(dir);
}
