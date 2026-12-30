import { elephantModels } from "../src/elephants.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const [before, after] = process.argv.slice(2);
for (const [species, { asset }] of Object.entries(elephantModels)) {
  const read = (dir) =>
    JSON.parse(fs.readFileSync(dir + "/" + asset + ".json", "utf8"));
  const prior = read(before),
    current = read(after);
  assert.equal(current.length, 12);
  assert.deepEqual(
    current.map((p) => p.time),
    prior.map((p) => p.time),
  );
  for (const i of [2, 3]) {
    assert.ok(Math.abs(current[i].height - prior[i].height) < 0.001);
    assert.ok(Math.abs(current[i].gap - prior[i].gap) < 0.001);
  }
  assert.ok(current[7].height > current[3].height + 1);
  assert.ok(current[7].gap < prior[7].gap * 0.26);
  assert.ok(current[11].gap > current[7].gap * 3);
  // On the first retreat step the transition retains the final drink pose.
  for (let i = 4; i <= 6; i++) assert.ok(current[i].gap < current[i - 1].gap);
  assert.ok(Math.abs(current[7].gap-current[6].gap)<.01);
  for (let i = 8; i <= 11; i++) assert.ok(current[i].gap > current[i - 1].gap);
  const round = (v) => Math.round(v * 1000) / 1000;
  console.log(
    JSON.stringify({
      species,
      asset,
      start: prior[0].time,
      elapsed: prior.map((p) => p.time - prior[0].time),
      before: prior.map((p) => round(p.gap)),
      after: current.map((p) => round(p.gap)),
      height: current.map((p) => round(p.height)),
    }),
  );
}
