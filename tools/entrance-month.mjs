import { fresh, tick, setCircuit } from "../src/world.ts";
import { herdPark } from "../src/riverPark.ts";
import { entrancePlan } from "../src/entrance.ts";
import { configure } from "../src/amenities.ts";
import { decode } from "../src/archive.ts";
import { report, reconcileMonth } from "../src/profits.ts";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { evidence } from "./evidence.mjs";
// Use one viable, paid park. Vary only delivery mode and tariff.
const initial = herdPark(fresh()).world;
initial.open = true;
initial.parties = true;
while (initial.cash < 1000 && initial.time < 9000) tick(initial);
assert.ok(initial.cash >= 1000);
writeFileSync(
  "docs/device-entrance.json",
  JSON.stringify({ world: initial, date: "2026-12-30" }) + "\n",
);
const rows = [];
for (const cart of [false, true])
  for (const tariff of [false, true]) {
    const q = entrancePlan(initial, cart && tariff);
    assert.ok(q.world, q.error);
    let w = q.world;
    if (cart && !tariff) assert.equal(setCircuit(w, true), "");
    if (!cart && tariff)
      for (const p of [6, 8]) assert.equal(configure(w, p, 4, 4), "");
    let min = 100,
      low = w.cash,
      outage = 0,
      reloads = 0;
    while (w.time < 18000) {
      tick(w);
      for (const a of w.animals) min = Math.min(min, a.health);
      low = Math.min(low, w.cash);
      if ([79, 85, 140].every((p) => !w.land[p].stock)) outage++;
      if (w.time % 300 === 0) {
        w = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
        reloads++;
      }
    }
    const ledger = report(w, 1),
      recon = reconcileMonth(w, 1);
    assert.ok(recon.matches && ledger.full);
    assert.equal(ledger.r.closing, w.cash);
    assert.equal(ledger.r.delta("amenities"), w.amenities.income);
    assert.equal(ledger.unlocated, 0);
    const row = {
      cart,
      tariff: tariff ? [4, 4] : [0, 2],
      start: initial.time,
      initial: initial.cash,
      low,
      closing: w.cash,
      minHealth: Math.round(min * 10) / 10,
      emptyTicks: outage,
      reloads,
      days: recon.days.length,
      served: w.amenities.served,
      income: w.amenities.income,
      deliveries: w.keeper.delivered,
      sites: ledger.r.register.rows.filter((x) => [6, 8].includes(x.p)),
    };
    console.log(cart, tariff, w.cash, min, outage, w.amenities.served);
    rows.push(row);
  }
writeFileSync(evidence("entrance"), JSON.stringify(rows, null, 2) + "\n");
