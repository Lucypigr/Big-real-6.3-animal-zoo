import assert from "node:assert/strict";
import { test } from "node:test";
import { decode } from "../src/archive.ts";
import { alarm, startWatch } from "../src/safety.ts";
import { drill, weatherHold } from "../src/hazards.ts";
import { openLedger, statement } from "../src/finance.ts";
import { layLine, operate } from "../src/transport.ts";
import { edit, tick, fresh, type World } from "../src/world.ts";
import {
  buildCable,
  cableTerms,
  maintainCable,
  dismantleCable,
  switchCable,
  survey,
  duration,
  scenicSpan,
  validCable,
  runCost,
  serviceCost,
  wearLimit,
} from "../src/cable.ts";
import parks from "../src/estate.json" with { type: "json" };
const load = (w: unknown) =>
  decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
function ready() {
  const w = load(parks[0]);
  openLedger(w);
  assert.equal(buildCable(w, 22, 187), "");
  assert.equal(switchCable(w), "");
  return w;
}
function until(w: World, p: () => boolean, n = 500) {
  for (let j = 0; j < n && !p(); j++) tick(w);
  assert.ok(p());
}
function flight() {
  const w = ready();
  until(w, () => w.cable!.line!.elapsed === 19);
  return w;
}
test("non-axis aligned line crosses a pond and multiple elevations, requires a fallback path", () => {
  const w = fresh();
  for (const p of [22, 37, 52, 67, 68, 69, 70])
    assert.equal(edit(w, p, "步道"), "");
  assert.equal(edit(w, 53, "池塘"), "");
  assert.equal(edit(w, 71, "升高"), "");
  assert.equal(edit(w, 71, "步道"), "");
  assert.equal(edit(w, 143, "步道"), "");
  assert.ok(buildCable(w, 22, 37));
  assert.ok(buildCable(w, 22, 143));
  assert.ok(buildCable(w, 22, 53));
  assert.equal(edit(w, 143, "拆除"), "");
  assert.deepEqual(scenicSpan(w), [22, 71]);
  const price = survey(w, 22, 71).cost!;
  const before = w.cash;
  w.cash = price - 1;
  assert.ok(buildCable(w, 22, 71));
  assert.equal(w.cable, undefined);
  w.cash = before;
  assert.equal(buildCable(w, 22, 71), "");
  assert.equal(before - w.cash, price);
  assert.ok(edit(w, 71, "拆除"));
  assert.ok(edit(w, 52, "拆除"));
  assert.ok(validCable(load(w)));
  assert.equal(dismantleCable(w), "");
  assert.equal(edit(w, 71, "拆除"), "");
});

test("FIFO, paid only at destination, replay halfway, cabin swap, ledger", () => {
  const w = ready(),
    l = w.cable!.line!;
  until(w, () => !!l.queue[0].length);
  const g = w.guests.find((g) => g.id === l.queue[0][0].id)!;
  const before = g.budget;
  until(w, () => l.elapsed === 12);
  assert.equal(l.riders[0][0], g.id);
  assert.equal(g.budget, before);
  assert.ok(dismantleCable(w));
  assert.ok(cableTerms(w, 10, 8));
  const clone = load(w);
  for (let j = 12; j < duration(l); j++) {
    tick(w);
    tick(clone);
  }
  assert.deepEqual(w, clone);
  assert.equal(g.p, 187);
  assert.equal(l.side, 1);
  assert.equal(g.budget, before - 6);
  assert.equal(w.cable!.income, 6);
  const report = statement(w)!;
  assert.equal(report.delta("cable"), 6);
  assert.equal(report.delta("transport"), 651 + runCost);
  assert.equal(report.closing, w.cash);
  assert.ok(validCable(load(w)));
});

