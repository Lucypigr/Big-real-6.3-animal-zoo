import { demo, tick, catalog } from "../src/world.ts";
import { begin } from "../src/family.ts";
import { compatible, recognitionTicks } from "../src/encounters.ts";
import { growth } from "../src/growth.ts";
import assert from "node:assert/strict";
const rows = [];
for (const species of Object.keys(catalog).filter(
  (s) => catalog[s].domain === "飛行",
)) {
  for (const delay of [0, 100, 300, 450, 600]) {
    const w = demo(species);
    while (w.time < delay) tick(w);
    assert.equal(begin(w, 1, 2), "");
    const [a, b] = w.animals;
    let laid,
      born,
      contact = 0,
      health = 100,
      peak = 0;
    while (w.time - delay < 24000) {
      tick(w);
      if (!laid) {
        contact = compatible(w, a, b) ? contact + 1 : 0;
        if (a.brood?.laid) {
          assert.ok(contact >= recognitionTicks);
          laid = w.time - delay;
        }
      }
      if (w.animals[2]) born ??= w.time - delay;
      for (const member of w.animals) {
        health = Math.min(health, member.health);
        peak = Math.max(peak, member.hunger);
      }
      if (born && !growth(w.animals[2], w.time).remaining) break;
    }
    rows.push({
      species,
      delay,
      laid,
      born,
      adult:
        born && !growth(w.animals[2], w.time).remaining ? w.time - delay : null,
      health: +health.toFixed(1),
      peak: +peak.toFixed(2),
    });
  }
}
console.log(JSON.stringify(rows, null, 2));
