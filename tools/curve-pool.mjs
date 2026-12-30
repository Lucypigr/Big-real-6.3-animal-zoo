import { fresh, tick, edit, pondAccess } from "../src/world.ts";
import { rigContracts, catalog } from "../src/fauna.ts";
import { quoteBrush } from "../src/brush.ts";
import { decode } from "../src/archive.ts";
import assert from "node:assert/strict";
const rows = [];
for (const [bend, extra] of [
  [158, false],
  [172, false],
  [172, true],
]) {
  const lake = quoteBrush(fresh(), {
    a: 79,
    bend,
    b: 85,
    shape: "曲線",
    level: 0,
    stroke: "蓄水",
  }).world;
  const cells = pondAccess(lake, 79).cells;
  assert.equal(cells.size, 13);
  assert.equal(edit(lake, 86, "食臺"), "");
  if (extra) assert.equal(edit(lake, 78, "食臺"), "");
  for (const { species, family } of rigContracts.values()) {
    if (catalog[species].domain !== "水生") continue;
    const w = structuredClone(lake);
    assert.equal(edit(w, 79, species), "");
    const a = w.animals[0];
    const seen = new Set([a.p]);
    let ate, air;
    for (let i = 0; i < 1100; i++) {
      tick(w);
      assert.ok(cells.has(a.p));
      seen.add(a.p);
      if (a.action === "進食" && !ate) ate = w.time;
      if (a.action === "浮升換氣" && !air) air = w.time;
    }
    const restored = decode(
      JSON.stringify({ world: w, date: "2026-12-30" }),
    ).world;
    assert.deepEqual(restored, w);
    const row = {
      bend,
      extra,
      species,
      family,
      visited: seen.size,
      ate,
      air,
      stock: w.land[86].stock,
      health: +a.health.toFixed(2),
      nearStock: extra ? w.land[78].stock : undefined,
    };
    rows.push(row);
    // A bend at 158 has parallel cells 112–113 and 127–128. A trip to
    // the far tray need not use the outside lane. At 172 there is one path.
    const passage = extra
      ? row.nearStock < 10
      : seen.has(85) &&
        row.stock < 10 &&
        (bend === 172 ? seen.size === 13 : seen.size >= 11);
    if (!ate || !passage || ("lastAir" in a && !air)) {
      console.error(row);
      process.exitCode = 1;
    }
  }
}
assert.equal(
  rows.length,
  3 * Object.values(catalog).filter((n) => n.domain === "水生").length,
);
console.log(JSON.stringify(rows, null, 2));
