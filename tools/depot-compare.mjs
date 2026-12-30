import { tick, edit } from "../src/world.ts";
import { toggleDepot, toggleBranch, branchStock } from "../src/depot.ts";
import estates from "../src/estate.json" with { type: "json" };
import { decode } from "../src/archive.ts";
import { evidence, version } from "./evidence.mjs";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const copy = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const seed = copy(estates[0]);
assert.equal(toggleDepot(seed), "");
seed.depot.auto = false;
for (let i = 0; i < 2000; i++) tick(seed);
assert.equal(seed.depot.stock, 0);
assert.equal(edit(seed, 80, "補料"), "");
const sites = seed.land.flatMap((c, p) => (c.type === "食臺" ? [p] : []));
const horizon = 3600;
import { relayStart } from "../src/relay.ts";
assert.equal(toggleBranch(seed, 125), "");
assert.equal(relayStart(seed, 80, 125, 5, "入倉"), "");
for (
  let i = 0;
  i < 1200 && (seed.depot.relay || seed.keeper.p !== 7 || seed.keeper.t);
  i++
)
  tick(seed);
assert.equal(branchStock(seed, 125), 5);
assert.equal(seed.depot.moved, 1);
import {
  supplyOptions,
  projectSupply,
  projectionTicks,
} from "../src/supplyStudy.ts";
import previous from "../docs/branch-02112.json" with { type: "json" };
const initial = copy(seed);
assert.equal(seed.time, previous.start);
assert.equal(horizon, projectionTicks(seed));
if (process.env.SAVE)
  writeFileSync(
    process.env.SAVE,
    JSON.stringify({ world: seed, date: "2026-12-30" }),
  );
const plans = supplyOptions(seed).slice(0, 4);
assert.equal(plans.length, 4);
const rows = [];
for (const plan of plans) {
  const row = projectSupply(plan),
    w = copy(plan.draft);
  const trail = [];
  for (let i = 0; i < horizon; i++) {
    const stock = w.land[129].stock;
    tick(w);
    if (w.land[129].stock !== stock)
      trail.push([
        w.time,
        w.land[129].stock,
        w.animals
          .filter((a) => a.p === 129 || a.mealSource === 129)
          .map((a) => a.species),
      ]);
  }
  assert.deepEqual(copy(w), w);
  assert.equal(w.cash, row.cash);
  assert.equal(
    w.finance.totals.supplies - seed.finance.totals.supplies,
    row.depot.charges,
  );
  assert.equal(w.depot.moved - seed.depot.moved, row.depot.moved);
  if (!row.depot.auto) {
    const expected = row.depot.aid ? previous.on : previous.off;
    assert.equal(row.depot.emptyTicks, expected.emptyTotal);
    assert.equal(row.depot.hungry, expected.hungry);
    for (const p of sites)
      assert.equal(new Map(row.empty).get(p) ?? 0, expected.empty[p]);
  }
  rows.push({ row, trail });
  console.log(row.name, row.depot);
}
assert.deepEqual(seed, initial);
writeFileSync(
  evidence("depot-compare"),
  JSON.stringify({ version, horizon, start: seed.time, rows }, null, 2) + "\n",
);
