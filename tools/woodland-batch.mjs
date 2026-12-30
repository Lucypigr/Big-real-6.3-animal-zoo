import { demo, tick, visibleAnimals } from "../src/world.ts";
import { rigContracts } from "../src/fauna.ts";
import { quoteBrush } from "../src/brush.ts";
import { decode } from "../src/archive.ts";
import assert from "node:assert/strict";
const rows = [];
for (const { species, family } of rigContracts.values()) {
  const base = demo(species);
  const plan = (b) =>
    quoteBrush(base, {
      a: 46,
      b,
      shape: "矩形",
      stroke: "群落",
      level: 0,
      density: 1,
    });
  const first = plan(114);
  const q = first.world ? first : plan(106);
  assert.ok(q.world, species + " " + JSON.stringify(q.warnings));
  const w = q.world;
  assert.equal(base.cash - w.cash, q.changed.length * 55);
  for (const [p, c] of base.land.entries())
    if (c.type === "觀景臺")
      for (const a of visibleAnimals(base, p))
        assert.ok(visibleAnimals(w, p).some((v) => v.id === a.id));
  const a = w.animals[0],
    seen = new Set([a.p]);
  for (let i = 0; i < 360; i++) {
    tick(w);
    seen.add(a.p);
  }
  assert.ok(w.animals.includes(a) && a.health > 0 && seen.size > 1, species);
  const restored = decode(
    JSON.stringify({ world: w, date: "2026-12-30" }),
  ).world;
  assert.deepEqual(restored, w);
  rows.push({
    species,
    family,
    narrowed: !first.world,
    reason: first.errors.get(46),
    trees: q.changed,
    visited: seen.size,
    health: a.health,
  });
}
console.log(
  JSON.stringify(
    {
      ticks: 360,
      count: rows.length,
      narrowed: rows.filter((r) => r.narrowed).length,
      rows,
    },
    null,
    2,
  ),
);
