import fs from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
const [before, after, dest] = process.argv.slice(2);
const load = (dir) => JSON.parse(fs.readFileSync(dir + "/report.json"));
const a = load(before),
  b = load(after);
assert.deepEqual(Object.keys(a), Object.keys(b));
assert.equal(Object.keys(a).length, process.env.GROUND ? 4 : 6);
const images = [];
for (const [name, { asset, series }] of Object.entries(a)) {
  assert.equal(asset, b[name].asset);
  const peak = (steps) => Math.max(...steps.map(([, mm]) => mm));
  const current = b[name].series;
  assert.equal(current.length, 7);
  console.log(
    [name, series[0][1], current[0][1], peak(series), peak(current)].join("|"),
  );
  assert.ok(peak(current) < peak(series), name + " still snaps");
  for (const dir of [before, after])
    for (const i of [0, 1, 3, 4, 7])
      images.push(dir + "/" + asset + i + ".jpg");
}
execFileSync("montage", [
  ...images,
  "-tile",
  "5x",
  "-geometry",
  "300x183+1+1",
  "-background",
  "#141f22",
  "-quality",
  "84",
  dest + ".jpg",
]);
fs.writeFileSync(
  dest + ".json",
  JSON.stringify({ before: a, after: b }, null, 2) + "\n",
);
