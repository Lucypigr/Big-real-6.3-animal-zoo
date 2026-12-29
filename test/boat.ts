import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, edit, tick, type World } from "../src/world.ts";
import { alarm, startWatch } from "../src/safety.ts";
import { decode } from "../src/archive.ts";
import { statement } from "../src/finance.ts";
import { drill, weatherHold } from "../src/hazards.ts";
import {
  boatPlan,
  dispatchBoat,
  repairBoat,
  sailingWait,
  boatFare,
  progress,
  duration,
  wearLimit,
  repairCost,
} from "../src/boat.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function pond() {
  const w = demo();
  for (const i of [21, 20, 19, 34, 33]) assert.equal(edit(w, i, "池塘"), "");
  return w;
}
function ready() {
  const base = pond(),
    q = boatPlan(base, 22, 21, 33);
  assert.ok(q.world, q.error);
  const w = load(q.world);
  assert.equal(w.cash, base.cash - 360);
  assert.equal(dispatchBoat(w), "");
  return w;
}
function until(w: World, f: () => boolean, n = 2400) {
  while (!f() && n-- > 0) tick(w);
  assert.ok(f(), JSON.stringify([w.time, w.boat]));
}
test("連通同高水路、碼頭與步道保護，失敗不扣款，擴水後同線返航", () => {
  const w = pond();
  for (const [a, b, c] of [
    [7, 21, 33],
    [22, 20, 33],
    [22, 21, 20],
    [22, 21, 34 + 45],
  ])
    assert.ok(boatPlan(w, a, b, c).error);
  assert.equal(edit(w, 20, "拆除"), "");
  assert.equal(edit(w, 20, "升高"), "");
  assert.equal(edit(w, 20, "池塘"), "");
  const cash = w.cash;
  assert.ok(boatPlan(w, 22, 21, 33).error);
  assert.equal(w.cash, cash);
  const v = ready();
  for (const i of [22, 21, 20, 19, 34, 33]) assert.ok(edit(v, i, "拆除"));
  assert.equal(edit(v, 35, "池塘"), "");
  assert.deepEqual(load(v).boat!.line!.path, [21, 20, 19, 34, 33]);
});
test("候船、航行存讀、正常返港才收船票，遊客接續步行，財報對帳", () => {
  const w = ready(),
    l = w.boat!.line!;
  until(w, () => !!l.queue.length);
  const id = l.queue[0].id,
    g = w.guests.find((g) => g.id === id)!,
    budget = g.budget;
  assert.ok(boatFare(w, 4));
  until(w, () => l.elapsed === duration(l) / 2);
  assert.equal(progress(l, l.elapsed), 4);
  assert.equal(g.budget, budget);
  const copy = load(w);
  while (!w.boat!.income) {
    tick(w);
    tick(copy);
  }
  assert.deepEqual(w, copy);
  assert.equal(g.budget, budget - 8);
  assert.equal(statement(w)!.delta("fares"), w.boat!.income);
  assert.equal(statement(w)!.closing, w.cash);
  until(w, () => g.p !== l.stop, 100);
});
test("臨時停航、風災、撤離循原路返港，未完成不收費", () => {
  for (const event of ["手動", "警報", "風暴"]) {
    const w = ready(),
      l = w.boat!.line!;
    if (event === "風暴") drill(w);
    until(w, () => l.elapsed === 23);
    const g = w.guests.find((g) => g.id === l.riders[0])!,
      budget = g.budget,
      s = progress(l, l.elapsed);
    if (event === "警報") {
      assert.equal(startWatch(w), "");
      assert.equal(alarm(w), "");
      assert.equal(g.phase, 2);
    } else if (event === "風暴") until(w, () => weatherHold(w));
    else assert.equal(dispatchBoat(w), "");
    if (event !== "風暴") assert.equal(progress(l, l.elapsed), s);
    assert.equal(l.mode, "召回");
    assert.ok(dispatchBoat(w));
    load(w);
    until(w, () => !l.riders.length);
    assert.equal(w.boat!.income, 0);
    assert.equal(g.budget, budget);
    assert.equal(g.p, 22);
    load(w);
  }
});
test("磨耗、修復、拆除與欠費，拒絕偽造航道和重複乘客", () => {
  const w = ready(),
    l = w.boat!.line!;
  until(w, () => l.elapsed === 12);
  for (const mutate of [
    (v: World) => v.boat!.income++,
    (v: World) => v.boat!.line!.path.splice(1, 1),
    (v: World) => v.boat!.line!.riders.push(l.riders[0]),
    (v: World) => (v.boat!.line!.elapsed = 999),
  ]) {
    const bad = structuredClone(w);
    mutate(bad);
    assert.throws(() => load(bad));
  }
  until(w, () => l.mode === "待修", 4000);
  assert.equal(l.wear, wearLimit);
  assert.ok(dispatchBoat(w));
  const before = w.cash;
  assert.equal(repairBoat(w), "");
  assert.equal(w.cash, before - repairCost);
  assert.equal(boatFare(w, 12), "");
  assert.equal(dispatchBoat(w), "");
  assert.ok(boatPlan(w, 22, 21, 33, true).error);
  assert.equal(dispatchBoat(w), "");
  const q = boatPlan(w, 22, 21, 33, true);
  assert.ok(q.world, q.error);
  const v = load(q.world);
  assert.equal(v.land[21].type, "池塘");
  assert.equal(v.boat!.income, w.boat!.income);
  assert.equal(edit(v, 20, "拆除"), "");
  const poor = ready();
  until(poor, () => !!poor.boat!.line!.queue.length);
  poor.cash = 0;
  poor.open = false;
  until(poor, () => poor.boat!.line!.mode === "欠費", 30);
  assert.ok(dispatchBoat(poor));
});

test("可調班次候客，首位排隊計時與存讀", () => {
  const q = boatPlan(pond(), 22, 21, 19);
  assert.ok(q.world);
  assert.ok(sailingWait(q.world, 50));
  assert.equal(sailingWait(q.world, 60), "");
  const w = load(q.world),
    l = w.boat!.line!;
  assert.equal(dispatchBoat(w), "");
  until(w, () => !!l.queue.length);
  const start = w.time;
  assert.ok(sailingWait(w, 20));
  until(w, () => !!l.riders.length);
  assert.equal(w.time - start, 60);
});
