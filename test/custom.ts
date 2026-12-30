import { test } from "node:test";
import assert from "node:assert/strict";
import { exchange, unpack } from "../src/exchange.ts";
import { decode } from "../src/archive.ts";
import { tasks, validExpedition } from "../src/expedition.ts";
import { replay } from "../src/regions.ts";
import { expand, phases } from "../src/blueprint.ts";
import { demo, tick, hire, type World } from "../src/world.ts";
import type { Challenge } from "../src/customChallenge.ts";
const source = demo();
const share = (custom: Challenge, stage = 0) =>
  exchange(source, "自訂任務", "園長", {
    region: 0,
    seed: 2026,
    stage,
    custom,
  });
function restore(w: World) {
  return decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
}
function build(w: World) {
  const r = expand(w, 0, false, phases);
  assert.ok(r.world, r.error);
  hire(r.world, true);
  r.world.open = true;
  return r.world;
}
test("三個目標同時結算，實際開園後可分享、讀檔與保留個人最佳", () => {
  const spec: Challenge = {
    seconds: 160,
    goals: [
      ["完成觀賞", 4],
      ["最低健康", 85],
      ["茶屋營收", 12],
    ],
  };
  const raw = share(spec);
  const { world, info } = unpack(raw);
  assert.match(info, /茶屋營收 12/);
  assert.equal(tasks(world)[1][1], 0);
  const w = build(world);
  for (let i = 0; i < 1600 && !w.expedition!.result; i++) tick(w);
  assert.equal(w.expedition?.result, "過關");
  assert.ok(tasks(w).every(([, v, n]) => v >= n));
  const score = w.expedition!.score!;
  assert.deepEqual(restore(w), w);
  assert.deepEqual(unpack(exchange(w, "成果", "園長")).world, w);
  for (let i = 0; i < 50; i++) tick(w);
  assert.equal(w.expedition?.score, score);
  const r = replay(w);
  assert.equal(r.expedition?.best, score);
  assert.equal(r.expedition?.result, undefined);
  assert.deepEqual(r.expedition?.custom, spec);
  assert.equal(unpack(raw).world.expedition?.best, 0);
});
test("自訂時間最後一秒也能過關，逾時重試可恢復", () => {
  const w = unpack(share({ seconds: 30, goals: [["不同物種", 1]] })).world;
  for (let i = 0; i < 290; i++) tick(w);
  const last = build(restore(w));
  for (let i = 0; i < 10; i++) {
    tick(w);
    tick(last);
  }
  assert.equal(last.expedition?.result, "過關");
  assert.equal(w.expedition?.result, "逾時");
  const r = build(replay(restore(w)));
  for (let i = 0; i < 10; i++) tick(r);
  assert.equal(r.expedition?.result, "過關");
});
test("拒絕未知、重複、無目標、錯誤範圍與跨模式混入", () => {
  const good: Challenge = { seconds: 30, goals: [["完成觀賞", 1]] };
  for (const goals of [
    [],
    [["未知", 1]],
    [["最低健康", 101]],
    [["完成觀賞", 0]],
    Array(2).fill(["不同物種", 1]),
    [["茶屋營收", 1.2]],
  ])
    assert.throws(() => share({ ...good, goals } as Challenge));
  for (const seconds of [0, 29, 1251, 1.2])
    assert.throws(() => share({ ...good, seconds }));
  assert.throws(() => share(good, 1));
  const w = unpack(share(good)).world;
  w.expedition!.mode = "生涯";
  assert.equal(validExpedition(w), false);
  assert.throws(() => restore(w));
});

import { begin } from "../src/family.ts";
import { foxDens } from "../src/blueprint.ts";
import { establish, exhibit } from "../src/institute.ts";
import { recruit } from "../src/personnel.ts";
test("自訂任務以現場解說、維護員完修、子代與史前物種實績判定", () => {
  const fresh = (goals: Challenge["goals"]) =>
    unpack(share({ seconds: 1250, goals })).world;
  const finish = (w: World) => {
    assert.equal(w.expedition!.result, undefined);
    for (let i = 0; i < 12500 && !w.expedition!.result; i++) tick(w);
    assert.equal(w.expedition!.result, "過關", JSON.stringify(tasks(w)));
    assert.deepEqual(restore(w), w);
  };
  const w = build(
    fresh([
      ["現場解說", 1],
      ["維護員完修", 1],
    ]),
  );
  assert.equal(recruit(w), "");
  assert.equal(establish(w), "");
  assert.equal(exhibit(w, "錦鯉"), "");
  finish(w);
  const pups = expand(fresh([["園內出生的子代", 1]]), 0, false, foxDens).world!;
  hire(pups, true);
  pups.open = true;
  assert.equal(begin(pups, 1, 2), "");
  assert.equal(begin(pups, 3, 4), "");
  finish(pups);
  const fossil = build(fresh([["史前物種", 1]]));
  fossil.pricing.fee = 35;
  for (let i = 0; i < 4500 && fossil.cash < 3500; i++) tick(fossil);
  const phase = expand(fossil, 1, false, phases);
  assert.ok(phase.world, phase.error);
  finish(phase.world);
});
