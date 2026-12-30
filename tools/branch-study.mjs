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
function run(aid) {
  const w = copy(seed);
  if (aid) w.depot.mutualAid = true;
  let replay,
    chosen,
    arrival,
    hungry = 0;
  const empty = Object.fromEntries(sites.map((p) => [p, 0]));
  for (let i = 0; i < horizon; i++) {
    tick(w);
    if (replay) tick(replay);
    const r = w.depot.relay;
    if (!replay && r?.branch === "出倉" && r.phase === "送達") {
      chosen = { tick: w.time, from: r.from, to: r.to };
      replay = copy(w);
    }
    if (chosen && !r && !arrival) arrival = w.time;
    for (const p of sites) if (!w.land[p].stock) empty[p]++;
    for (const a of w.animals) if (a.hunger > 90) hungry++;
  }
  if (aid) {
    assert.ok(arrival);
    assert.deepEqual(w, replay);
  }
  assert.equal(branchStock(w, 125), aid ? 0 : 5);
  assert.deepEqual(copy(w), w);
  return {
    chosen,
    arrival,
    hungry,
    empty,
    emptyTotal: Object.values(empty).reduce((a, b) => a + b),
    cost: w.finance.totals.supplies,
    used: w.depot.used,
  };
}
const off = run(false),
  on = run(true);
assert.equal(off.cost, on.cost);
assert.equal(off.used, on.used);
const report = { version, start: seed.time, horizon, off, on };
console.log(report);
writeFileSync(evidence("branch"), JSON.stringify(report, null, 2) + "\n");
