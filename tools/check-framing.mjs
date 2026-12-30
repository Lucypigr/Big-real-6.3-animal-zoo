import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isPterosaur } from "../src/pterosaurs.ts";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const old = read("docs/flight-0248.json").after;
const run = read(process.argv[2] || "docs/framing-0250.json");
assert.deepEqual(
  run.map((r) => r.name),
  old.map((r) => r.name),
);
for (const [i, { name, samples }] of run.entries()) {
  const previous = old[i].samples;
  assert.equal(samples.length, previous.length);
  for (const [j, { time, phase, tips, edge }] of samples.entries()) {
    const baseline = previous[j];
    assert.equal(time, baseline.time);
    assert.equal(phase, baseline.phase);
    assert.ok(edge > 0 && edge < 1);
    for (const side of [0, 1])
      assert.ok(Math.abs(tips[side] - baseline.tips[side]) < 1e-5);
    if (isPterosaur(name)) assert.ok(edge > baseline.edge);
    else assert.ok(Math.abs(edge - baseline.edge) < 1e-5);
  }
  const peak = (rows) => Math.max(...rows.map((s) => s.edge)).toFixed(3);
  console.log(name, samples.length, peak(previous), peak(samples));
}
