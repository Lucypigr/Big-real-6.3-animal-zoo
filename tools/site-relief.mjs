import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { demo, edit, tick } from "../src/world.ts";
import { toggleClerk } from "../src/gift.ts";
import { upgradeInn } from "../src/inn.ts";
import {
  setShift,
  toggleReserve,
  reservePay,
  paidSince,
  rates,
} from "../src/shifts.ts";
import { decode } from "../src/archive.ts";
import { version, evidence } from "./evidence.mjs";

const rows = [],
  ticks = 6000;
for (const role of ["售貨員", "房務員"]) {
  const inn = role === "房務員";
  for (const sites of [1, 2]) {
    const base = demo();
    base.parties = true;
    for (const p of (inn ? [21, 23] : [36, 38]).slice(0, sites)) {
      assert.equal(edit(base, p, inn ? "驛站" : "禮品店"), "");
      assert.equal(inn ? upgradeInn(base, p) : toggleClerk(base, p), "");
    }
    assert.equal(setShift(base, role, "晚班"), "");
    for (const reserve of [false, true]) {
      let w = structuredClone(base);
      if (reserve) assert.equal(toggleReserve(w, role), "");
      let first = 0;
      for (let i = 1; i <= ticks; i++) {
        tick(w);
        const e = w.shifts[role],
          b = e.reserve;
        const shop = inn ? w.inns : w.retail;
        if (!first && shop.income) first = i;
        assert.equal(shop.hours, (e.worked + (b?.worked ?? 0)) * sites);
        assert.equal(
          paidSince(w, role),
          Math.floor((e.worked * sites) / 100) * rates[role],
        );
        assert.equal(
          reservePay(w, role),
          Math.floor(((b?.worked ?? 0) * sites) / 100) * rates[role],
        );
        if (i % 300 === 0) {
          const restored = decode(
            JSON.stringify({ world: w, date: "2026-12-30" }),
          ).world;
          assert.deepEqual(restored, w);
          w = restored;
        }
      }
      const e = w.shifts[role];
      rows.push({
        role,
        sites,
        reserve,
        first,
        primary: e.worked,
        relief: e.reserve?.worked ?? 0,
        tasks: e.reserve?.completed ?? 0,
        primaryPay: paidSince(w, role),
        reservePay: reservePay(w, role),
        income: (inn ? w.inns : w.retail).income,
        cash: w.cash,
      });
    }
  }
}
console.table(rows);
writeFileSync(
  evidence("site-relief"),
  JSON.stringify({ version, ticks, rows }, null, 2) + "\n",
);
