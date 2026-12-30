import { resolve } from "node:path";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { tick, accessRules } from "../src/world.ts";
const base = resolve(process.argv[2]) + "/src/";
const { marketPark } = await import(base + "expansion.ts");
const { tick: oldTick } = await import(base + "world.ts");
const old = marketPark();
old.climate = { version: 1, region: 4, seed: 3 };
old.seed = 497;
const load = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-31" })).world;
for (const at of [10, 80, 220, 310]) {
  while (old.time < at) oldTick(old);
  let w = load(old);
  assert.deepEqual(w, old);
  const control = structuredClone(w);
  const fox = w.animals[3];
  const dest = fox.path[0];
  let drank = false;
  for (let i = 0; i < 900; i++) {
    tick(w);
    tick(control);
    if (!i && dest !== undefined && old.animals[3].t > 0)
      assert.equal(fox.p === dest || fox.path[0] === dest, true);
    const a = w.animals[3];
    const event = a.journal?.at(-1);
    if (event?.at === w.time && event.kind === "飲水") {
      assert.ok(accessRules(w, a).drink(a.p));
      drank = true;
    }
    if (i % 150 === 149) w = load(w);
  }
  assert.ok(drank);
  assert.deepEqual(w, control);
  console.log(
    JSON.stringify({
      at,
      action: old.animals[3].action,
      end: w.time,
      health: +w.animals[3].health.toFixed(1),
    }),
  );
}
