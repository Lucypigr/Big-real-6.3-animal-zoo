import { projectRearing } from "../src/rearing.ts";
import { demo, tick, edit, toolCost, catalog } from "../src/world.ts";
import { familySpace } from "../src/family.ts";
import { pondPlan } from "../src/pondPlan.ts";
import { isSkate } from "../src/skates.ts";
import assert from "node:assert/strict";
const rows = [];
for (const species of Object.keys(catalog)) {
  let w = demo(species);
  const gap = familySpace(w, w.animals[0]).gap;
  if (gap) {
    while (w.cash < gap * toolCost("池塘") && w.time < 1200) tick(w);
    const plan = pondPlan(w, 1);
    assert.ok(plan.next, species + plan.issue);
    w = plan.next;
    if (isSkate(species)) assert.equal(edit(w, 124, "食臺"), "");
  }
  const snapshot = structuredClone(w);
  const r = projectRearing(w, 1, 2);
  assert.deepEqual(w, snapshot);
  assert.equal(r.error, "", species);
  rows.push({ species, gap, ...r });
  if (r.firstLoss !== undefined || !r.born)
    console.error(species, r.outcome, r.minHealth, r.lowest);
}
console.log(JSON.stringify(rows, null, 2));
