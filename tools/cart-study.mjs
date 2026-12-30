import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { decode } from "../src/archive.ts";
import { tick, supplyAll, setCircuit, orders } from "../src/world.ts";
import { cartPlan, applyCartPlan } from "../src/cartPlan.ts";
import estates from "../src/estate.json" with { type: "json" };
import { evidence, version } from "./evidence.mjs";
const reload = (world) =>
  decode(JSON.stringify({ world, date: new Date().toISOString() })).world;
const runs = [];
for (const [index, world] of estates.entries()) {
  for (const optimize of [false, true]) {
    let w = reload(world);
    assert.equal(setCircuit(w, true), "");
    const { added } = supplyAll(w);
    const plan = cartPlan(w);
    assert.equal(typeof plan, "object");
    if (optimize) assert.equal(applyCartPlan(w, plan), "");
    const start = w.time,
      queue = orders(w.keeper),
      drop = [],
      initial = w.keeper.delivered;
    let steps = 0;
    while (drop.length < added.length && w.time - start < 1200) {
      const { job, p } = w.keeper;
      tick(w);
      if (p !== w.keeper.p) steps++;
      if (w.keeper.delivered > initial + drop.length)
        drop.push([job, w.time - start]);
      if ((w.time - start) % 50 === 0) w = reload(w);
    }
    assert.deepEqual(drop.map((x) => x[0]).sort(), added.slice().sort());
    runs.push({
      index,
      optimize,
      queue,
      estimate: optimize ? plan.after : plan.before,
      steps,
      ticks: w.time - start,
      drop,
      trips: w.keeper.cart.trips,
    });
  }
}
console.table(runs.map(({ queue, drop, ...r }) => r));
writeFileSync(
  evidence("cart"),
  JSON.stringify({ version, runs }, null, 2) + "\n",
);
