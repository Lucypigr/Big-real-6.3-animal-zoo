// Verify old saves across revisions. Load modules out of two independent
// checkouts so that the same input can be advanced in both implementations.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [a, b, park, out] = process.argv.slice(2);
const modules = async (dir) => {
  const load = (name) =>
    import(pathToFileURL(resolve(dir, "src", name + ".ts")).href);
  return {
    tick: (await load("world")).tick,
    decode: (await load("archive")).decode,
  };
};
const prior = await modules(a),
  current = await modules(b);
const results = [];
for (const [kind, world] of [
  ["estate", JSON.parse(readFileSync(resolve(a, "src/estate.json")))[0]],
  ["festival", JSON.parse(readFileSync(park))],
]) {
  const restore = (version, w) =>
    version.decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
  let prev = restore(prior, world),
    next = restore(current, world);
  assert.deepEqual(prev, next);
  const rows = [];
  const capture = () =>
    rows.push({
      tick: next.time,
      animals: next.animals.length,
      guests: next.guests.length,
      views: next.views,
      cash: next.cash,
      sales: next.sales,
      tickets: next.tickets,
      low: Math.min(...next.animals.map((x) => x.health)),
      injured: next.animals
        .filter((x) => x.health < 90)
        .map((x) => [x.id, x.species, x.health, x.hunger, x.thirst, x.action]),
    });
  capture();
  for (let i = 1; i <= 9000; i++) {
    prior.tick(prev);
    current.tick(next);
    if (i % 300 === 0) {
      assert.deepEqual(next, prev, kind + " tick " + next.time);
      next = restore(current, next);
      assert.deepEqual(next, prev);
    }
    if (i % 600 === 0) capture();
  }
  results.push({ kind, rows });
  console.log(kind, next.time, rows.at(-1).low);
}
writeFileSync(out, JSON.stringify(results, null, 2) + "\n");
