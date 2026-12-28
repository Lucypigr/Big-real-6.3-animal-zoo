import fs from "node:fs";
import assert from "node:assert/strict";

function report(file) {
  const frames = JSON.parse(fs.readFileSync(file));
  const steps = frames.length / 113;
  const feet = Object.keys(frames[0].pts).filter((k) => k.endsWith("Foot"));
  assert.equal(feet.length, 4);
  const pivot = frames.findIndex((f) => f.cell === 81),
    arrive = frames.findIndex((f) => f.cell === 96);
  const meal = frames.findIndex((f) => f.act === "進食");
  assert.ok(pivot > 0 && arrive > pivot && meal === arrive + steps);
  const changes = [],
    angles = [],
    lengths = {};
  let minY = Infinity;
  for (let i = 0; i < frames.length; i++) {
    const cur = frames[i],
      last = frames[i - 1];
    if (i >= pivot && i < arrive)
      angles.push((Math.abs(cur.yaw - last.yaw) * 180) / Math.PI);
    for (const key of feet) {
      const name = key.slice(0, -4);
      const p = cur.pts[key];
      const distance = (a, b) => Math.hypot(...a.map((x, j) => x - b[j]));
      minY = Math.min(minY, p[1] - cur.p[1]);
      for (const [a, b] of [
        [name, name + "L"],
        [name + "L", key],
      ]) {
        (lengths[a] ??= []).push(distance(cur.pts[a], cur.pts[b]));
      }
      // Near-ground consecutive samples approximate support, including the
      // beginning and end of swing. They do not prove contact at every toe.
      if (
        i > pivot - steps &&
        i < arrive &&
        [last, cur].every((f) => Math.abs(f.pts[key][1] - 0.052) < 0.001)
      )
        changes.push(distance(p, last.pts[key]) * 1000);
    }
  }
  assert.ok(changes.length > 20);
  return {
    steps,
    turnTick: pivot / steps,
    arriveTick: arrive / steps,
    mealTick: meal / steps,
    peakDegrees: Math.max(...angles),
    nearGroundPairs: changes.length,
    maxAnkleMm: Math.max(...changes),
    meanAnkleMm: changes.reduce((a, b) => a + b, 0) / changes.length,
    minAnkleMm: minY * 1000,
    linkVariationMm:
      1000 *
      Math.max(
        ...Object.values(lengths).map((v) => Math.max(...v) - Math.min(...v)),
      ),
    pausedDriftMm: 1000 * Math.max(...frames.map((f) => f.pausedDrift)),
  };
}
const [before, after, sail] = process.argv
  .slice(2)
  .map((dir) => report(dir + "/samples.json"));
console.log(JSON.stringify({ before, after, sail }, null, 2));
assert.equal(before.steps, after.steps);
assert.equal(before.mealTick, after.mealTick);
assert.ok(after.meanAnkleMm < before.meanAnkleMm);
for (const r of [after, sail]) {
  assert.ok(r.peakDegrees * r.steps < 11);
  assert.ok(r.nearGroundPairs >= 80);
  assert.ok(r.maxAnkleMm < 2);
  assert.ok(r.minAnkleMm > 51);
  assert.ok(r.linkVariationMm < 0.01);
  assert.ok(r.pausedDriftMm < 0.01);
}
