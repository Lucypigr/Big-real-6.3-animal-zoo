import { marketPark } from "../src/expansion.ts";
import { cartPlan, applyCartPlan } from "../src/cartPlan.ts";
import { apron, setCircuit, supplyAll, tick, x } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import assert from "node:assert/strict";
let w = marketPark();
assert.equal(setCircuit(w, true), "");
const { added, blocked } = supplyAll(w);
assert.deepEqual(blocked, []);
const plan = cartPlan(w);
const times = [];
for (let i = 0; i < 24; i++) {
  const start = performance.now();
  const next = cartPlan(w);
  if (i >= 4) times.push(performance.now() - start);
  assert.deepEqual(next, plan);
}
times.sort((a, b) => a - b);
console.log(
  JSON.stringify({
    node: process.version,
    stations: added.length,
    plan,
    medianMs: times[10],
    p95Ms: times[18],
  }),
);
assert.equal(applyCartPlan(w, plan), "");
const deliveries = [],
  rear = new Set();
let peak = 0,
  waiting = 0,
  elapsed = 0,
  reloads = 0;
const reload = () => {
  w = decode(
    JSON.stringify({ world: w, date: new Date().toISOString() }),
  ).world;
  reloads++;
};
const ticks = Number(process.env.TICKS || 3600);
const east = new Set(),
  venues = new Set();
for (let n = 0; n < ticks; n++) {
  const { job, delivered, p } = w.keeper;
  const start = performance.now();
  tick(w);
  elapsed += performance.now() - start;
  if (w.keeper.delivered > delivered) {
    deliveries.push(job);
    const bay = apron(w, job);
    if (w.land[bay]?.type === "員工道") {
      assert.equal(p, bay);
      rear.add(job);
    }
  }
  for (const g of w.guests) {
    if (x(g.p) >= 28) {
      east.add(g.id);
      if (w.land[g.p].type !== "步道") venues.add(w.land[g.p].type);
    }
    assert.ok(
      w.land[g.p].wingOf === undefined && w.land[g.p].type !== "員工道",
    );
  }
  peak = Math.max(peak, w.guests.length);
  waiting = Math.max(waiting, ...added.map((i) => w.land[i].queue.length));
  if (n % 600 === 599) reload();
}
const result = {
  ticks,
  east: east.size,
  venues: [...venues],
  elapsed,
  peak,
  waiting,
  reloads,
  deliveries,
  rear: [...rear],
  sales: w.sales,
  gifts: w.retail.income,
  transport: w.transport.income,
  health: w.animals.map((a) => a.health),
};
console.log(JSON.stringify(result));
assert.deepEqual(deliveries.slice(0, added.length), plan.sequence);
assert.equal(rear.size, 4);
assert.ok(
  peak > 10 && waiting && result.sales && result.gifts && result.transport,
);
assert.ok(result.health.every((h) => h > 90));

for (const type of ["茶屋", "禮品店", "觀景臺"]) assert.ok(venues.has(type));
