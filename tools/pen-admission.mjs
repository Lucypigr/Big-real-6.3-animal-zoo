import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { demo, tick, catalog, atEdge, toolCost } from "../src/world.ts";
import { admission } from "../src/admission.ts";
import { compareIntake, metrics, shores } from "../src/intakeStudy.ts";
import { assess } from "../src/welfare.ts";
import { decode } from "../src/archive.ts";
const rows = [];
for (const { species, at, sites, space, reserved, current } of JSON.parse(
  readFileSync("docs/intake-0289.json"),
)) {
  if (!current || catalog[species].domain !== "陸地" || space >= reserved)
    continue;
  const w = demo(species);
  while (w.time < at) tick(w);
  const gap = reserved - space;
  const cost =
    2 * catalog[species].cost + gap * (toolCost("拆除") + toolCost("圍欄"));
  const startCash = w.cash;
  const initial = admission(w, species, sites[0], "一對");
  assert.equal(initial.gap, gap);
  let issue, cashAtSixDays;
  for (let step = 0; step <= 10800; step += 50) {
    if (step) for (let i = 0; i < 50; i++) tick(w);
    if (step === 3600) cashAtSixDays = w.cash;
    if (w.cash < cost) {
      issue = "資金不足";
      continue;
    }
    const plan = admission(w, species, sites[0], "一對");
    if (!plan.next) {
      issue = plan.issue;
      continue;
    }
    const original = structuredClone(w);
    const r = compareIntake(w, species, sites[0], "一對", undefined, true);
    assert.deepEqual(w, original);
    assert.equal(plan.gap, gap);
    const options = r.options.map((row) => {
      const p = admission(w, species, sites[0], "一對", row.side);
      assert.equal(p.cost, cost);
      assert.equal(p.gap, 0);
      assert.equal(p.wall.length, gap);
      assert.deepEqual(p.places, plan.places);
      const live = decode(
        JSON.stringify({ world: p.next, date: "2026-12-30" }),
      ).world;
      assert.deepEqual(live, p.next);
      const a = assess(live, live.animals.at(-1));
      assert.equal([...a.info.cells].some(atEdge), false);
      assert.equal(a.space, reserved);
      return {
        priority: shores[row.side],
        grass: p.expansion,
        wall: p.wall,
        ...metrics(row),
      };
    });
    let alternate;
    if (options[0]?.low < 100) {
      // Follow the two existing comparison screens in sequence.
      const site = compareIntake(w, species, sites[0], "一對").options[0]
        .places[0];
      const rerun = compareIntake(w, species, site, "一對", undefined, true)
        .options[0];
      const actual = admission(w, species, site, "一對", rerun.side);
      assert.equal(actual.cost, cost);
      assert.equal(actual.gap, 0);
      assert.deepEqual(w, original);
      alternate = {
        sites: actual.places,
        priority: shores[rerun.side],
        ...metrics(rerun),
      };
    }
    rows.push({
      alternate,
      species,
      at,
      cashAtSixDays,
      step,
      sites: plan.places,
      gap,
      cost,
      startCash,
      cash: w.cash,
      without: metrics(r.selected),
      options,
      issues: r.issues,
    });
    issue = undefined;
    break;
  }
  if (issue)
    rows.push({
      species,
      at,
      cashAtSixDays,
      gap,
      cost,
      startCash,
      cash: w.cash,
      issue,
    });
}
assert.equal(rows.length, 24);
console.log(JSON.stringify(rows, null, 2));
