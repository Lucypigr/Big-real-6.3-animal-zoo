import { trialWater, waterDraft, projectRearing } from "../src/rearing.ts";
import { demo, tick, catalog, accessRules } from "../src/world.ts";
import { begin } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import assert from "node:assert/strict";
const rows = [];
for (const species of Object.keys(catalog).filter(
  (s) => catalog[s].domain === "飛行",
)) {
  for (const delay of [0, 100, 300]) {
    let w = demo(species);
    for (let t = 0; t < delay; t++) tick(w);
    let plan,
      visits = 0;
    if (process.env.IMPROVE) {
      const r = projectRearing(w, 1, 2);
      if (r.warning?.thirst > 90) {
        plan = trialWater(w, 1, 2);
        if (plan && plan.health > r.minHealth) w = waterDraft(w, 1, plan.tile);
        else plan = undefined;
      }
    }
    const problem = begin(w, 1, 2);
    assert.equal(problem, "", species);
    let max = 0,
      low = 100,
      drinks = 0,
      longest = 0;
    const starts = new Map();
    while (
      w.time < 20000 &&
      (!w.animals[2] || growth(w.animals[2], w.time).remaining)
    ) {
      tick(w);
      for (const a of w.animals) {
        if (a.action === "找水" && !starts.has(a.id)) starts.set(a.id, w.time);
        if (a.action === "飲水" && a.timer === 30) {
          assert.ok(accessRules(w, a).drink(a.p));
          assert.equal(a.thirst, 0);
          drinks++;
          if (plan && accessRules(w, a).bank(a.p) === plan.tile) visits++;
          if (starts.has(a.id))
            longest = Math.max(longest, w.time - starts.get(a.id));
          starts.delete(a.id);
        }
        max = Math.max(max, a.thirst);
        low = Math.min(low, a.health);
      }
    }
    assert.equal(growth(w.animals[2], w.time).stage, "成年");
    rows.push({
      species,
      delay,
      steps: w.time,
      ...(plan ? { plan, visits } : {}),
      drinks,
      max: +max.toFixed(2),
      low: +low.toFixed(2),
      longest,
    });
  }
}
console.log(JSON.stringify(rows, null, 2));
