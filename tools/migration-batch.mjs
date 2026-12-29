import { evidence } from "./evidence.mjs";
import { demo, tick } from "../src/world.ts";
import { rigContracts } from "../src/fauna.ts";
import { found } from "../src/federation.ts";
import { prepare } from "../src/relocate.ts";
import { closeWard } from "../src/ward.ts";
import { borrow } from "../src/finance.ts";
import { decode } from "../src/archive.ts";
import { profile } from "../src/traits.ts";
import { pattern } from "../src/pigment.ts";
import { sex } from "../src/family.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const reload = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const traits = (w) => [
  w.animals[0].species,
  profile(w.animals[0]),
  pattern(w, w.animals[0]),
  sex(w.animals[0]),
];
const rows = [];
for (const { species, family } of rigContracts.values()) {
  const row = { species, family };
  rows.push(row);
  try {
    const w = demo(species);
    w.open = false;
    assert.equal(borrow(w, 1800), "");
    assert.equal(found(w, 0), "");
    const offer = prepare(w, 1, w.animals[0].id);
    assert.equal(offer.error, "");
    const target = reload(offer.world);
    assert.deepEqual(traits(target), traits(w));
    const ward = target.vet.ward;
    for (let i = 0; i < 3000 && ward.stable < ward.duration; i++) tick(target);
    assert.equal(closeWard(target), "");
    assert.deepEqual(traits(reload(target)), traits(w));
    Object.assign(row, {
      setup: offer.setup,
      care: offer.care,
      fare: offer.fare,
      ticks: target.time,
      health: target.animals[0].health,
    });
  } catch (e) {
    row.error = e.message;
    console.error(species, e.message.slice(0, 90));
    process.exitCode = 1;
  }
}
fs.writeFileSync(
  process.argv[2] ?? evidence("migration"),
  JSON.stringify(rows, null, 2) + "\n",
);
console.log(rows.length, rows.filter((s) => s.error).length);
