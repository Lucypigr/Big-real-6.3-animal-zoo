import assert from "node:assert/strict";
import { demo, tick, catalog } from "../src/world.ts";
import {
  enableCleaning,
  recruitCleaner,
  combineStops,
  cleaningPayroll,
  price,
} from "../src/cleaning.ts";
import {
  setShift,
  toggleReserve,
  paidSince,
  reservePay,
} from "../src/shifts.ts";
import { decode } from "../src/archive.ts";

const rows = [];
function study(source, cover) {
  const w = structuredClone(source),
    s = w.cleaning,
    e = w.shifts.清潔員;
  if (cover) assert.equal(toggleReserve(w, "清潔員"), "");
  let exposed = 0,
    peak = 0,
    first = 0,
    reload;
  for (let i = 1; i <= 1200; i++) {
    tick(w);
    const ground = Object.values(s.sites).reduce((n, d) => n + d.loose, 0);
    peak = Math.max(peak, ground);
    if (Object.values(s.sites).some((d) => d.loose >= 3)) exposed++;
    if (!first && s.trips) first = i;
    if (cover && !reload && e.reserve.active && s.staff.loose) {
      reload = i;
      const copy = decode(
        JSON.stringify({ world: w, date: "2026-12-30" }),
      ).world;
      assert.deepEqual(copy, w);
    }
  }
  const reserve = e.reserve;
  const regular = paidSince(w, "清潔員");
  const extra = reservePay(w, "清潔員");
  assert.equal(cleaningPayroll(w), 80 + regular + (cover ? 90 : 0) + extra);
  assert.equal(e.worked, s.staff.hours);
  assert.ok((reserve?.worked ?? 0) + s.staff.hours <= 1200);
  assert.deepEqual(
    decode(JSON.stringify({ world: w, date: "2026-12-30" })).world,
    w,
  );
  return {
    first,
    peak,
    exposed,
    created: s.created,
    delivered: s.disposed + s.recycled,
    trips: s.trips,
    processing: price(s),
    payroll: cleaningPayroll(w),
    regular,
    extra,
    covered: reserve?.completed,
    reload,
  };
}
for (const species of Object.keys(catalog)) {
  const w = demo(species);
  while (w.cash < 170 && w.time < 3600) tick(w);
  if (w.cash < 170) {
    rows.push({ species, issue: "資金不足" });
    continue;
  }
  assert.equal(enableCleaning(w), "");
  assert.equal(recruitCleaner(w), "");
  assert.equal(combineStops(w, true), "");
  assert.equal(setShift(w, "清潔員", w.time % 600 < 300 ? "晚班" : "早班"), "");
  rows.push({
    species,
    at: w.time,
    primary: study(w, false),
    reserve: study(w, true),
  });
}
console.log(JSON.stringify(rows, null, 2));
