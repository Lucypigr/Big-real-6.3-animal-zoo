import { tick, edit } from "../src/world.ts";
import { toggleDepot, orderLot } from "../src/depot.ts";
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
function run(aid, refill = false) {
  const w = copy(seed);
  if (aid) w.depot.mutualAid = true;
  const empty = Object.fromEntries(sites.map((p) => [p, 0]));
  let hungry = 0,
    peak = 0,
    pickup,
    arrival;
  let replay;
  for (let i = 0; i < horizon; i++) {
    tick(w);
    if (replay) tick(replay);
    if (w.depot.relay?.phase === "送達" && !pickup) {
      pickup = w.time;
      replay = copy(w);
    }
    if (w.depot.moved && !arrival) {
      arrival = w.time;
      if (refill) {
        assert.equal(orderLot(w), "");
        assert.equal(orderLot(replay), "");
      }
    }
    for (const p of sites) if (!w.land[p].stock) empty[p]++;
    for (const a of w.animals) {
      if (a.hunger > 90) hungry++;
      peak = Math.max(peak, a.hunger);
    }
  }
  if (replay) assert.deepEqual(w, replay);
  assert.deepEqual(copy(w), w);
  if (refill) assert.ok(w.depot.used > 6);
  else assert.equal(w.depot.used, 6);
  assert.equal(w.depot.moved ?? 0, aid ? 1 : 0);
  return {
    empty,
    emptyTotal: Object.values(empty).reduce((a, b) => a + b),
    hungry,
    peak,
    pickup,
    arrival,
    stock: sites.map((p) => w.land[p].stock),
    used: w.depot.used,
    cost: w.finance.totals.supplies,
  };
}
const off = run(false),
  on = run(true);
assert.equal(on.cost, off.cost);
assert.ok(on.empty[125] < off.empty[125]);
assert.equal(on.empty[80], 0);
assert.ok(on.emptyTotal < off.emptyTotal);
assert.ok(on.hungry < off.hungry);
const resupply = run(true, true);
assert.ok(resupply.hungry < on.hungry);
const report = { version, start: seed.time, horizon, sites, off, on, resupply };
console.log(report);
writeFileSync(evidence("mutual"), JSON.stringify(report, null, 2) + "\n");
