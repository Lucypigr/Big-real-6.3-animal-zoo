import assert from "node:assert/strict";
import { demo, tick } from "../src/world.ts";
import { amenityPlan, configure } from "../src/amenities.ts";
import { startCircuit } from "../src/vendorRoute.ts";
import { hireVendor } from "../src/vendor.ts";
import { enableCleaning, recruitCleaner } from "../src/cleaning.ts";
import { paidSince } from "../src/shifts.ts";
import { statement } from "../src/finance.ts";
import { decode } from "../src/archive.ts";
import { location } from "../src/plots.ts";
const rows = [];
for (const second of [35, 38, 21]) {
  for (const mode of ["G3", location(second), "巡攤"]) {
    let w = demo();
    w.parties = true;
    for (const tile of [36, second]) {
      w = amenityPlan(w, tile, "鮮果攤").world;
      assert.equal(configure(w, tile, 4, 4), "");
    }
    assert.equal(enableCleaning(w), "");
    assert.equal(recruitCleaner(w), "");
    assert.equal(hireVendor(w, mode === "G3" ? 36 : second), "");
    if (mode === "巡攤") assert.equal(startCircuit(w), "");
    let transfers = 0,
      steps = 0;
    for (let i = 1; i <= 3600; i++) {
      const v = w.amenities.vendor,
        site = v.site,
        p = v.staff.p;
      tick(w);
      if (v.site !== site) transfers++;
      if (v.staff.p !== p) steps++;
      if (i % 600 === 0) {
        const copy = decode(
          JSON.stringify({ world: w, date: "2026-12-30" }),
        ).world;
        assert.deepEqual(copy, w);
        w = copy;
      }
    }
    const a = w.amenities,
      counts = [36, second].map((n) => a.sites[n].assisted ?? 0);
    assert.equal(a.vendor.served, counts[0] + counts[1]);
    assert.equal(a.income, a.served * 4);
    assert.equal(statement(w).closing, w.cash);
    rows.push({
      sites: ["G3", location(second)],
      mode,
      transfers,
      steps,
      counts,
      assisted: a.vendor.served,
      served: a.served,
      income: a.income,
      paid: paidSince(w, "果攤員"),
      cash: w.cash,
    });
  }
}
console.log(JSON.stringify(rows, null, 2));
