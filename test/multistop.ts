import assert from "node:assert/strict";
import { test } from "node:test";
import estate from "../src/estate.json" with { type: "json" };
import { decode } from "../src/archive.ts";
import { edit, fresh, tick, type World } from "../src/world.ts";
import { drive } from "../src/drive.ts";
import { alarm, startWatch } from "../src/safety.ts";
import {
  layStops,
  layLine,
  setTerms,
  operate,
  maintain,
  adjustStop,
  serviceLimit,
} from "../src/transport.ts";
import { stationAt, planLine } from "../src/multistop.ts";
const load = (world: unknown) =>
  decode(JSON.stringify({ date: "2026-12-30", world })).world;
function park() {
  const w = load(estate[0]);
  assert.equal(layStops(w, [22, 82, 127, 187]), "");
  assert.equal(setTerms(w, 4, 6), "");
  assert.equal(operate(w), "");
  return w;
}
function until(w: World, goal: () => boolean, n = 1200) {
  for (let i = 0; i < n && !goal(); i++) tick(w);
  assert.ok(goal());
}
function middle() {
  const w = park(),
    l = w.transport!.line!;
  until(w, () => l.mode === "停靠" && l.at === 24 && !!l.onboard.length);
  return w;
}
test("彎道依序鋪設，無路、重站、過近、回頭與預算不足不施工", () => {
  const w = fresh();
  for (const p of [22, 37, 38, 39, 54, 69])
    assert.equal(edit(w, p, "步道"), "");
  const cells = [22, 37, 38, 39, 54, 69];
  const stops = [22, 39, 69];
  const before = structuredClone(w);
  for (const bad of [
    [22, 37, 39],
    [22, 39, 22],
    [22, 39, 37],
    [22, 39, 70],
    [22, 69],
  ])
    assert.ok(layStops(w, bad));
  assert.deepEqual(w, before);
  const r = planLine(w, stops);
  assert.deepEqual(r.track, cells);
  const poor = structuredClone(w);
  poor.cash = r.cost! - 1;
  assert.ok(layStops(poor, stops));
  assert.equal(poor.transport, undefined);
  assert.equal(layStops(w, stops), "");
  assert.equal(w.cash, before.cash - r.cost!);
  assert.ok(edit(w, 38, "拆除"));
  assert.ok(adjustStop(w, 39));
  assert.deepEqual(load(w).transport, w.transport);
});
test("八景園真實旅客續乘不重收、在中途站下車和上車，反向合乘與存檔一致", () => {
  const w = middle(),
    t = w.transport!,
    l = t.line!;
  assert.equal(stationAt(l), "1");
  assert.equal(t.income, 0);
  const first = w.guests.find((g) => g.id === l.onboard[0])!;
  assert.equal(first.p, 82);
  const money = first.budget;
  const saved = load(w);
  until(w, () => t.completed === 1);
  assert.equal(first.p, 127);
  assert.equal(first.budget, money - 4);
  assert.equal(t.income, 4);
  assert.equal(t.boarded, 1);
  until(w, () => l.onboard.length === 2 && l.direction === -1);
  assert.equal(l.at, 24);
  assert.ok(
    l.onboard.every((id) => w.guests.find((g) => g.id === id)!.p === 82),
  );
  until(w, () => t.completed === 3);
  assert.equal(t.income, 12);
  assert.equal(t.boarded, 3);
  until(saved, () => saved.time === w.time);
  assert.deepEqual(saved, w);
});
test("中途站無其他待客仍能手動放行，停止營運、風險撤離與欠款皆保留未完成客的預算", () => {
  for (const event of ["放行", "停駛", "警報", "欠費"]) {
    const w = middle(),
      l = w.transport!.line!,
      r = w.guests.find((g) => g.id === l.onboard[0])!;
    const money = r.budget;
    assert.equal(drive(w, "接駁", "手動"), "");
    for (let i = 0; i < 9; i++) tick(w);
    assert.equal(l.mode, "停靠");
    assert.equal(r.p, 82);
    assert.equal(r.t, 0);
    assert.ok(adjustStop(w, 82));
    assert.equal(drive(w, "接駁", "放行"), "");
    load(w);
    if (event === "放行") {
      tick(w);
      assert.equal(l.mode, "行駛");
      assert.equal(l.onboard[0], r.id);
      continue;
    }
    if (event === "警報") {
      assert.equal(startWatch(w), "");
      assert.equal(alarm(w), "");
      assert.equal(l.mode, "停駛");
    } else if (event === "停駛") {
      assert.equal(operate(w), "");
      tick(w);
      assert.ok(r.t > 0);
      load(w);
    } else {
      w.cash = 0;
      w.open = false;
      tick(w);
      assert.equal(l.mode, "欠費");
      assert.ok(operate(w));
      w.cash = 300;
      assert.equal(operate(w), "");
    }
    assert.equal(l.onboard.length, 0);
    assert.ok(l.queue.every((q) => q.length === 0));
    assert.equal(r.budget, money);
    assert.equal(w.transport!.income, 0);
  }
});
test("兩站舊檔可原路增減站，當站欠修須保養，偽造站位及重複乘客拒讀", () => {
  const w = load(estate[0]);
  assert.equal(layLine(w, 22, 187), "");
  const old = load(w);
  assert.equal(old.transport!.line!.stops, undefined);
  const initial = old.cash;
  assert.equal(adjustStop(old, 82), "");
  assert.equal(adjustStop(old, 127), "");
  assert.ok(adjustStop(old, 97));
  assert.equal(old.cash, initial - 84);
  assert.deepEqual(load(old).transport!.line!.stops, [22, 82, 127, 187]);
  assert.equal(adjustStop(old, 82), "");
  assert.equal(adjustStop(old, 127), "");
  assert.equal(load(old).transport!.line!.stops, undefined);
  const b = middle();
  for (const change of [
    { stops: [22, 97, 97, 187] },
    { stops: [22, 127, 187] },
    { onboard: [...b.transport!.line!.onboard, ...b.transport!.line!.onboard] },
  ]) {
    const bad = structuredClone(b);
    Object.assign(bad.transport!.line!, change);
    assert.throws(() => load(bad));
  }
  until(b, () => b.transport!.line!.mode === "待修");
  const m = load(b),
    l = m.transport!.line!;
  assert.equal(l.wear, serviceLimit);
  assert.ok(operate(m));
  assert.equal(maintain(m), "");
  assert.equal(operate(m), "");
  const count = m.transport!.completed;
  until(m, () => m.transport!.completed > count);
  load(m);
});
