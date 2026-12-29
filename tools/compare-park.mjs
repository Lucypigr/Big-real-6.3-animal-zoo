import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
assert.ok(
  process.argv[2],
  "Pass a local baseline checkout containing src and package.json",
);
const sources = await Promise.all(
  [
    pathToFileURL(resolve(process.argv[2])).href,
    new URL("..", import.meta.url).href.slice(0, -1),
  ].map(async (d) => ({
    ...(await import(d + "/src/world.ts")),
    ...(await import(d + "/src/blueprint.ts")),
  })),
);
function park(m) {
  let w = m.expand(m.fresh(), 0, false, m.coalForest).world;
  m.hire(w, true);
  w.open = true;
  for (let n = 0; n < 5000; n++) m.tick(w);
  return m.expand(w, 1, false, m.coalForest).world;
}
const a = park(sources[0]),
  b = park(sources[1]);
assert.deepEqual(a, b);
const results = [[], []];
for (let i = 0; i < 6; i++) {
  const worlds = [structuredClone(a), structuredClone(b)];
  for (const j of i % 2 ? [1, 0] : [0, 1]) {
    const w = worlds[j],
      m = sources[j],
      start = performance.now();
    for (let n = 0; n < 5000; n++) m.tick(w);
    if (i) results[j].push(performance.now() - start);
  }
  assert.deepEqual(worlds[0], worlds[1]);
}
for (const times of results)
  console.log(times.sort((a, b) => a - b).map((t) => +t.toFixed(2)));
