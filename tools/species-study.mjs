import { fresh, hire, edit, catalog, tick } from "../src/world.ts";
import { studySpecies } from "../src/speciesStudy.ts";
import { rigContracts } from "../src/fauna.ts";
import { admission } from "../src/admission.ts";
import { evidence } from "./evidence.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
const families = new Set(),
  rows = [],
  baselines = {};
for (const { family, species, domain } of rigContracts.values()) {
  if (families.has(family)) continue;
  families.add(family);
  const w = fresh();
  for (const p of [22, 37, 52, 67, 82])
    assert.equal(edit(w, p, p === 82 ? "觀景臺" : "步道"), "");
  for (const p of [96, 99]) assert.equal(edit(w, p, "食臺"), "");
  const water = domain === "水生";
  const ponds = water
    ? [
        95, 97, 98, 100, 110, 111, 112, 113, 114, 115, 125, 126, 127, 128, 129,
        130, 140, 141, 142, 143, 144, 145,
      ]
    : [112, 113, 114];
  for (const p of ponds) assert.equal(edit(w, p, "池塘"), "");
  w.open = true;
  hire(w, true);
  const before = structuredClone(w);
  studySpecies(w, species, 97, "一對", (row) => {
    if (!row.species) {
      baselines[family] = row.result;
      return;
    }
    const plan = admission(w, row.species, 97, "一對");
    assert.equal(plan.issue, row.issue);
    assert.ok(plan.next, row.species + " " + plan.issue);
    const trial = plan.next;
    let minCash = trial.cash;
    for (let step = 0; step < 1200; step++) {
      tick(trial);
      minCash = Math.min(minCash, trial.cash);
    }
    const r = row.result;
    assert.equal(r.cash, trial.cash);
    assert.equal(r.minCash, minCash);
    assert.equal(r.tickets, trial.tickets);
    assert.equal(r.views, trial.views);
    assert.equal(r.newcomers, trial.views);
    assert.equal(r.incoming.count, 2);
    assert.equal(r.cost, 2 * catalog[row.species].cost);
    rows.push({ family, ...row });
  });
  assert.deepEqual(w, before);
}
assert.equal(new Set(rows.map((r) => r.species)).size, rigContracts.size);
console.log(
  families.size,
  rows.length,
  "missed",
  rows.filter((r) => r.result.incoming.missed).map((r) => r.species),
  "unseen",
  rows.filter((r) => !r.result.views).map((r) => r.species),
);
fs.writeFileSync(
  process.env.OUT || evidence("species-study"),
  JSON.stringify({ baselines, rows }, null, 2) + "\n",
);
