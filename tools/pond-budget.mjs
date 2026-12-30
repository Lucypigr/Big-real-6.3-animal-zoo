// Compare two real purchase sequences at the first affordable expansion tick.
import assert from "node:assert/strict";
import { demo, tick } from "../src/world.ts";
import { begin } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { toggleDepot } from "../src/depot.ts";
import { pondPlan } from "../src/pondPlan.ts";

function rear(depot) {
  let w = demo("細吻魚龍");
  if (depot) assert.equal(toggleDepot(w), "");
  const { cost } = pondPlan(w, 1);
  while (w.time < 1200 && w.cash < cost) tick(w);
  const plan = pondPlan(w, 1);
  assert.ok(plan.next, plan.issue);
  w = plan.next;
  const result = { depot, cost, at: w.time, after: w.cash };
  assert.equal(begin(w, 1, 2), "");
  while (w.time < 3000 && w.animals.length === 3) tick(w);
  const child = w.animals[3];
  assert.ok(child?.parents);
  while (w.time < 22000 && growth(child, w.time).remaining) {
    tick(w);
    if (w.cash < 0) result.firstDeficit ??= w.time;
    if (child.health < 100) result.firstLoss ??= w.time;
  }
  assert.equal(growth(child, w.time).stage, "成年");
  if (depot) assert.ok(w.animals.every((a) => a.health === 100));
  return {
    ...result,
    adult: w.time,
    cash: w.cash,
    health: w.animals.map((a) => a.health),
    boxes: w.depot?.used,
  };
}
console.log(JSON.stringify([rear(false), rear(true)], null, 2));
