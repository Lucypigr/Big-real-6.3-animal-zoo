import { catalog, demo, tick } from "../src/world.ts";
import { upgrade, network, pipePlan, connect } from "../src/utilities.ts";
import { recruit, provision, bookWaterVisits } from "../src/vet.ts";
import { borrow } from "../src/finance.ts";
import { decode } from "../src/archive.ts";
import { evidence } from "./evidence.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
const reload = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const rows = [];
for (const species of Object.keys(catalog).filter(
  (s) => catalog[s].domain === "水生",
)) {
  let w = demo(species);
  const loan = w.cash < 600;
  if (loan) assert.equal(borrow(w, 600), "");
  assert.equal(upgrade(w, 0), "");
  for (let i = 0; i < 1100; i++) tick(w);
  const ids = w.animals.filter((a) => a.waterInjury).map((a) => a.id);
  assert.ok(ids.length > 0, species);
  for (const site of network(w).sites) {
    const plan = pipePlan(w, site.p);
    if (plan) assert.equal(connect(w, site.p, plan.cost), "", species);
  }
  const expand = network(w).sites.some((s) => s.kind === "淨水泵" && s.issue);
  if (expand) assert.equal(upgrade(w, 1), "", species);
  for (let i = 0; i < 600; i++) tick(w);
  assert.deepEqual(w.utilities.waterLoss, {}, species);
  assert.equal(recruit(w), "", species);
  w.vet.auto = false;
  if (ids.length > 2) assert.equal(provision(w, "補藥"), "", species);
  const admission = bookWaterVisits(w);
  assert.equal(admission.added, ids.length, species);
  w = reload(w);
  for (let i = 0; i < 2400 && w.vet.orders.length; i++) tick(w);
  const recovered = ids.filter((id) =>
    w.animals.some((a) => a.id === id && !a.waterInjury && a.health === 100),
  );
  const row = {
    species,
    loan,
    expand,
    ids,
    recovered,
    remaining: w.vet.orders,
    checks: w.vet.checks,
    elapsed: w.time - 1700,
  };
  if (row.remaining.length) console.log(row, w.vet.status);
  if (!process.env.BASELINE) {
    assert.deepEqual(recovered, ids, species);
    assert.equal(w.vet.treatments, ids.length, species);
    assert.equal(w.vet.checks, ids.length, species);
    assert.ok(
      w.vet.history.every(
        (h) =>
          h.finding === "水質受損" &&
          h.waterInjury?.loss === 55 &&
          h.outcome === "已治療",
      ),
      species,
    );
  }
  assert.deepEqual(reload(w), w);
  rows.push(row);
}
fs.writeFileSync(
  process.env.OUT ?? evidence("water-visits"),
  JSON.stringify(rows, null, 2) + "\n",
);
console.log(
  rows.length,
  rows.filter((r) => r.loan).length,
  rows.filter((r) => r.remaining.length).length,
);
