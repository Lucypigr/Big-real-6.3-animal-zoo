// Matched load, no fabricated visitors. Excludes rendering and one-time layout rebuilds.
import { demo, tick } from "../src/world.ts";
import { expandPark, largePark } from "../src/expansion.ts";
import { decode } from "../src/archive.ts";
import estates from "../src/estate.json" with { type:"json" };
import assert from "node:assert/strict";
const original = process.argv.includes("--estate") ? decode(JSON.stringify({date:"2026-12-30",world:estates[0]})).world : demo(),
  east = largePark();
for (let i = 0; i < 600; i++) {
  tick(original);
  tick(east);
}
const original30 = expandPark(original);
const scenarios = process.argv.includes("--estate") ? [original,original30,expandPark(original30)] : [
  original,
  original30,
  expandPark(original30),
  east,
  expandPark(east),
];
const rows = scenarios.map((w) => ({
  tiles: w.land.length,
  animals: w.animals.length,
  visitors: w.guests.length,
  peak: w.guests.length,
  medianMs: 0,
  p95Ms: 0,
  bytes: 0,
}));
const times = rows.map(() => []);
for (let r = 0; r < 4; r++) {
  const order = rows.map((_, i) => i);
  for (const i of r % 2 ? order : order.reverse()) {
    const w = structuredClone(scenarios[i]);
    for (let k = 0; k < 600; k++) {
      const start = performance.now();
      tick(w);
      if (r) times[i].push(performance.now() - start);
      rows[i].peak = Math.max(rows[i].peak, w.guests.length);
    }
    const raw = JSON.stringify({ date: "2026-12-30", world: w });
    assert.deepEqual(decode(raw).world, w);
    rows[i].bytes = Buffer.byteLength(raw);
  }
}
for (const [i, t] of times.entries()) {
  t.sort((a, b) => a - b);
  rows[i].medianMs = +t[Math.floor(t.length * 0.5)].toFixed(4);
  rows[i].p95Ms = +t[Math.floor(t.length * 0.95)].toFixed(4);
}
console.log(
  JSON.stringify(
    {
      node: process.version,
      unit: "ms per 100ms simulation step",
      samples: 1800,
      rows,
    },
    null,
    2,
  ),
);
