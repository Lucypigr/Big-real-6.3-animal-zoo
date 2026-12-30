import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { demo, tick } from "../src/world.ts";
import { admission } from "../src/admission.ts";
import { compareIntake, metrics, intakeStudy } from "../src/intakeStudy.ts";
import { decode } from "../src/archive.ts";
const rows = [];
for (const { species, at, step, sites, cost, options, alternate } of JSON.parse(
  readFileSync("docs/pen-admission-0291.json"),
)) {
  const w = demo(species);
  while (w.time < at + step) tick(w);
  const before = structuredClone(w);
  const split = compareIntake(
    w,
    species,
    sites[0],
    "一對",
    undefined,
    false,
    undefined,
    true,
  );
  const original = metrics(split.selected);
  const trials = split.options.map((row) => {
    const [p, q] = row.places;
    const plan = admission(w, species, p, "一對", 1, q);
    assert.equal(plan.cost, cost);
    assert.equal(plan.gap, 0);
    assert.deepEqual(plan.places, row.places);
    const live = decode(
      JSON.stringify({ world: plan.next, date: "2026-12-30" }),
    ).world;
    assert.deepEqual(live, plan.next);
    return {
      sites: row.places,
      preview: metrics(row),
      expanded: metrics(intakeStudy(live)),
    };
  });
  assert.deepEqual(w, before);
  rows.push({
    species,
    at: at + step,
    cost,
    original,
    previous: alternate ?? options[0],
    trials,
    issues: split.issues,
  });
}
console.log(JSON.stringify(rows, null, 2));
