import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, edit, type World } from "../src/world.ts";
import { alarm, startWatch } from "../src/safety.ts";
import { decode } from "../src/archive.ts";
import { drill, weatherHold } from "../src/hazards.ts";
import { statement } from "../src/finance.ts";
import { buildCable } from "../src/cable.ts";
import {
  dispatch,
  groundPlan,
  terms,
  repair,
  wearLimit,
  height,
  validBalloon,
  repairCost,
} from "../src/balloon.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function ready() {
  const before = demo(),
    q = groundPlan(before, 21, 22);
  assert.ok(q.world, q.error);
  const w = load(q.world);
  assert.equal(w.cash, before.cash - 360);
  assert.equal(dispatch(w), "");
  return w;
}
function until(w: World, f: () => boolean, n = 2000) {
  while (!f() && n-- > 0) tick(w);
  assert.ok(f(), JSON.stringify([w.time, w.balloon]));
}
test("候乘、在空存讀、落地收費與帳本，票價保留茶費", () => {
  const w = ready(),
    l = w.balloon!.line!;
  until(w, () => !!l.queue.length);
  assert.ok(terms(w, 8));
  assert.ok(edit(w, l.site, "拆除") && edit(w, l.stop, "拆除"));
  const id = l.queue[0].id,
    g = w.guests.find((g) => g.id === id)!,
    budget = g.budget;
  until(w, () => l.elapsed === 44);
  assert.equal(height(l.elapsed), 9);
  assert.ok(l.riders.includes(id));
  assert.equal(g.budget, budget);
  const copy = load(w);
  for (let i = 0; i < 60; i++) {
    tick(w);
    tick(copy);
  }
  assert.deepEqual(w, copy);
  assert.equal(g.budget, budget - 12);
  assert.equal(statement(w)!.delta("cable"), w.balloon!.income);
  assert.equal(statement(w)!.closing, w.cash);
  assert.ok(validBalloon(w));
});
test("召回、撤離和風停保留原旅客，未完成不計票，解除後再開", () => {
  for (const event of ["手動", "安全", "風暴"]) {
    const w = ready(),
      l = w.balloon!.line!;
    if (event === "風暴") drill(w);
    until(w, () => l.elapsed === 21);
    const g = w.guests.find((g) => g.id === l.riders[0])!,
      budget = g.budget;
    if (event === "安全") {
      assert.equal(startWatch(w), "");
      assert.equal(alarm(w), "");
      assert.equal(g.phase, 2);
    } else if (event === "風暴") until(w, () => weatherHold(w));
    else assert.equal(dispatch(w), "");
    assert.equal(l.mode, "回收");
    assert.ok(dispatch(w));
    load(w);
    until(w, () => !l.riders.length);
    assert.equal(w.balloon!.income, 0);
    assert.equal(g.budget, budget);
    assert.equal(g.p, 22);
    if (event === "風暴") {
      assert.ok(dispatch(w));
      until(w, () => !weatherHold(w));
      assert.equal(dispatch(w), "");
    }
    load(w);
  }
});
test("耗損停航、維修後復飛與拆除，阻止透支、重複登記及偽造存檔", () => {
  const w = ready(),
    l = w.balloon!.line!;
  until(w, () => l.elapsed === 6);
  for (const mutate of [
    (m: World) => m.balloon!.income++,
    (m: World) => m.balloon!.line!.riders.push(l.riders[0]),
    (m: World) => (m.balloon!.line!.site = 49),
    (m: World) => (m.balloon!.line!.elapsed = 600),
  ]) {
    const m = structuredClone(w);
    mutate(m);
    assert.throws(() => load(m));
  }
  until(w, () => l.mode === "待修", 3500);
  assert.equal(l.wear, wearLimit);
  assert.ok(dispatch(w));
  const before = w.cash;
  assert.equal(repair(w), "");
  assert.equal(w.cash, before - repairCost);
  assert.equal(terms(w, 16), "");
  assert.equal(dispatch(w), "");
  assert.ok(groundPlan(w, 21, 22, true).error);
  assert.equal(dispatch(w), "");
  const q = groundPlan(w, 21, 22, true);
  assert.ok(q.world, q.error);
  const end = load(q.world);
  assert.equal(end.land[21].type, "草地");
  assert.equal(end.balloon!.income, w.balloon!.income);
  assert.ok(groundPlan(end, 21, 37).error);
  assert.ok(buildCable(w, 22, 50));
  const poor = ready();
  until(poor, () => !!poor.balloon!.line!.queue.length);
  poor.cash = 0;
  poor.open = false;
  until(poor, () => poor.balloon!.line!.mode === "欠費", 30);
  assert.ok(dispatch(poor));
});
