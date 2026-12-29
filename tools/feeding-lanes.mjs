import assert from "node:assert/strict";
import { demo, edit, tick, catalog } from "../src/world.ts";
const ticks = Number(process.env.TICKS || 6000);
assert.ok(Number.isSafeInteger(ticks) && ticks > 0);
const seeds = [497, ...Array.from({ length: 15 }, (_, i) => i + 1)];
const rows = [];
for (const species of Object.keys(catalog)) {
  if (catalog[species].domain === "水生") continue;
  for (const rain of [false, true]) {
    const failures = [];
    for (const seed of seeds) {
      const w = demo(species);
      w.seed = seed;
      assert.equal(edit(w, 111, "林木"), "");
      if (rain) w.rainUntil = 900;
      let first;
      for (let i = 0; i < ticks; i++) {
        tick(w);
        assert.notEqual(w.animals[0].p, w.animals[1].p);
        const hurt = w.animals.find((a) => a.health < 100);
        if (!first && hurt)
          first = {
            seed,
            time: w.time,
            id: hurt.id,
            action: hurt.action,
            need: hurt.hunger > hurt.thirst ? "食" : "水",
            stock: w.land.filter((t) => t.type === "食臺").map((t) => t.stock),
          };
      }
      if (first)
        failures.push({
          ...first,
          health: +Math.min(...w.animals.map((a) => a.health)).toFixed(1),
        });
    }
    rows.push({ species, rain, ticks, runs: seeds.length, failures });
    console.log(JSON.stringify(rows.at(-1)));
  }
}
console.log(
  "runs",
  rows.length * seeds.length,
  "health loss",
  rows.reduce((n, r) => n + r.failures.length, 0),
);
if (rows.some((r) => r.failures.length)) process.exitCode = 1;
