import salmonids from "../src/salmonids.json" with { type: "json" };
import assert from "node:assert/strict";
import { demo, catalog, tick, edit } from "../src/world.ts";
import { begin } from "../src/family.ts";
import { growth } from "../src/growth.ts";
const seeds = [497, 20261228, 4294967295, 8671, 291704];
const rows = [];
for (const species in catalog) {
  for (const seed of seeds) {
    const w = demo(species);
    w.seed = seed;
    if (Object.hasOwn(salmonids, species))
      for (const p of [99, 100, 115, 126, 127, 128, 129])
        assert.equal(edit(w, p, "池塘"), "");
    assert.equal(begin(w, 1, 2), "");
    const index = w.animals.length;
    let born,
      first,
      meals = 0,
      drinks = 0;
    for (let i = 0; i < 20000; i++) {
      tick(w);
      const a = w.animals[index];
      if (!a) continue;
      born ??= w.time;
      const event = a.journal?.at(-1);
      if (event?.at === w.time) {
        if (event.kind === "進食") meals++;
        if (event.kind === "飲水") drinks++;
      }
      if (w.time - born === 500) first = a.health;
      if (!growth(a, w.time).remaining) break;
    }
    const child = w.animals[index];
    assert.ok(
      child && first !== undefined && !growth(child, w.time).remaining,
      species + " " + seed,
    );
    assert.ok(meals > 0 && (catalog[species].domain === "水生" || drinks > 0));
    const round = (n) => Number(n.toFixed(1));
    rows.push({
      species,
      seed,
      born,
      health50s: round(first),
      adult: round(child.health),
      groupMinAtAdulthood: round(Math.min(...w.animals.map((a) => a.health))),
      meals,
      drinks,
    });
  }
}
console.log(JSON.stringify(rows, null, 2));
