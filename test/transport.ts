import assert from "node:assert/strict";
import { test } from "node:test";
import { decode } from "../src/archive.ts";
import { edit, tick, type World } from "../src/world.ts";
import { alarm, startWatch } from "../src/safety.ts";
import { slowTransit } from "../src/climate.ts";
import {
  capacity,
  dispatchFee,
  layLine,
  longest,
  maintain,
  operate,
  removeLine,
  serviceFee,
  serviceLimit,
  setTerms,
  validTransport,
} from "../src/transport.ts";
import estate from "../src/estate.json" with { type: "json" };

function load(w: unknown) {
  return decode(JSON.stringify({ world: w, date: "2026-12-29" })).world;
}
function advance(w: World, until: () => boolean, n = 500) {
  for (let i = 0; i < n && !until(); i++) tick(w);
  assert.ok(until());
}
function ready() {
  const w = load(estate[0]);
  assert.equal(layLine(w, 187, 22), "");
  assert.equal(operate(w), "");
  return w;
}
function riding() {
  const w = ready(),
    l = w.transport!.line!;
  advance(w, () => l.onboard.length > 0 && l.at === 14);
  return w;
}

test("old park, connected road, quote, editing and budget protection", () => {
  const w = load(estate[0]),
    initial = w.cash;
  assert.equal(w.transport, undefined);
  assert.deepEqual(
    longest(w),
    Array.from({ length: 12 }, (_, i) => 22 + i * 15),
  );
  for (const dest of [22, 37, 7, 41, 202]) assert.ok(layLine(w, 22, dest));
  assert.equal(w.cash, initial);
  w.cash = 443;
  assert.ok(layLine(w, 22, 187));
  assert.equal(w.transport, undefined);
  w.cash = initial;
  assert.equal(layLine(w, 22, 187), "");
  assert.equal(initial - w.cash, 444);
  assert.ok(layLine(w, 22, 187));
  assert.ok(edit(w, 97, "拆除"));
  assert.ok(setTerms(w, 0, 12));
  assert.equal(setTerms(w, 8, 6), "");
  assert.equal(operate(w), "");
  assert.ok(setTerms(w, 4, 24));
  assert.ok(removeLine(w));
  assert.ok(maintain(w));
  load(w);
});

test("actual visitors queue, board FIFO, pay on delivery, save and resume both directions", () => {
  const w = ready(),
    l = w.transport!.line!;
  advance(w, () => !!l.queue[0].length);
  const id = l.queue[0][0].id;
  const rider = w.guests.find((g) => g.id === id)!;
  const before = rider.budget;
  assert.equal(rider.p, 22);
  load(w);
  advance(w, () => l.onboard.length > 0);
  assert.equal(l.onboard[0], id);
  assert.equal(w.transport!.income, 0);
  assert.equal(rider.budget, before);
  advance(w, () => l.at === 14);
  assert.equal(rider.p, 52);
  assert.equal(rider.t, 2 / 6);
  const copy = load(w);
  for (let i = 0; i < 52; i++) {
    tick(w);
    tick(copy);
  }
  assert.deepEqual(copy, w);
  assert.equal(rider.p, 187);
  assert.equal(rider.budget, before - 4);
  assert.equal(w.transport!.income, 4);
  advance(
    w,
    () => l.direction === -1 && l.at % 6 === 3 && !!l.onboard.length,
    2400,
  );
  assert.ok(validTransport(load(w)));
});

test("suspension midsegment frees all passengers without a fare, forced evacuation blocks restart", () => {
  const w = riding(),
    l = w.transport!.line!,
    g = w.guests.find((g) => g.id === l.onboard[0])!;
  const before = structuredClone(g);
  assert.equal(operate(w), "");
  assert.equal(l.onboard.length, 0);
  assert.deepEqual(g, before);
  tick(w);
  assert.ok(g.t > before.t);
  assert.equal(w.transport!.income, 0);
  assert.equal(operate(w), "");
  tick(w);
  assert.equal(l.at, 15);
  assert.equal(w.transport!.departures, 1);
  const e = riding();
  assert.equal(startWatch(e), "");
  assert.equal(alarm(e), "");
  assert.equal(e.transport!.line!.mode, "停駛");
  assert.equal(e.transport!.line!.onboard.length, 0);
  assert.ok(operate(e));
  load(e);
});

