import assert from "node:assert/strict";
import { demo, tick, edit } from "../src/world.ts";
import { amenityPlan } from "../src/amenities.ts";
import { toggleClerk } from "../src/gift.ts";
import {
  combineStops,
  enableCleaning,
  installBin,
  price,
  recruitCleaner,
  salary,
} from "../src/cleaning.ts";
import { decode } from "../src/archive.ts";
import { statement } from "../src/finance.ts";
const rows = [];
for (const extra of [[], [35], [35, 21]]) {
  const base = demo();
  assert.equal(edit(base, 36, "禮品店"), "");
  assert.equal(toggleClerk(base, 36), "");
  base.parties = true;
  let park = base;
  for (const p of extra) {
    const plan = amenityPlan(park, p, p === 35 ? "鮮果攤" : "公廁");
    assert.ok(plan.world, plan.error);
    park = plan.world;
  }
  assert.equal(enableCleaning(park), "");
  assert.equal(installBin(park, 36), "");
  assert.equal(recruitCleaner(park), "");
  for (const combine of [false, true]) {
    let w = structuredClone(park);
    assert.equal(combineStops(w, combine), "");
    let steps = 0,
      looseTicks = 0,
      dirtyTicks = 0,
      peakLoad = 0;
    for (let i = 1; i <= 6000; i++) {
      const from = w.cleaning.staff.p;
      tick(w);
      const s = w.cleaning,
        k = s.staff;
      if (k.p !== from) steps++;
      peakLoad = Math.max(peakLoad, k.loose + k.sorted);
      let stock = 0;
      for (const d of Object.values(s.sites)) {
        looseTicks += d.loose;
        dirtyTicks += Number(d.loose >= 3);
        stock += d.loose + d.sorted;
      }
      assert.equal(
        s.created,
        stock + k.loose + k.sorted + s.disposed + s.recycled,
      );
      assert.ok(peakLoad <= 8);
      if (i % 500 === 0) {
        const saved = decode(
          JSON.stringify({ world: w, date: "2026-12-30" }),
        ).world;
        assert.deepEqual(saved, w);
        w = saved;
      }
    }
    const s = w.cleaning;
    assert.equal(statement(w).closing, w.cash);
    rows.push({
      sites: 2 + extra.length,
      combine,
      steps,
      looseTicks,
      dirtyTicks,
      peakLoad,
      trips: s.trips,
      extra: s.extraStops ?? 0,
      created: s.created,
      disposed: s.disposed,
      recycled: s.recycled,
      fee: price(s),
      pay: salary(s),
      cash: w.cash,
    });
  }
}
console.log(JSON.stringify(rows, null, 2));
