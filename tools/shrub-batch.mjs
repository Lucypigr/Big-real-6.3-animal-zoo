import { demo, tick } from "../src/world.ts";
import { rigContracts } from "../src/fauna.ts";
import { switchStudy, sound } from "../src/crowdNoise.ts";
import { quoteBrush } from "../src/brush.ts";
import { decode } from "../src/archive.ts";
import assert from "node:assert/strict";
const rows = [];
for (const { species, family } of rigContracts.values()) {
  const w = demo(species);
  switchStudy(w);
  for (let i = 0; i < 250; i++) tick(w);
  const area = { a: 79, b: 85, level: 0, stroke: "灌叢", shape: "矩形" };
  const q = quoteBrush(w, { ...area, bush: "金葉灌木" });
  const plan = q.world ? q : quoteBrush(w, { ...area, b: 81, bush: "山蕨" });
  assert.ok(plan.world, species + " " + [...plan.errors.values()]);
  const v = decode(
    JSON.stringify({ world: plan.world, date: "2026-12-30" }),
  ).world;
  assert.deepEqual(v, plan.world);
  const before = sound(w).index,
    after = sound(v).index;
  assert.ok(after.every((n, i) => n <= before[i]));
  const helped = w.animals.filter((a) => after[a.p] < before[a.p]).length;
  const quieter = after.filter((n, i) => n < before[i]).length;
  const a = v.animals[0],
    places = new Set([a.p]);
  for (let i = 0; i < 420; i++) {
    tick(v);
    places.add(a.p);
  }
  assert.ok(a.health > 0 && places.size > 1, species);
  rows.push({
    species,
    family,
    count: plan.changed.length,
    price: plan.price,
    quieter,
    helped,
    visited: places.size,
  });
}
console.log(
  JSON.stringify(
    {
      count: rows.length,
      quieterParks: rows.filter((r) => r.quieter > 0).length,
      helpedParks: rows.filter((r) => r.helped > 0).length,
      rows,
    },
    null,
    2,
  ),
);
