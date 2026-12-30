// Point this at the extracted previous release src directory's parent, never at live player data.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { tick } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { saveKey, rotate, resume } from "../src/storage.ts";
const {
  demo,
  tick: advance,
  catalog,
} = await import(pathToFileURL(resolve(process.argv[2], "src/world.ts")));
assert.equal(Object.keys(catalog).length, Number(process.argv[3] ?? 22));
const key = "biosphere.1.自動";
assert.equal(saveKey + "自動", key);
for (const species of Object.keys(catalog)) {
  const w = demo(species);
  for (let n = 0; n < 140; n++) advance(w);
  const raw = JSON.stringify({ world: w, date: "2026-12-29" });
  const data = new Map([[key, raw]]);
  const store = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  };
  const next = resume(store).data.world;
  assert.equal(next.time, w.time);
  assert.equal(next.cash, w.cash);
  assert.deepEqual(
    next.animals.map((a) => [a.id, a.species, a.health]),
    w.animals.map((a) => [a.id, a.species, a.health]),
  );
  for (let n = 0; n < 100; n++) tick(next);
  rotate(store, key, JSON.stringify({ world: next, date: "2026-12-30" }));
  assert.equal(data.get(key + ".bak"), raw);
  assert.deepEqual(resume(store).data.world, next);
  data.set(key, "broken");
  assert.equal(resume(store).backup, true);
  assert.deepEqual(resume(store).data.world, decode(raw).world);
}
console.log(
  "PASS",
  Object.keys(catalog).length,
  "legacy saves, rotation and recovery",
);
