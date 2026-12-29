// Paired CPU-only cost of a 60 second simulation. Actual game tick, no rendering.
// Alternate order to reduce warm-up bias. Gameplay may diverge after avoidance.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { tick } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { switchStudy } from "../src/crowdNoise.ts";
import { evidence } from "./evidence.mjs";
const fixture = "test/fixtures/outer-ring.json";
const park = JSON.parse(readFileSync(fixture, "utf8"));
const reload = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function trial(enabled, n) {
  const w = reload(park);
  if (enabled) assert.equal(switchStudy(w), "");
  const costs = [];
  let alerts = 0;
  for (let i = 0; i < n; i++) {
    const t = performance.now();
    tick(w);
    costs.push(performance.now() - t);
    if (w.time % 10 === 0)
      alerts += w.animals.filter((a) => a.tension >= 25).length;
  }
  assert.deepEqual(reload(w), w);
  return {
    costs,
    final: {
      time: w.time,
      guests: w.guests.length,
      animals: w.animals.length,
      views: w.views,
      alerts,
      cash: w.cash,
    },
  };
}
const output = {
  node: process.version,
  fixture,
  initial: {
    animals: park.animals.length,
    guests: park.guests.length,
    time: park.time,
  },
  unit: "ms per 100ms simulation tick",
  warmup: 200,
  ticks: 600,
  rounds: 4,
};
for (const enabled of [false, true]) trial(enabled, output.warmup);
const samples = [[], []];
for (let i = 0; i < output.rounds; i++)
  for (const enabled of i % 2 ? [true, false] : [false, true]) {
    const { costs, final } = trial(enabled, output.ticks);
    const k = enabled ? "active" : "disabled";
    if (output[k]) assert.deepEqual(final, output[k].final);
    else output[k] = { final };
    samples[+enabled].push(...costs);
  }
for (const [i, name] of ["disabled", "active"].entries()) {
  const v = samples[i].sort((a, b) => a - b);
  Object.assign(output[name], {
    median: v[v.length / 2],
    p95: v[Math.floor(v.length * 0.95)],
    p99: v[Math.floor(v.length * 0.99)],
    max: v.at(-1),
  });
}
console.log(output);
writeFileSync(
  process.argv[2] ?? evidence("noise-load"),
  JSON.stringify(output, null, 2) + "\n",
);
