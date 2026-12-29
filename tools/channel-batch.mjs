// Run unchanged against either tree, e.g. node tools/channel-batch.mjs /tmp/old/src/world.ts
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const { fresh, edit, tick, catalog } = await import(
  pathToFileURL(resolve(process.argv[2] || "src/world.ts"))
);
for (const [species, profile] of Object.entries(catalog)) {
  if (profile.domain !== "水生") continue;
  const loss = [];
  let trials = 0;
  for (let mask = 1; mask < 64; mask++) {
    // Each individual needs at least one stop in its four-cell range.
    if ([0, 1, 2].some((i) => !(mask & (15 << i)))) continue;
    const w = fresh();
    for (const p of [80, 81, 82, 83, 84, 85])
      assert.equal(edit(w, p, "池塘"), "");
    for (let j = 0; j < 6; j++)
      if (mask & (1 << j)) assert.equal(edit(w, 65 + j, "食臺"), "");
    for (const p of [80, 82, 84]) assert.equal(edit(w, p, species), "");
    let meals = 0;
    const places = new Set();
    for (let i = 0; i < 1300; i++) {
      tick(w);
      places.clear();
      for (const a of w.animals) {
        for (const p of a.t ? [a.p, a.path[0]] : [a.p]) {
          assert.ok(!places.has(p));
          places.add(p);
        }
        if (a.action === "進食" && a.timer === 35) {
          assert.equal(a.mealSource, a.p - 15);
          meals++;
        }
      }
    }
    const trays = w.land.filter((l) => l.type === "食臺");
    assert.equal(
      meals,
      trays.reduce((n, t) => n + 10 - t.stock, 0),
    );
    trials++;
    if (w.animals.some((a) => a.health < 100)) loss.push(mask);
  }
  console.log(species, trials, loss.length, loss);
}
