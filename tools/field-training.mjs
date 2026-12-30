import { borrow } from "../src/finance.ts";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { catalog, demo, tick } from "../src/world.ts";
import { enableCleaning, recruitCleaner } from "../src/cleaning.ts";
import { enrollField, setShift, toggleReserve } from "../src/shifts.ts";
import { decode } from "../src/archive.ts";
import { evidence } from "./evidence.mjs";

const reload = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const results = [];
for (const species of Object.keys(catalog)) {
  const w = demo(species),
    role = "清潔員";
  enableCleaning(w);
  const loan = w.cash < 250;
  if (loan) assert.equal(borrow(w, 600), "", species);
  recruitCleaner(w);
  assert.equal(setShift(w, role, "晚班"), "", species);
  assert.equal(toggleReserve(w, role), "", species);
  const initial = w.cash;
  assert.equal(enrollField(w, role, true), "", species);
  assert.equal(w.cash, initial - 80);
  const e = w.shifts[role],
    b = e.reserve;
  for (let i = 0; i < 150; i++) tick(w);
  const mid = reload(w);
  for (let i = 150; i < 900; i++) {
    tick(mid);
    tick(w);
  }
  assert.deepEqual(mid, w, species);
  assert.deepEqual(reload(w), w, species);
  assert.equal(e.training, undefined);
  assert.equal(!!b.completed, !!b.training.taskAt);
  assert.equal(e.worked + b.worked <= 900, true);
  results.push({
    species,
    loan,
    worked: b.worked,
    first: b.training.taskAt ?? null,
    completed: b.completed,
    trips: w.cleaning.trips,
  });
}
const qualified = results.filter((r) => r.first && r.worked >= 100).length;
console.log(
  results.length,
  qualified,
  "pending",
  results.filter((r) => !r.first).map((r) => r.species),
);
writeFileSync(
  evidence("field-training"),
  JSON.stringify({ ticks: 900, reloaded: 150, qualified, results }, null, 2) +
    "\n",
);