test("weather holds vehicle and rider for a tick, exhausted cash cancels dispatch", () => {
  const w = riding(),
    l = w.transport!.line!;
  w.climate = { version: 1, region: 5, seed: 0 };
  const hold = w.time + 4 - (w.time % 4);
  while (!slowTransit(w, hold) && w.climate.seed < 5000) w.climate.seed++;
  assert.ok(slowTransit(w, hold));
  while (w.time < hold - 1) tick(w);
  const p = l.at,
    ids = l.onboard.slice();
  tick(w);
  assert.equal(l.at, p);
  assert.deepEqual(l.onboard, ids);
  assert.ok(validTransport(load(w)));
  tick(w);
  assert.equal(l.at, p + 1);
  const a = ready(),
    line = a.transport!.line!;
  advance(a, () => line.wait === 1 && !!line.queue[0].length);
  a.cash = 0;
  tick(a);
  assert.equal(line.mode, "欠費");
  assert.equal(line.queue.flat().length, 0);
  assert.ok(operate(a));
  a.cash = dispatchFee;
  assert.equal(operate(a), "");
});

test("24 trips trigger maintenance, resume, dismantle without refund, accounting preserved", () => {
  const w = ready(),
    t = w.transport!,
    l = t.line!;
  advance(
    w,
    () => {
      assert.ok(l.onboard.length <= capacity && validTransport(w));
      return l.mode === "待修";
    },
    3500,
  );
  assert.equal(t.departures, serviceLimit);
  assert.equal(t.boarded, t.completed);
  assert.equal(t.income, 4 * t.completed);
  assert.equal(t.costs, 444 + dispatchFee * t.departures);
  assert.ok(operate(w));
  const before = w.cash;
  assert.equal(maintain(w), "");
  assert.equal(before - w.cash, serviceFee);
  assert.equal(operate(w), "");
  advance(w, () => l.wear === 1);
  assert.equal(operate(w), "");
  assert.equal(removeLine(w), "");
  assert.equal(load(w).transport!.income, t.income);
});

test("tampering with track, money, progress or passenger manifest fails closed", () => {
  const w = riding();
  for (const field of [
    "track",
    "income",
    "at",
    "duplicate",
    "missing",
    "path",
  ]) {
    const copy = structuredClone(w),
      l = copy.transport!.line!;
    if (field === "track") l.track[1]++;
    if (field === "income") copy.transport!.income += 4;
    if (field === "at") l.at++;
    if (field === "duplicate") l.onboard.push(l.onboard[0]);
    if (field === "missing") l.onboard[0] = 0;
    if (field === "path")
      copy.guests.find((g) => g.id === l.onboard[0])!.path.shift();
    assert.throws(() => load(copy), field);
  }
});

test("two real guests keep FIFO at B and higher prices divert short trips to walking", () => {
  const w = load(estate[0]);
  assert.equal(layLine(w, 22, 97), "");
  const expensive = load(w);
  assert.equal(setTerms(expensive, 12, 12), "");
  assert.equal(operate(expensive), "");
  assert.equal(operate(w), "");
  const line = w.transport!.line!;
  let checked = false;
  for (let i = 0; i < 450; i++) {
    const manifest = line.wait === 1 ? line.queue[1].map((q) => q.id) : [];
    tick(w);
    tick(expensive);
    if (manifest.length >= 2) {
      assert.deepEqual(line.onboard, manifest);
      assert.equal(line.direction, -1);
      load(w);
      checked = true;
    }
  }
  assert.ok(checked);
  assert.ok(w.transport!.completed > expensive.transport!.completed);
  assert.equal(
    expensive.transport!.income,
    expensive.transport!.completed * 12,
  );
});
