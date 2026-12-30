import { shoreRepair } from "../src/shoreRepair.ts";
import assert from "node:assert/strict";
import history from "../docs/breeding-0268.json" with { type: "json" };
import { blockedSites, gatePlan, supplyRisk } from "../src/accessPlan.ts";
import { demo, tick, edit, supply, toolCost } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { location } from "../src/plots.ts";
const rows = [];
for (const { species, expanded } of history) {
  if (!expanded.length) continue;
  const w = demo(species);
  while (w.cash < expanded.length * toolCost("池塘") && w.time < 1200) tick(w);
  const warnings = [];
  for (const p of expanded) {
    const old = new Set(blockedSites(w));
    const q = supplyRisk(w, p, "池塘");
    assert.equal(edit(w, p, "池塘"), "", species);
    assert.deepEqual(
      q?.lost ?? [],
      blockedSites(w).filter((n) => !old.has(n)),
      species,
    );
    if (q) warnings.push({ tile: location(p), lost: q.lost.map(location) });
  }
  const row = { species, warnings };
  rows.push(row);
  if (!warnings.length) continue;
  const old = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
  while (old.cash < 100 && old.time < 1800) tick(old);
  const gate = gatePlan(old);
  const swap = gate.blocked.length
    ? shoreRepair(old, gate.blocked[0])
    : undefined;
  const draft = swap?.next ?? gate.draft;
  const changes = gate.changes;
  const blocked = blockedSites(draft);
  const cost = old.cash - draft.cash;
  if (swap) row.swap = [location(swap.shore), location(swap.water)];
  assert.deepEqual(blocked, [], species);
  row.gates = changes.map((c) => location(c.tile));
  row.cost = cost;
  row.deliveries = [];
  for (const p of blockedSites(old)) {
    const next = structuredClone(draft);
    assert.equal(supply(next, p), "", species);
    for (let i = 0; i < 1500 && next.land[p].stock <= 10; i++) tick(next);
    assert.ok(next.land[p].stock > 10, species);
    row.deliveries.push({ site: location(p), stock: next.land[p].stock });
  }
}
assert.equal(rows.filter((r) => r.warnings.length).length, 7);
console.log(JSON.stringify(rows, null, 2));
