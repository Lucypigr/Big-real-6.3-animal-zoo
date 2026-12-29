// Compare independently running families through the juvenile stage.
// Low health and missed reunions are retained in the evidence, never filtered.
import { demo, tick } from "../src/world.ts";
import { begin, familyContact } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import assert from "node:assert/strict";
const rows = [];
for (const species of ["普氏野馬", "灣鱷", "黑鳶", "白腹海鵰", "哈斯特鷹"]) {
  for (const seed of [497, 2917, 8103]) {
    const w = demo(species);
    w.seed = seed;
    assert.equal(begin(w, 1, 2), "");
    while (w.time < 4000 && w.animals.length === 2) tick(w);
    const child = w.animals[2];
    const row = {
      species,
      seed,
      birth: child?.rearedSince ?? null,
      dam: 0,
      sire: 0,
      shares: 0,
      minimumHealth: 100,
      juvenileHealth: null,
    };
    while (child && growth(child, w.time).stage === "幼年") {
      tick(w);
      assert.equal(new Set(w.animals.map((a) => a.p)).size, w.animals.length);
      row.minimumHealth = Math.min(
        row.minimumHealth,
        ...w.animals.map((a) => a.health),
      );
      if (
        child.journal?.some((e) => e.at === w.time && e.kind === "取用留食")
      ) {
        row.shares++;
        assert.equal(child.hunger, 0);
        assert.equal(child.action, "進食");
        assert.equal(w.land[child.p].type, "食臺");
      }
      if (child.memory?.at === w.time) {
        const other = w.animals.find((a) => a.id === child.memory.peer);
        if (familyContact(child, other, w.time))
          row[other.id === 1 ? "dam" : "sire"]++;
      }
    }
    row.minimumHealth = +row.minimumHealth.toFixed(1);
    row.juvenileHealth = child ? +child.health.toFixed(1) : null;
    rows.push(row);
  }
}
console.log(JSON.stringify(rows, null, 2));
