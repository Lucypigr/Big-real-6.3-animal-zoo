import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

// A narrow gap is not enough: a model could disappear or face the wrong way.
const rows = JSON.parse(
  readFileSync(process.argv[2] || "docs/rescue-0231.json", "utf8"),
);
const expected = new Map([
  ["甲龍", true],
  ["副櫛龍", true],
  ["長毛象", true],
  ["釘狀龍", false],
  ["洞熊", false],
  ["旋角羚", false],
  ["平原斑馬", false],
  ["恐爪龍", false],
]);
const leg = (name) => Array.from({ length: 8 }, (_, i) => name + i);
const keys = [
  ...leg("越界"),
  ...Array.from({ length: 7 }, (_, i) => "轉身" + 5 * (i + 1)),
  ...leg("引導"),
];
assert.equal(rows.length, expected.size * keys.length);
for (const [name, reverse] of expected) {
  const set = rows.filter((r) => r.species === name);
  assert.deepEqual(
    set.map((r) => r.key),
    keys,
    name,
  );
  for (const [i, r] of set.entries()) {
    assert.ok(r.vertices > 0 && r.lod === "" && Number.isFinite(r.heading));
    assert.ok(r.max >= 0 && r.max < 1.25, name + r.key);
    if (i) assert.ok(r.time > set[i - 1].time);
  }
  for (const prefix of ["越界", "引導"])
    assert.ok(set.some((r) => r.key.startsWith(prefix) && r.count > 0));
  const delta = (r) => Math.acos(Math.cos(r.heading - set[7].heading));
  if (reverse)
    assert.ok(
      set.slice(8).every((r) => delta(r) < 0.01),
      name,
    );
  else {
    assert.ok(Math.abs(delta(set[11]) - Math.PI / 2) < 0.05, name);
    assert.ok(
      set.slice(15).every((r) => delta(r) > Math.PI - 0.01),
      name,
    );
  }
  console.log(name, Math.max(...set.map((r) => r.max)).toFixed(3));
}
