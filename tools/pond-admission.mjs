import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { demo, tick, catalog, toolCost } from "../src/world.ts";
import { admission } from "../src/admission.ts";
import { compareIntake, metrics, shores } from "../src/intakeStudy.ts";
import { decode } from "../src/archive.ts";
const rows = [];
for (const { species, at, sites, space, reserved, current } of JSON.parse(
  readFileSync("docs/intake-0289.json"),
)) {
  if (!current || catalog[species].domain !== "水生" || space >= reserved)
    continue;
  const w = demo(species);
  while (w.time < at) tick(w);
  const original = structuredClone(w);
  const r = compareIntake(w, species, sites[0], "一對", undefined, true);
  assert.deepEqual(w, original);
  assert.equal(r.gap, reserved - space);
  assert.equal(+metrics(r.selected).low.toFixed(1), current.low);
  const options = r.options.map((row) => {
    const plan = admission(w, species, sites[0], "一對", row.side);
    assert.deepEqual(plan.places, sites);
    assert.deepEqual(plan.expansion, row.expansion);
    assert.equal(plan.gap, 0);
    assert.equal(
      plan.cost,
      catalog[species].cost * 2 + r.gap * toolCost("池塘"),
    );
    const live = decode(
      JSON.stringify({ world: plan.next, date: "2026-12-30" }),
    ).world;
    assert.deepEqual(live, plan.next);
    const m = metrics(row);
    return {
      shore: shores[row.side],
      cells: row.expansion,
      cost: plan.cost,
      low: +m.low.toFixed(1),
      wait: m.wait,
      missed: m.missed,
    };
  });
  // Let the unmodified park earn the shortfall. Keep the original target
  // but allow the second landing tile to follow current occupancy.
  let retry;
  if (!options.length) {
    const startCash = w.cash;
    for (let step = 1; step <= 3600; step++) {
      tick(w);
      if (step % 50) continue;
      const plan = admission(w, species, sites[0], "一對", 0);
      retry = { step, startCash, cash: w.cash, issue: plan.issue };
      if (!plan.next) continue;
      assert.equal(plan.gap, 0);
      const study = compareIntake(w, species, sites[0], "一對", undefined, true);
      assert.ok(study.options.length);
      const best = study.options[0];
      Object.assign(retry, {
        sites: plan.places,
        cost: plan.cost,
        shore: shores[best.side],
        low: +metrics(best).low.toFixed(1),
        withoutExpansion: +metrics(study.selected).low.toFixed(1),
      });
      break;
    }
  }
  rows.push({
    retry,
    species,
    at,
    sites,
    space,
    reserved,
    current,
    options,
    issues: r.issues,
  });
}
console.log(JSON.stringify(rows, null, 2));
