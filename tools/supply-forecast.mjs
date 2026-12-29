// Exercise the shipped module's message handler as well as its TypeScript source.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { evidence } from "./evidence.mjs";
import { demo, tick, fares } from "../src/world.ts";
import { startWatch } from "../src/safety.ts";
import { layouts } from "../src/sluice.ts";
import { supplyOptions, supplyHorizon } from "../src/supplyStudy.ts";
const messages = [];
globalThis.self = { postMessage: (m) => messages.push(structuredClone(m)) };
await import("../dist/forecast.worker.js");
const sample = demo("錦鯉");
startWatch(sample);
const lake = layouts(sample)[0].world;
for (let i = 0; i < 400; i++) tick(lake);
const before = structuredClone(lake);
self.onmessage({ data: { kind: "drill", world: lake } });
const drill = messages.shift();
assert.equal(drill.complete, true);
assert.equal(drill.name, "錦鯉");
self.onmessage({ data: lake });
const prices = messages.shift();
assert.deepEqual(
  prices.map((p) => p.fee),
  fares,
);
assert.deepEqual(lake, before);
const { world } = JSON.parse(readFileSync("docs/device-outer.json"));
const initial = structuredClone(world);
self.onmessage({ data: { kind: "supply", world } });
assert.deepEqual(world, initial);
const plans = supplyOptions(world);
assert.equal(messages.length, plans.length);
for (const [i, { row, total }] of messages.entries()) {
  const { draft, name, cost, doors } = plans[i];
  assert.equal(total, plans.length);
  assert.equal(row.name, name);
  assert.equal(row.cost, cost);
  assert.deepEqual(row.doors, doors);
  const prior = draft.keeper.delivered;
  let low = Infinity;
  const empty = new Set();
  for (let t = 0; t <= supplyHorizon; t++) {
    if (t) tick(draft);
    for (const a of draft.animals) low = Math.min(low, a.health);
    draft.land.forEach((c, p) => {
      if (c.type === "食臺" && !c.stock) empty.add(p);
    });
  }
  assert.equal(draft.cash, row.cash);
  assert.equal(draft.keeper.delivered - prior, row.drops);
  assert.equal(row.health, low);
  assert.deepEqual(new Set(row.empty.map(([p]) => p)), empty);
}
writeFileSync(
  evidence("forecast"),
  JSON.stringify(
    {
      drill,
      fees: fares,
      ticks: supplyHorizon,
      plans: messages.map((m) => m.row),
    },
    null,
    2,
  ) + "\n",
);
console.log("PASS", plans.length);
