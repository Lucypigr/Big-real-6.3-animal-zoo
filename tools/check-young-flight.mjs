import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { catalog } from "../src/world.ts";
const data = JSON.parse(
  readFileSync(process.argv[2] || "docs/flight-0248.json", "utf8"),
);
const names = Object.keys(catalog).filter((s) => catalog[s].domain === "飛行");
for (const run of [data.before, data.after]) {
  assert.deepEqual(
    run.map((r) => r.name),
    names,
  );
  for (const { samples, name } of run) {
    assert.ok(samples.length >= 10, name);
    for (const [i, s] of samples.entries()) {
      assert.equal(s.time, samples[0].time + i);
      assert.ok(s.tips.length === 2 && s.tips.every(Number.isFinite));
      assert.ok(s.edge > 0 && s.edge < 1);
    }
  }
}
for (const [i, { name, samples }] of data.after.entries()) {
  const old = data.before[i].samples;
  const span = (rows, k) => {
    const h = rows
      .filter((r) => r.phase > 0.52 && r.phase < 0.68)
      .map((r) => r.tips[k]);
    assert.ok(h.length >= 7);
    return Math.max(...h) - Math.min(...h);
  };
  assert.deepEqual(
    samples.map((s) => [s.time, s.phase]),
    old.map((s) => [s.time, s.phase]),
  );
  for (const side of [0, 1]) {
    assert.ok(span(samples, side) > span(old, side), name);
    const end = samples.findIndex((s) => s.phase >= 0.68);
    assert.ok(end > 0);
    assert.ok(
      Math.abs(samples[end].tips[side] - old[end].tips[side]) < 1e-5,
      name,
    );
  }
  console.log(
    name,
    samples.length,
    span(old, 0).toFixed(3),
    span(samples, 0).toFixed(3),
    Math.max(...samples.map((s) => s.edge)).toFixed(3),
  );
}
