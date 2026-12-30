import { demo, tick } from "../src/world.ts";
import {
  projectRearing,
  trialWater,
  trialTrays,
  waterDraft,
  trayDraft,
} from "../src/rearing.ts";
import { begin } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { location } from "../src/plots.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
// Only rerun the cases with an observed welfare loss in the baseline.
const rows = [];
// Run the same built worker entry used by the browser with a message sink.
const messages = [];
globalThis.self = { postMessage: (message) => messages.push(message) };
await import("../dist/forecast.worker.js");
for (const { species, delay, health } of JSON.parse(
  fs.readFileSync(process.argv[2], "utf8"),
)) {
  if (health === 100) continue;
  const w = demo(species);
  while (w.time < delay) tick(w);
  const r = projectRearing(w, 1, 2);
  assert.equal(+r.minHealth.toFixed(1), health);
  const water = r.warning?.thirst > 90;
  const proposal = water
    ? trialWater(w, 1, 2)
    : r.warning?.hunger > 90 && r.warning.stock
      ? trialTrays(w, 1, 2)
      : undefined;
  messages.length = 0;
  self.onmessage({
    data: {
      kind: water ? "water" : "trays",
      world: structuredClone(w),
      first: 1,
      second: 2,
    },
  });
  assert.deepEqual(messages.pop().trial, proposal, species);
  assert.ok(messages.length <= 4);
  const row = {
    species,
    delay,
    health,
    cash: r.cash,
    warning: r.warning,
    attempts: messages.length,
  };
  rows.push(row);
  if (!proposal || proposal.health <= r.minHealth || proposal.lowest < 0)
    continue;
  const { tile, from } = proposal;
  const built = water ? waterDraft(w, 1, tile) : trayDraft(w, 1, tile, from);
  assert.equal(begin(built, 1, 2), "");
  let min = 100;
  while (
    built.time < 24000 &&
    (!built.animals[2] || growth(built.animals[2], built.time).remaining)
  ) {
    tick(built);
    for (const a of built.animals) min = Math.min(min, a.health);
  }
  assert.equal(growth(built.animals[2], built.time).stage, "成年");
  assert.equal(min, proposal.health);
  assert.equal(built.cash, proposal.cash);
  row.result = {
    kind: water ? "池塘" : "食臺",
    at: location(tile),
    health: min,
    cash: built.cash,
    lowest: proposal.lowest,
  };
}
console.log(JSON.stringify(rows, null, 2));
