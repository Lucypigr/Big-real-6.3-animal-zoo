import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { evidence } from "./evidence.mjs";
import { felineModels } from "../src/felids.ts";
import { foxSize } from "../src/foxes.ts";

// The two runs differ only by the build served to Chromium. Both follow
// the same adult cheetah from boundaryPark and include a cell transition.
const read = (dir) => JSON.parse(readFileSync(dir + "/tracks.json"));
const baseline = read(process.argv[2]),
  candidate = read(process.argv[3]);
const path = (rows) =>
  rows.map(({ time, action, root }) => [time, action, root]);
assert.deepEqual(path(candidate), path(baseline));
assert.equal(candidate.length, 50);
const samples = candidate.filter((r) => r.time >= 33);
const stride = felineModels.獵豹.gallop * foxSize("獵豹");
const series = (rows) =>
  rows.map(({ time, paws, phase, root }) => ({
    time,
    x: root[0],
    phase,
    heights: paws.map((p) => p[1]),
  }));
const summary = (rows) => {
  const run = rows.filter((r) => r.time >= 33);
  const peak = Math.max(...run.flatMap((r) => r.paws.map((v) => v[1])));
  const flight = run.filter((r) => r.paws.every((v) => v[1] > 0.026)).length;
  return { peak, flight, samples: series(run) };
};
const old = summary(baseline),
  current = summary(candidate);
let maxError = 0;
for (let i = 1; i < samples.length; i++) {
  const a = samples[i - 1],
    b = samples[i];
  assert.equal(b.action, "追逐");
  const dist = Math.hypot(b.root[0] - a.root[0], b.root[2] - a.root[2]);
  maxError = Math.max(maxError, Math.abs((b.phase - a.phase) * stride - dist));
}
assert.ok(maxError < 0.001, maxError + " stride phase mismatch");
assert.ok(current.flight > 0 && current.peak > old.peak);
writeFileSync(
  evidence("chase"),
  JSON.stringify({ stride, maxError, old, current }, null, 2) + "\n",
);
console.log(
  "PASS",
  maxError,
  old.flight,
  current.flight,
  old.peak,
  current.peak,
);
