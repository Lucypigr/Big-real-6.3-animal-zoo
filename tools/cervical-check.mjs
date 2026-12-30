import assert from "node:assert/strict";
import fs from "node:fs";
import { sauropodModels } from "../src/sauropods.ts";

const [before, after] = process.argv.slice(2);
const ticks = [0, 4, 8, 12, 20, 34, 58, 62, 66, 70];
function sample(dir, asset) {
  const data = JSON.parse(fs.readFileSync(dir + "/" + asset + ".json"));
  assert.equal(data.length, ticks.length);
  return data.map((s, i) => {
    assert.ok(s.drift < 1e-4);
    assert.ok(s.neck.length === 5);
    assert.equal(s.closed, i !== 0 && i !== ticks.length - 1);
    return s.head[1] - s.neck[0][1];
  });
}
const result = {
  ticks,
  unit: "世界座標中 head 與 neck_0 的高度差",
  species: {},
};
const round = (v) => Math.round(v * 10000) / 10000;
for (const [name, { asset }] of Object.entries(sauropodModels)) {
  const old = sample(before, asset),
    current = sample(after, asset);
  for (const i of [0, ticks.length - 1])
    assert.ok(Math.abs(old[i] - current[i]) < 0.001, asset + " neutral");
  assert.ok(
    current[0] > current[1] &&
      current[1] > current[2] &&
      current[2] > current[3],
  );
  assert.ok(
    current[6] < current[7] &&
      current[7] < current[8] &&
      current[8] < current[9],
  );
  assert.ok(current[4] < old[4] - 0.25 && Math.min(...current) > 0);
  assert.ok(Math.abs(current[4] - current[5]) > 0.008);
  result.species[name] = { before: old.map(round), after: current.map(round) };
}
console.log(JSON.stringify(result, null, 2));