test("manual halt and emergency recall reverse progress without billing or losing people", () => {
  for (const emergency of [false, true]) {
    const w = flight(),
      l = w.cable!.line!,
      id = l.riders[0][0];
    const g = w.guests.find((g) => g.id === id)!,
      before = g.budget;
    if (emergency) {
      assert.equal(startWatch(w), "");
      assert.equal(alarm(w), "");
      assert.equal(g.goal, 7);
    } else assert.equal(switchCable(w), "");
    assert.equal(l.mode, "折返");
    assert.ok(switchCable(w));
    tick(w);
    assert.equal(l.elapsed, 18);
    load(w);
    until(w, () => l.mode === "停駛");
    assert.equal(g.p, 22);
    assert.equal(g.budget, before);
    assert.equal(w.cable!.income, 0);
    assert.equal(l.riders.flat().length, 0);
    if (emergency) assert.ok(switchCable(w));
    else assert.equal(switchCable(w), "");
    load(w);
  }
});

test("storm recall, no charge, ground service also held, explicit restart after all-clear", () => {
  const w = ready(),
    l = w.cable!.line!;
  drill(w);
  until(w, () => w.time === w.hazards!.current!.start - 1);
  assert.ok(l.riders.flat().length);
  const income = w.cable!.income;
  tick(w);
  assert.ok(weatherHold(w));
  assert.equal(l.mode, "折返");
  load(w);
  until(w, () => l.mode === "風停");
  assert.equal(w.cable!.income, income);
  assert.ok(switchCable(w));
  assert.ok(maintainCable(w));
  until(w, () => !weatherHold(w));
  assert.equal(switchCable(w), "");
  const b = load(parks[0]);
  layLine(b, 22, 187);
  operate(b);
  drill(b);
  until(b, () => weatherHold(b));
  assert.equal(b.transport!.line!.mode, "停駛");
  assert.ok(operate(b));
  load(b);
});

test("one guest can transfer from a road shuttle to the funicular without overlapping reservations", () => {
  const w = load(parks[0]);
  assert.equal(layLine(w, 22, 97), "");
  assert.equal(operate(w), "");
  assert.equal(buildCable(w, 97, 187), "");
  assert.equal(switchCable(w), "");
  const bus = w.transport!.line!,
    l = w.cable!.line!;
  const receipts = new Map<number, number>();
  let id: number | undefined;
  for (let i = 0; i < 1000; i++) {
    tick(w);
    for (const passenger of bus.onboard) {
      const g = w.guests.find((g) => g.id === passenger)!;
      if (g.path.includes(187)) receipts.set(passenger, g.budget);
    }
    assert.ok(validCable(w));
    id = l.riders[0].find((v) => receipts.has(v));
    if (id !== undefined) break;
  }
  assert.ok(id !== undefined);
  const g = w.guests.find((g) => g.id === id)!;
  assert.equal(g.budget, receipts.get(id)! - 4);
  load(w);
  until(w, () => g.p === 187);
  assert.equal(g.budget, receipts.get(id)! - 10);
});

test("maintenance, fare and interval controls, cash shortfall, rebuild and bad-save rejection", () => {
  const w = ready(),
    l = w.cable!.line!;
  until(w, () => l.mode === "待修", 4000);
  assert.equal(l.wear, wearLimit);
  assert.ok(switchCable(w));
  const before = w.cash;
  assert.equal(maintainCable(w), "");
  assert.equal(before - w.cash, serviceCost);
  assert.equal(cableTerms(w, 10, 16), "");
  assert.equal(switchCable(w), "");
  assert.ok(validCable(load(w)));
  const b = ready();
  until(b, () => b.cable!.line!.wait === 1);
  b.cash = 0;
  tick(b);
  assert.equal(b.cable!.line!.mode, "欠費");
  assert.ok(switchCable(b));
  b.cash = runCost;
  assert.equal(switchCable(b), "");
  const air = flight();
  for (const alter of [
    (w: World) => w.cable!.income++,
    (w: World) => (w.cable!.line!.elapsed = 999),
    (w: World) => (w.cable!.line!.stops[1] = 22),
    (w: World) => w.cable!.line!.riders[0].push(w.cable!.line!.riders[0][0]),
    (w: World) => (w.cable!.line!.riders[0][0] = 999999),
  ]) {
    const copy = structuredClone(air);
    alter(copy);
    assert.throws(() => load(copy));
  }
});
