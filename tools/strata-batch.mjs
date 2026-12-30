import assert from "node:assert/strict";
import { catalog, fresh, tick } from "../src/world.ts";
import { extinct, establish, explore } from "../src/institute.ts";
import { sectionFor } from "../src/strata.ts";
import { sites, pending, trialDig, respondDig } from "../src/dig.ts";
import { decode } from "../src/archive.ts";
const copy = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const observed = new Set(),
  rows = [];
for (const species of Object.keys(catalog).filter(extinct)) {
  for (const [site, region] of sites.entries()) {
    const w = fresh();
    w.seed = rows.length + 7;
    assert.equal(establish(w), "");
    assert.equal(explore(w, species, site), "");
    for (let i = 0; i < 60; i++) tick(w);
    assert.ok(pending(w));
    const section = sectionFor(w.institute.seed, 1, site);
    assert.equal(new Set(section.layers).size, 3);
    observed.add(section.clue);
    const outcomes = [];
    for (const method of ["錯層", "繞行", "裝備", "吻合"]) {
      const v = copy(w);
      const err =
        method === "繞行" || method === "裝備"
          ? respondDig(v, method)
          : trialDig(v, (section.answer + Number(method === "錯層")) % 3);
      assert.equal(err, "");
      for (let i = 0; i < 110 && v.institute.current.due; i++) tick(v);
      assert.equal(
        v.time,
        method === "裝備" ? 120 : method === "繞行" ? 160 : 140,
      );
      const r = copy(v).institute.digs[0];
      outcomes.push(Number(r.found));
    }
    assert.deepEqual(outcomes, [...outcomes].sort());
    rows.push({
      species,
      site: region.name,
      matched: catalog[species].domain === region.domain,
      layer: section.layers[section.answer],
      outcomes,
    });
  }
}
assert.equal(observed.size, 9);
assert.ok(rows.some((r) => r.outcomes[0] !== r.outcomes[3]));
console.log(
  JSON.stringify({
    branches: ["錯層", "繞行", "裝備", "吻合"],
    events: observed.size,
    rows,
  }),
);
