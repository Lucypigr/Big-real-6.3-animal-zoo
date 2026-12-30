import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, demo, edit, tick, type World } from "../src/world.ts";
import { alarm, startWatch } from "../src/safety.ts";
import { decode } from "../src/archive.ts";
import { statement } from "../src/finance.ts";
import { drill, weatherHold } from "../src/hazards.ts";
import {
  boatPlan,
  pavilionPlan,
  pavilionCost,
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

test("候船廊費用與地塊獨立，原碼頭無需轉檔，拆廊及拆碼頭歸還用地", () => {
  const base = load(boatPlan(pond(), 22, 21, 19).world!);
  assert.ok(pavilionPlan(base, 21).error);
  assert.ok(pavilionPlan(base, 24).error);
  const poor = structuredClone(base);
  poor.cash = 59;
  assert.ok(pavilionPlan(poor, 23).error);
  const w = load(pavilionPlan(base, 23).world!);
  assert.equal(w.cash, base.cash - pavilionCost);
  assert.equal(base.land[23].wingOf, undefined);
  assert.equal(w.land[23].wingOf, 22);
  assert.ok(edit(w, 23, "升高"));
  assert.ok(pavilionPlan(w, 23).error);
  const bad = structuredClone(w);
  delete bad.land[23].wingOf;
  assert.throws(() => load(bad));
  const restored = load(pavilionPlan(w).world!);
  assert.equal(restored.land[23].wingOf, undefined);
  assert.equal(restored.cash, w.cash);
  const removed = load(boatPlan(w, 22, 21, 19, true).world!);
  assert.equal(removed.land[23].wingOf, undefined);
  assert.equal(edit(removed, 23, "步道"), "");
});
test("候船旅客進入廊下、排隊讀檔與召回，正常登船保存起點並於返港結帳", () => {
  const w = load(pavilionPlan(boatPlan(pond(), 22, 21, 19).world!, 23).world!);
  assert.equal(dispatchBoat(w), "");
  assert.ok(pavilionPlan(w).error);
  until(w, () =>
    w.boat!.line!.queue.some(
      (r) => w.guests.find((g) => g.id === r.id)!.walk!.x > 1.8,
    ),
  );
  const copy = load(w);
  assert.equal(dispatchBoat(copy), "");
  assert.equal(load(copy).boat!.income, 0);
  until(w, () => w.boat!.line!.elapsed === 2);
  const cruise = load(w);
  assert.ok(cruise.boat!.line!.embark![0][0] > 1.5);
  const bad = structuredClone(cruise);
  bad.boat!.line!.embark![0][0] = 900;
  assert.throws(() => load(bad));
  const first = cruise.boat!.line!.riders.slice();
  until(cruise, () => cruise.boat!.income > 0);
  assert.equal(cruise.boat!.income, first.length * 8);
  const second = load(cruise).boat!.line!;
  assert.equal(second.elapsed, 1);
  assert.equal(second.embark!.length, second.riders.length);
  assert.ok(second.riders.every((id) => !first.includes(id)));
  dispatchBoat(cruise);
  until(cruise, () => cruise.boat!.line!.mode === "停航");
  assert.equal(load(cruise).boat!.line!.embark, undefined);
});

import { layLine, addBay, removeLine } from "../src/transport.ts";
test("接駁與觀光船共用步道，各有獨立候客地，任一方拆除不影響另一方", () => {
  const w = fresh();
  for (const p of [22, 37, 52, 67]) assert.equal(edit(w, p, "步道"), "");
  for (const p of [66, 65, 64]) assert.equal(edit(w, p, "池塘"), "");
  assert.equal(layLine(w, 22, 67), "");
  assert.equal(addBay(w, 67, 68), "");
  const dock = boatPlan(w, 67, 66, 64).world!;
  assert.ok(pavilionPlan(dock, 68).error);
  const joint = load(pavilionPlan(dock, 82).world!);
  const road = load(boatPlan(joint, 67, 66, 64, true).world!);
  assert.equal(road.land[68].wingOf, 67);
  assert.equal(road.land[82].wingOf, undefined);
  assert.equal(removeLine(joint), "");
  const ferry = load(joint);
  assert.equal(ferry.land[68].wingOf, undefined);
  assert.equal(ferry.land[82].wingOf, 67);
});
