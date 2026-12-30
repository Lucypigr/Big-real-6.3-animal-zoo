import { dayTicks, rollLedger, borrow, openLedger } from "../src/finance.ts";
import { evidence } from "./evidence.mjs";
import { demo, tick } from "../src/world.ts";
import { rigContracts } from "../src/fauna.ts";
import { seniorAt } from "../src/growth.ts";
import { buySupplement } from "../src/lifetime.ts";
import { decode } from "../src/archive.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const rows = [];
const copy = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
for (const { species, family } of rigContracts.values()) {
  const w = demo(species, false, true);
  const start = seniorAt(w.animals[0]);
  if (w.finance)
    for (w.time = 0; w.time < start; w.time += dayTicks) rollLedger(w);
  w.time = start;
  for (const a of w.animals) {
    a.hunger = 60;
    a.energy = 52;
  }
  openLedger(w);
  const loan = w.cash < 40;
  if (loan) {
    assert.match(buySupplement(w), /不足/);
    assert.equal(borrow(w, 600), "");
  }
  assert.equal(buySupplement(w), "");
  assert.equal(w.finance.totals.care, 40);
  const control = copy(w);
  control.life.supplement.enabled = false;
  let ticks = 0;
  while (w.life.supplement.left === 5 && ticks < 600) {
    tick(w);
    tick(control);
    ticks++;
  }
  const v = copy(w);
  const diners = v.animals.filter(
    (a) => a.journal?.at(-1)?.kind === "高齡加餐",
  );
  assert.ok(diners.length, species);
  assert.equal(diners.length, 5 - v.life.supplement.left);
  for (const a of diners) {
    assert.equal(a.action, "進食");
    assert.equal(a.journal.at(-2).kind, "進食");
    assert.equal(
      a.energy,
      control.animals.find((b) => b.id === a.id).energy + 20,
    );
  }
  assert.equal(control.life.supplement.left, 5);
  rows.push({ species, family, loan, ticks, diners: diners.length });
}
console.log(
  rows.length,
  new Set(rows.map((r) => r.family)).size,
  rows.reduce((n, r) => n + r.diners, 0),
);
fs.writeFileSync(evidence("supplement"), JSON.stringify(rows) + "\n");
