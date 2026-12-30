// Run against an extracted source tree. All park states are generated in memory.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { tick } from "../src/world.ts";
import { width, tileAt } from "../src/board.ts";
import { naturalTree } from "../src/woodland.ts";
const root = resolve(process.argv[2]);
const version = JSON.parse(readFileSync(resolve(root, "package.json"))).version;
const legacy = (file) =>
  import(pathToFileURL(resolve(root, "src", file + ".ts")));
const { largePark, expandPark } = await legacy("expansion");
const { tick: advance, setCircuit, supplyAll } = await legacy("world");
const { naturalTree: oldTree } = await legacy("woodland");
const snapshot = (world) =>
  JSON.stringify({ world, date: new Date().toISOString() });
for (const size of [30, 45]) {
  const park = largePark(),
    old = size === 30 ? park : expandPark(park);
  assert.equal(setCircuit(old, true), "");
  assert.equal(supplyAll(old).blocked.length, 0);
  const seen = new Set();
  for (let n = 0; n < 3000 && seen.size < 4; n++) {
    advance(old);
    const tea = old.land[tileAt(21, 3)],
      crew = old.keeper;
    const event = [
      crew.t > 0 && "cart",
      crew.work > 0 && "unloading",
      old.transport.line.onboard.length && "passengers",
      tea.queue.length && "queue",
    ].find((k) => k && !seen.has(k));
    if (!event) continue;
    seen.add(event);
    const raw = snapshot(old);
    let next = decode(raw).world;
    assert.equal(width(next), size);
    assert.deepEqual(next, JSON.parse(raw).world);
    const trees = (w) => w.land.map((_, p) => naturalTree(w, p));
    const initial = old.land.map((_, p) => oldTree(old, p));
    assert.deepEqual(trees(next), initial);
    const uninterrupted = structuredClone(next);
    for (let i = 1; i <= 900; i++) {
      tick(uninterrupted);
      tick(next);
      if (i % 150 === 0) {
        next = decode(snapshot(next)).world;
        assert.deepEqual(next, uninterrupted);
        assert.deepEqual(trees(next), initial);
      }
    }
    assert.ok(next.keeper.delivered > old.keeper.delivered);
    assert.ok(next.sales > old.sales);
    console.log(
      JSON.stringify({
        version,
        size,
        event,
        start: old.time,
        end: next.time,
        deliveries: next.keeper.delivered - old.keeper.delivered,
        sales: next.sales - old.sales,
      }),
    );
  }
  assert.equal(seen.size, 4);
}
