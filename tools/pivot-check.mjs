import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const rows = JSON.parse(
  readFileSync(process.argv[2] || "docs/pivot-0232.json", "utf8"),
);
assert.equal(rows.length, 165);
for (const name of ["洞熊", "旋角羚", "平原斑馬"]) {
  const samples = rows.filter((s) => s.species === name);
  const turns = samples.filter((s) => s.key.startsWith("轉身"));
  assert.equal(samples.length, 55);
  assert.equal(turns.length, 39);
  assert.ok(
    turns.every(
      (s, i) => s.key === "轉身" + (i + 1) && s.time === turns[0].time + i,
    ),
  );
  for (const s of samples) {
    assert.ok(s.vertices > 0 && s.lod === "" && s.max >= 0 && s.max < 1.25);
    assert.deepEqual(s.boxes, [123, 55]);
    assert.equal(s.clearance.length, 2);
    assert.ok(
      s.clearance.every((n) => Number.isFinite(n) && n > 0),
      name + s.key,
    );
  }
  console.log(
    name,
    ...[0, 1].map((i) => Math.min(...samples.map((s) => s.clearance[i]))),
  );
}
