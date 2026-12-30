import assert from "node:assert/strict";
import { catalog, demo, tick, supply } from "../src/world.ts";
import { recruit, request } from "../src/vet.ts";
import {
  toggleReserve,
  setShift,
  paidSince,
  reservePay,
} from "../src/shifts.ts";
import { decode } from "../src/archive.ts";
const rows = [];
for (const species of Object.keys(catalog)) {
  const w = demo(species);
  while (w.cash < 335 && w.time < 4000) tick(w);
  const start = w.time;
  assert.equal(recruit(w), "", species);
  const shift = w.time % 600 < 300 ? "晚班" : "早班";
  for (const r of ["補給員", "獸醫"]) {
    assert.equal(setShift(w, r, shift), "", species);
    assert.equal(toggleReserve(w, r), "", species);
  }
  const order = supply(w, 50);
  const vet = w.shifts.獸醫,
    store = w.shifts.補給員;
  const before = w.keeper.delivered;
  let accepted = false,
    copy;
  for (let i = 0; i < 1200; i++) {
    if (!accepted) {
      const result = request(w, 1);
      if (copy) assert.equal(request(copy, 1), result);
      accepted = !result;
    }
    tick(w);
    if (i === 46)
      copy = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
    else if (copy) tick(copy);
    if (copy && accepted && w.vet.checks && w.keeper.delivered > before) break;
  }
  assert.deepEqual(copy, w, species);
  assert.ok(accepted && !w.vet.orders.includes(1), species);
  assert.equal(w.vet.checks, 1, species);
  assert.equal(vet.reserve.completed, 1, species);
  assert.ok(w.keeper.delivered > before, species);
  const row = {
    species,
    start,
    order,
    accepted,
    elapsed: w.time - start,
    vet: w.vet.checks,
    deliveries: w.keeper.delivered - before,
  };
  for (const [r, e] of [
    ["獸醫", vet],
    ["補給員", store],
  ]) {
    const b = e.reserve;
    assert.ok(b.worked + e.worked <= row.elapsed);
    row[r] = {
      regular: e.worked,
      reserve: b.worked,
      completed: b.completed,
      pay: paidSince(w, r) + reservePay(w, r),
    };
  }
  rows.push(row);
}
console.log(JSON.stringify(rows, null, 2));
