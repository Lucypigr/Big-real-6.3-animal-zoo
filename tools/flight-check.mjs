import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { catalog } from "../src/world.ts";

// Check saved samples without starting another GPU session. Missing geometry
// and non-finite coordinates must not look like a successful flyover.
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const batch = read(process.argv[2] || "docs/flight-0230.json");
const dense = read(process.argv[3] || "docs/eagle-0230.json");
const fliers = Object.keys(catalog).filter((k) => catalog[k].domain === "飛行");
assert.equal(batch.length, 16 * fliers.length);
for (const r of [...batch, ...dense]) {
  assert.equal(r.lod, "");
  assert.ok(r.vertices > 0 && fliers.includes(r.species));
  assert.equal(r.clearance.length, 2);
  assert.equal(r.boxes.length, 2);
  for (const i of [0, 1]) {
    assert.ok(r.boxes[i] > 0);
    assert.ok(
      Number.isFinite(r.clearance[i]) && r.clearance[i] > 0,
      r.species + r.key,
    );
  }
}
for (const species of fliers) {
  const rows = batch.filter((r) => r.species === species);
  for (const leg of ["越界", "引導"]) {
    const keys = rows.filter((r) => r.key.startsWith(leg)).map((r) => r.key);
    assert.deepEqual(
      keys,
      Array.from({ length: 8 }, (_, i) => leg + i),
    );
  }
  console.log(
    species,
    ...[0, 1].map((i) => Math.min(...rows.map((r) => r.clearance[i]))),
  );
}
assert.ok(dense.every((r) => r.species === "白腹海鵰"));
for (const leg of ["越界", "引導"]) {
  const r = dense.filter((a) => a.key.startsWith(leg));
  assert.ok(r.length >= 8);
  assert.ok(r.every((a, i) => a.time === r[0].time + i));
  for (const sample of batch.filter(
    (a) => a.species === "白腹海鵰" && a.key.startsWith(leg),
  ))
    assert.ok(r.some((a) => a.time === sample.time));
}
console.log(
  "白腹海鵰逐刻",
  dense.length,
  ...[0, 1].map((i) => Math.min(...dense.map((r) => r.clearance[i]))),
);
