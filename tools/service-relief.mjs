import { demo, tick } from "../src/world.ts";
import { establish } from "../src/institute.ts";
import {
  recruitGuide,
  planGuide,
  duty,
  attendance,
  atBase,
  prepare,
} from "../src/docent.ts";
import { amenityPlan } from "../src/amenities.ts";
import { hireVendor } from "../src/vendor.ts";
import {
  setShift,
  toggleReserve,
  paidSince,
  reservePay,
} from "../src/shifts.ts";
import { decode } from "../src/archive.ts";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { version, evidence } from "./evidence.mjs";
const rows = [];
for (const role of ["導覽員", "果攤員"]) {
  const guide = role === "導覽員";
  let base = demo();
  if (guide) {
    assert.equal(establish(base), "");
    assert.equal(recruitGuide(base), "");
    assert.equal(planGuide(base, 52), "");
    assert.equal(duty(base), "");
  } else {
    base.parties = true;
    base = amenityPlan(base, 36, "鮮果攤").world;
    assert.equal(hireVendor(base, 36), "");
  }
  assert.equal(setShift(base, role, "晚班"), "");
  for (const cover of [false, true]) {
    const w = structuredClone(base);
    if (cover) assert.equal(toggleReserve(w, role), "");
    const e = w.shifts[role],
      b = e.reserve,
      s = guide ? w.docent : w.amenities.vendor;
    let first = 0,
      reloads = 0;
    for (let i = 1; i <= 6000; i++) {
      if (guide && !s.books && atBase(s) && !prepare(w, "教材"))
        assert.equal(duty(w), "");
      tick(w);
      assert.equal(e.worked, s.hours);
      assert.ok(e.worked + (b?.worked ?? 0) <= w.time);
      if (!first && (guide ? attendance(s) : s.served)) first = i;
      if (i % 300 === 0) {
        assert.deepEqual(
          decode(JSON.stringify({ world: w, date: "2026-12-30" })).world,
          w,
        );
        reloads++;
      }
    }
    rows.push({
      role,
      cover,
      reloads,
      first,
      primary: e.worked,
      relief: b?.worked ?? 0,
      primaryPay: paidSince(w, role),
      reliefPay: cover ? reservePay(w, role) : 0,
      assisted: guide ? attendance(s) : s.served,
      reliefTasks: b?.completed ?? 0,
      all: guide ? attendance(s) : w.amenities.served,
      income: guide ? s.income : w.amenities.income,
      cash: w.cash,
    });
  }
}
console.table(rows);
writeFileSync(
  evidence("service-relief"),
  JSON.stringify({ version, ticks: 6000, rows }, null, 2) + "\n",
);
