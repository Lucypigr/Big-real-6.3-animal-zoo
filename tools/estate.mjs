import { fresh, hire, tick, displaySpecies } from "../src/world.ts";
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
if (process.argv.includes("--write")) {
  fs.writeFileSync("src/estate.json", JSON.stringify(parks) + "\n");
  fs.writeFileSync(
    "docs/estate-0131.json",
    JSON.stringify(report, null, 2) + "\n",
  );
} else
  assert.deepEqual(
    JSON.parse(fs.readFileSync("src/estate.json", "utf8")),
    parks,
  );
