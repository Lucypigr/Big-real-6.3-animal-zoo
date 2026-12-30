import { evidence } from "./evidence.mjs";
import { isBenthos } from "../src/catsharks.ts";
import { isSkate } from "../src/skates.ts";
// Replays the normal paired nursery flow, including paid pond extensions.
import { demo, tick, edit, toolCost } from "../src/world.ts";
import { rigContracts } from "../src/fauna.ts";
import { begin, condition, sex } from "../src/family.ts";
import { midpoint, offspring } from "../src/traits.ts";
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
      const pond =
        ["ichthyosaur","plesiosaur","mosasaur","cetacean"].includes(family)
          ? (species === "細吻魚龍" ? [129, 155, 156, 157, 158] : [84])
          : isBenthos(species)
            ? [141, 142, 143, 95, 110, 125, 140]
            : [99, 100, 115, 126, 127, 128, 129];
      while (w.cash < pond.length * toolCost("池塘") && w.time < 1200) tick(w);
      for (const p of pond) {
        assert.equal(edit(w, p, "池塘"), "");
        r.expanded.push(p);
      }
      if (isSkate(species)) {
        assert.equal(edit(w, 124, "食臺"), "");
        r.tray = 124;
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
    assert.ok(begin(w, a.id, sex(a) === "雄" ? dam.id : sire.id));
    w = reload(w);
    for (let i = 0; i < 900; i++) tick(w);
    const young = w.animals[initial];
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
