import { hireVendor } from "../src/vendor.ts";
import { paidSince } from "../src/shifts.ts";
const staffed=!!process.env.VENDOR;
import assert from "node:assert/strict";
import { demo, tick } from "../src/world.ts";
import {
  amenityPlan,
  configure,
  fees,
  reservations,
} from "../src/amenities.ts";
import { decode } from "../src/archive.ts";
import { enableCleaning, recruitCleaner } from "../src/cleaning.ts";
import { statement } from "../src/finance.ts";
const rows = [];
for (const fee of fees)
  for (const limit of [2, 4]) {
    let w = amenityPlan(demo(), 36, "鮮果攤").world;
    w.parties = true;
    assert.equal(configure(w, 36, fee, limit), "");
    assert.equal(enableCleaning(w), "");
    assert.equal(recruitCleaner(w), "");
    if(staffed) assert.equal(hireVendor(w,36),"");
    let peak = 0;
    for (let i = 1; i <= 3600; i++) {
      tick(w);
      peak = Math.max(peak, reservations(w, 36));
      assert.ok(peak <= limit);
      if (i % 600 === 0) {
        const next = decode(
          JSON.stringify({ world: w, date: "2026-12-30" }),
        ).world;
        assert.deepEqual(next, w);
        w = next;
      }
    }
    const { served, income, lost } = w.amenities.sites[36];
    assert.equal(income, served * fee);
    assert.equal(w.finance.register.amenities[36] ?? 0, income);
    assert.equal(statement(w).closing, w.cash);
    rows.push({
      fee,
      limit,
      peak,
      served,
      income,
      lost,
      deliveries: w.finance.totals.deliveries[36] ?? 0,
      stock: w.land[36].stock,
      cash: w.cash,
      ...(process.env.LEDGER?{wages:w.finance.totals.wages,maintenance:w.finance.totals.maintenance}:{}),
      ...(staffed?{assisted:w.amenities.vendor.served,pay:paidSince(w,"果攤員")} : {}),
    });
  }
console.log(JSON.stringify(rows, null, 2));
