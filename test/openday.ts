import { test } from "node:test";
import assert from "node:assert/strict";
import { invite, endDay, inSession } from "../src/openDay.ts";
import { demo, tick, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { openLedger, statement } from "../src/finance.ts";
import maps from "../src/estate.json" with { type: "json" };
const copy = (world: unknown) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
test("限額不逐客、提前結束留在園內和重啟", () => {
  const w = copy(maps[0]);
  openLedger(w);
  const n = w.guests.length;
  assert.ok(n > 12);
  const cash = w.cash;
  assert.ok(invite(w, 11));
  assert.equal(invite(w, 12), "");
  assert.ok(invite(w, 48));
  assert.equal(cash - w.cash, 90);
  assert.equal(w.guests.length, n);
  for (let i = 0; i < 4; i++) tick(w);
  assert.equal(w.openDay!.full, 1);
  assert.equal(w.openDay!.accepted, 0);
  const guests = structuredClone(w.guests);
  endDay(w);
  assert.deepEqual(w.guests, guests);
  assert.deepEqual(copy(w), w);
  assert.equal(invite(w, 120), "");
  assert.equal(statement(w)?.closing, w.cash);
});
test("全時段團客購票、觀景容量、排隊離場、存讀", () => {
  let w = copy(maps[0]);
  w.parties = true;
  w.pricing.fee = 25;
  const tickets = w.tickets,
    views = w.views;
  assert.equal(invite(w, 200), "");
  for (let i = 0; i < 600; i++) {
    tick(w);
    if (i % 91 === 0) w = copy(w);
  }
  assert.ok(!inSession(w));
  assert.ok(w.views > views);
  const e = w.openDay!;
  assert.equal(e.sales, w.tickets - tickets);
  assert.equal(e.sales, e.accepted * 25);
  assert.ok(e.accepted > 0 && e.unavailable > 0);
  assert.equal(e.accepted + e.unavailable + e.full + e.denied, 299);
  const last = structuredClone(e);
  w.open = false;
  for (let i = 0; i < 1800; i++) tick(w);
  assert.equal(w.guests.length, 0);
  assert.deepEqual(copy(w).openDay, last);
});
test("票價勸退、閉園不售票、異常報表拒收", () => {
  const w = demo();
  w.pricing.fee = 55;
  w.open = false;
  assert.ok(invite(w, 48));
  w.open = true;
  assert.equal(invite(w, 48), "");
  for (let i = 0; i < 40; i++) tick(w);
  assert.ok(w.openDay!.denied > 0);
  w.open = false;
  const e = structuredClone(w.openDay);
  for (let i = 0; i < 60; i++) tick(w);
  assert.deepEqual(copy(w).openDay, e);
  w.openDay!.sales++;
  assert.throws(() => copy(w));
});
