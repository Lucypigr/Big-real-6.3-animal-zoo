// Exercise every stocked feeding ledge independently from the same saved plan.
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { rigContracts, catalog } from "../src/fauna.ts";
import { familySpace } from "../src/family.ts";
import { pondPlan } from "../src/pondPlan.ts";
import { demo, supply, tick, toolCost, pondAccess } from "../src/world.ts";

const rows = [];
for (const { species } of rigContracts.values()) {
  if (catalog[species].domain !== "水生") continue;
  const w = demo(species);
  const gap = familySpace(w, w.animals[0]).gap;
  if (!gap) continue;
  while (w.cash < toolCost("池塘") * gap + 100 && w.time < 1500) tick(w);
  const { next, issue, cells } = pondPlan(w, 1);
  assert.ok(next, species + issue);
  const stations = pondAccess(next, next.animals[0].p).stations;
  assert.ok(stations.size >= 2, species);
  const checks = [];
  for (const p of stations) {
    const { world } = decode(
      JSON.stringify({ world: next, date: "2026-12-30" }),
    );
    const start = world.time;
    assert.equal(supply(world, p), "", species + " " + p);
    while (world.land[p].stock <= 10 && world.time - start < 1500) tick(world);
    assert.ok(world.land[p].stock > 10, species + " " + p);
    checks.push({ p, elapsed: world.time - start, stock: world.land[p].stock });
  }
  rows.push({ species, cells, checks });
}
console.log(JSON.stringify(rows, null, 2));
