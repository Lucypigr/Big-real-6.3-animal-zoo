import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const base = read("docs/exam-before-0233.json"),
  current = read(process.argv[2] || "docs/exam-0233.json");
const names = ["非洲草原象", "甲龍", "洞熊", "赤狐", "灣鱷", "平原斑馬"];
for (const rows of [base, current]) {
  assert.equal(rows.length, 30);
  for (const name of names) {
    const group = rows.filter((r) => r.species === name);
    assert.deepEqual(
      group.map((r) => r.progress),
      [4, 12, 20, 28, 36],
    );
    assert.ok(group.every((r) => r.count > 0 && Number.isFinite(r.min)));
  }
}
for (const [i, r] of current.entries()) {
  const old = base[i];
  assert.equal(r.species, old.species);
  assert.equal(r.lod, old.lod);
  assert.equal(r.count, old.count);
  assert.ok(r.min > 0.4, r.species + " " + r.progress);
  if (i >= 10) assert.ok(Math.abs(r.min - old.min) < 0.001);
}
for (const name of names) {
  const closest = (rows) =>
    Math.min(...rows.filter((r) => r.species === name).map((r) => r.min));
  console.log(name, closest(base), closest(current));
}
