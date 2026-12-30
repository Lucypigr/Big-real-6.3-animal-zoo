import { network, pipePlan, connect } from "../src/utilities.ts";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { catalog, tick } from "../src/world.ts";
import { recruit, request } from "../src/vet.ts";
import { visitQuote } from "../src/vetAccess.ts";
import { decode } from "../src/archive.ts";
import { enclosure } from "./vet-enclosure.mjs";
import { evidence, version } from "./evidence.mjs";
const results = [];
for (const species of Object.keys(catalog).filter(
  (k) => catalog[k].domain === "水生",
)) {
  for (const layers of [1, 2, 3]) {
    const w = enclosure(species, layers, true);
    for (const site of network(w).sites) {
      const quote = pipePlan(w, site.p);
      if (quote) assert.equal(connect(w, site.p, quote.cost), "");
    }
    for (let i = 0; i < 600; i++) tick(w);
    assert.deepEqual(w.utilities.waterLoss, {});
    assert.equal(recruit(w), "");
    w.vet.auto = false;
    assert.match(request(w, 1), /無法到達/);
    const plan = visitQuote(w, 1);
    assert.equal(plan.cost, 45 * layers);
    assert.deepEqual(plan.added, [1]);
    assert.equal(request(plan.draft, 1), "");
    const live = plan.booked;
    assert.deepEqual(live, plan.draft);
    assert.equal(live.cash, w.cash - plan.cost);
    assert.match(request(live, 1), /已安排/);
    const seen = new Set();
    while (!live.vet.progress && live.time < 2300) {
      tick(live);
      seen.add(live.vet.staff.p);
    }
    assert.ok(live.vet.progress, species);
    assert.ok(plan.doors.every((p) => seen.has(p)));
    const copy = decode(
      JSON.stringify({ world: live, date: "2026-12-30" }),
    ).world;
    for (let i = 0; i < 40; i++) {
      tick(live);
      tick(copy);
    }
    assert.deepEqual(copy, live);
    assert.equal(copy.vet.stock, 1);
    assert.equal(copy.vet.treatments, 1);
    assert.equal(copy.animals[0].health, 100);
    results.push({
      species,
      layers,
      doors: plan.doors,
      cost: plan.cost,
      at: copy.time - 40,
    });
  }
}
assert.ok(results.length >= 93);
writeFileSync(
  evidence("vet-access"),
  JSON.stringify({ version, combined: true, results }, null, 2) + "\n",
);
console.log(results.length);
