import { demo, tick, edit, toolCost } from "../src/world.ts";
import { begin, condition, familySpace } from "../src/family.ts";
import { pondPlan } from "../src/pondPlan.ts";
import { isSkate } from "../src/skates.ts";
import { rigContracts } from "../src/fauna.ts";
import assert from "node:assert/strict";
const rows = [];
for (const { species, family } of rigContracts.values()) {
  if (process.env.ONLY && !process.env.ONLY.split(",").includes(species))
    continue;
  let start = demo(species);
  const gap = familySpace(start, start.animals[0]).gap;
  if (gap) {
    while (start.cash < gap * toolCost("池塘") && start.time < 1200)
      tick(start);
    const plan = pondPlan(start, 1);
    assert.ok(plan.next, species + plan.issue);
    start = plan.next;
    if (isSkate(species)) assert.equal(edit(start, 124, "食臺"), "");
  }
  for (const delay of [0, 100, 300, 450]) {
    const w = structuredClone(start);
    for (let i = 0; i < delay; i++) tick(w);
    const [a, b] = w.animals,
      time = w.time;
    const issue = begin(w, a.id, b.id);
    const row = { species, family, delay };
    if (issue) row.issue = issue;
    else {
      let health = 100;
      while (w.time - time < 6000 && a.brood) {
        tick(w);
        health = Math.min(health, a.health, b.health);
        if (a.brood?.laid) row.met ??= w.time - time;
      }
      if (
        !a.brood &&
        w.animals.some(
          (c) => c.parents?.dam === a.id && c.parents?.sire === b.id,
        )
      )
        row.born = w.time - time;
      else row.block = condition(w, a, b) || (row.met ? "孕育中" : "等待會合");
      row.health = +health.toFixed(1);
    }
    if (!row.born || row.met > 1800) console.error(JSON.stringify(row));
    rows.push(row);
  }
}
console.log(JSON.stringify(rows, null, 2));
