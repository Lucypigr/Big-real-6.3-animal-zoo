import { demo, tick } from "../src/world.ts";
import { rigContracts } from "../src/fauna.ts";
import { quoteBrush } from "../src/brush.ts";
import { decode } from "../src/archive.ts";
import { finishes } from "../src/surface.ts";
import assert from "node:assert/strict";
const rows = [];
for (const { species, family } of rigContracts.values()) {
  const w = demo(species);
  const surface = finishes[rows.length % 4];
  const q = quoteBrush(w, {
    a: 79,
    b: 85,
    level: 0,
    stroke: "地表",
    shape: "矩形",
    surface,
  });
  assert.ok(q.world, species);
  const v = decode(
    JSON.stringify({ world: q.world, date: "2026-12-30" }),
  ).world;
  assert.deepEqual(v, q.world);
  // Control for the spent amount so the funds available for later supplies match.
  w.cash -= q.price;
  w.spent += q.price;
  for (let i = 0; i < 320; i++) {
    tick(w);
    tick(v);
  }
  assert.deepEqual(v.animals, w.animals);
  assert.deepEqual(v.keeper, w.keeper);
  assert.equal(v.cash, w.cash);
  rows.push({
    species,
    family,
    surface,
    count: q.changed.length,
    cost: q.price,
  });
}
console.log(JSON.stringify({ ticks: 320, count: rows.length, rows }, null, 2));
