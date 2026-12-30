import { evidence } from "./evidence.mjs";
import { pondPlan } from "../src/pondPlan.ts";
import { isSkate } from "../src/skates.ts";
// Replays the normal paired nursery flow, including paid pond extensions.
import { demo, tick, edit, toolCost } from "../src/world.ts";
import { rigContracts } from "../src/fauna.ts";
import { begin, condition, familySpace, sex } from "../src/family.ts";
import { growth, visibleGrowth } from "../src/growth.ts";
import { midpoint, offspring, statureRange } from "../src/traits.ts";
import { decode } from "../src/archive.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
import { census, setLimit } from "../src/population.ts";
const capped = process.argv.includes("--capped");
const rows = [];
function reload(world) {
  const restored = decode(JSON.stringify({ world, date: "2026-12-30" })).world;
  assert.deepEqual(restored, world);
  return restored;
}
for (const { species, family } of rigContracts.values()) {
  const r = { species, family, expanded: [] };
  rows.push(r);
  try {
    let w = demo(species);
    const initial = w.animals.length;
    const reason = condition(w, w.animals[0], w.animals[1]);
    if (reason) {
      assert.match(reason, /擴充/);
      assert.equal(begin(w, 1, 2), reason);
      const cost = familySpace(w,w.animals[0]).gap * toolCost("池塘");
      while (w.cash < cost && w.time < 1200) tick(w);
      const q = pondPlan(w,1);
      assert.ok(q.next,q.issue);
      assert.equal(w.cash - q.next.cash,cost);
      w = reload(q.next);
      r.expanded = q.cells;
      if (isSkate(species) || species === "鏈紋貓鯊") {
        // The paid one-sided extension has a different shoreline than the preset.
        const tray = isSkate(species) ? 124 : 95;
        assert.equal(edit(w, tray, "食臺"), "");
        r.tray = tray;
      }
    }
    if (capped) {
      assert.equal(setLimit(w, species, initial), "");
      const before = structuredClone(w);
      assert.match(begin(w, 1, 2), /族群上限/);
      assert.deepEqual(w, before);
      assert.equal(setLimit(w, species, initial + 1), "");
    }
    assert.equal(begin(w, 1, 2), "");
    if (capped) {
      assert.equal(census(w, species).used, initial + 1);
      assert.ok(setLimit(w, species, initial));
    }
    while (!w.animals[0].brood?.laid && w.time < 3000) tick(w);
    assert.ok(w.animals[0].brood?.laid, "未進入孕育期");
    r.laid = w.time;
    w = reload(w);
    while (w.animals.length === initial && w.time < 5000) tick(w);
    const a = w.animals[initial];
    assert.ok(a?.parents, "未出生");
    const [dam, sire] = w.animals;
    assert.equal(a.parents.dam, dam.id);
    assert.equal(a.parents.sire, sire.id);
    r.born = w.time;
    if (capped) {
      assert.deepEqual(census(w, species), {
        used: initial + 1, limit: initial + 1, live: initial + 1,
        broods: 0, arriving: 0,
      });
      assert.equal(setLimit(w, species), "");
      assert.equal(w.limits, undefined);
    }
    r.estimate = midpoint(dam, sire);
    r.actual = a.parents.traits;
    assert.deepEqual(r.actual, offspring(dam, sire, w.time));
    r.bounds = statureRange(dam, sire);
    r.lengthRatio = visibleGrowth(a,w.time).scale / growth(a,w.time).scale;
    assert.ok(r.lengthRatio >= r.bounds[0]-1e-12 && r.lengthRatio <= r.bounds[1]+1e-12);
    assert.ok(begin(w, a.id, sex(a) === "雄" ? dam.id : sire.id));
    w = reload(w);
    for (let i = 0; i < 900; i++) tick(w);
    const young = w.animals[initial];
    assert.ok(Math.abs(visibleGrowth(young,w.time).scale / growth(young,w.time).scale - r.lengthRatio) < 1e-12);
    r.health = young.health;
    r.meals = (young.journal ?? []).filter((e) => e.kind === "進食").length;
    assert.equal(r.health, 100);
    assert.ok(r.meals, "幼體無進食紀錄");
  } catch (error) {
    r.issue = error.message;
    console.log(species, error.message.slice(0, 130));
  }
}
fs.writeFileSync(
  process.env.OUT || evidence(capped ? "breeding-capped" : "breeding"),
  JSON.stringify(rows, null, 2) + "\n",
);
console.log(rows.length, rows.filter((r) => r.issue).length);
assert.ok(rows.every((r) => !r.issue));
