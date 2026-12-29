import assert from "node:assert/strict";
import { test } from "node:test";
import {
  demo,
  edit,
  fresh,
  tick,
  guestSpeed,
  type World,
} from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { stopRain } from "../src/rain.ts";
import { survey } from "../src/survey.ts";
import { enableClimate, skyAt } from "../src/climate.ts";
import { breaker, network, recharge, upgrade } from "../src/utilities.ts";
import { drill, protect, submerged } from "../src/hazards.ts";
import { statement } from "../src/finance.ts";
import { forecast } from "../src/forecast.ts";
import {
  enableDrainage,
  capacity,
  catchment,
  service,
  wetRoads,
} from "../src/drainage.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
function start() {
  const w = demo();
  assert.equal(enableDrainage(w), "");
  w.rainUntil = 900;
  return w;
}
function install(w: World, p = 37) {
  assert.equal(service(w, p, "設溝"), "");
  assert.equal(service(w, p, "加泵"), "");
}
test("舊檔無積水；新園隨四季降水與溫度退水，不依賴渲染器", () => {
  const old = demo();
  old.rainUntil = 900;
  run(old, 100);
  assert.equal(old.drainage, undefined);
  assert.equal(submerged(old, 37), false);
  assert.deepEqual(load(old), old);
  for (const [seed, forecast, depth] of [
    [1, "陣雨", 10],
    [6, "暴雨", 25],
    [2, "晴朗", 0],
  ] as const) {
    const w = demo();
    w.seed = seed;
    enableClimate(w);
    enableDrainage(w);
    assert.equal(skyAt(w.climate!, 110).weather, forecast);
    run(w, 140);
    assert.equal(w.drainage!.depth[37] ?? 0, depth);
    const next = load(w);
    run(w, 355);
    run(next, 355);
    assert.deepEqual(w, next);
    assert.deepEqual(w.drainage!.depth, {});
  }
});
test("坡面守恆、低地蓄水與林木遮雨，管溝按連通和高度集水", () => {
  const w = fresh();
  edit(w, 37, "降低");
  for (const p of [22, 37, 52]) assert.equal(edit(w, p, "步道"), "");
  enableDrainage(w);
  w.rainUntil = 900;
  run(w, 10);
  assert.deepEqual(w.drainage!.depth, { 37: 8 });
  assert.deepEqual(catchment(w, 22), [22]);
  assert.deepEqual(catchment(w, 37).sort(), [22, 37, 52]);
  assert.equal(edit(w, 23, "林木"), "");
  run(w, 10);
  assert.equal(w.drainage!.rain, 17);
  assert.equal(w.drainage!.depth[37], 15);
  assert.match(edit(w, 37, "拆除"), /積水/);
  stopRain(w);
  run(w, 90);
  assert.deepEqual(w.drainage!.depth, {});
  assert.deepEqual(load(w), w);
});
test("深水阻滯真實遊客、影響離園評價及熱圖，退水後解除", () => {
  const w = start();
  run(w, 59);
  assert.equal(wetRoads(w).length, 0);
  const g = w.guests[0],
    t = g.t;
  assert.equal(g.p, 37);
  tick(w);
  assert.ok(Math.abs(g.t - t - guestSpeed * 0.55) < 1e-9);
  assert.ok(g.visit!.discomfort);
  assert.equal(survey(w, "排水").find((r) => r.p === 37)!.level, 3);
  stopRain(w);
  run(w, 65);
  assert.equal(submerged(w, 37), false);
  run(w, 350);
  assert.ok(w.reviews.some((v) => v.discomfort));
  assert.ok(w.reviews.some((v) => !v.discomfort));
  assert.deepEqual(load(w), w);
});
test("無電回落重力排水，啟泵占用容量，超載、停機與備援處理", () => {
  const w = start();
  assert.equal(service(w, 37, "設溝"), "");
  assert.match(service(w, 37, "加泵"), /水電/);
  assert.equal(capacity(w, 37), 5);
  assert.equal(upgrade(w, 0), "");
  assert.equal(service(w, 37, "加泵"), "");
  install(w, 49);
  install(w, 55);
  assert.equal(capacity(w, 37), 22);
  assert.equal(capacity(w, 55), 5);
  assert.equal(network(w)!.byCell.get(55)!.issue, "超出電量");
  assert.equal(service(w, 37, "開關"), "");
  assert.equal(capacity(w, 55), 22);
  assert.equal(capacity(w, 37), 5);
  breaker(w);
  assert.equal(capacity(w, 55), 5);
  recharge(w);
  assert.equal(capacity(w, 55), 22);
  run(w, 10);
  assert.equal(w.utilities!.backup, 290);
  assert.equal(service(w, 55, "移除"), "");
  assert.equal(network(w)!.byCell.has(55), false);
  assert.deepEqual(load(w), w);
});
test("清淤恢復，施工和維護不重扣，存檔與預測帳對齊", () => {
  const w = start();
  upgrade(w, 0);
  run(w, 90);
  install(w);
  const quiet = start();
  assert.equal(service(quiet, 37, "設溝"), "");
  assert.match(edit(quiet, 37, "拆除"), /截水溝/);
  assert.ok(service(w, 37, "設溝"));
  assert.ok(service(w, 37, "清淤"));
  run(w, 60);
  assert.equal(w.drainage!.depth[37], undefined);
  assert.deepEqual(load(w), w);
  run(w, 350);
  assert.ok(submerged(w, 37));
  assert.equal(w.drainage!.inlets[37].used, 300);
  assert.equal(capacity(w, 37), 0);
  assert.equal(network(w)!.byCell.has(37), false);
  const poor = structuredClone(w);
  poor.cash = 23;
  assert.ok(service(poor, 37, "清淤"));
  assert.equal(poor.cash, 23);
  assert.equal(poor.drainage!.inlets[37].used, 300);
  const cash = w.cash,
    spent = w.spent;
  assert.equal(service(w, 37, "清淤"), "");
  assert.equal(w.cash, cash - 24);
  assert.equal(w.spent, spent + 24);
  assert.ok(service(w, 37, "清淤"));
  assert.equal(capacity(w, 37), 22);
  run(w, 90);
  assert.equal(submerged(w, 37), false);
  assert.equal(statement(w)!.delta("construction"), 130);
  assert.equal(statement(w)!.unclassified, 0);
  const old = load(w),
    result = forecast(w).find((r) => r.fee === 25)!;
  run(w, 600);
  assert.equal(w.cash - old.cash, result.net);
  assert.equal(w.spent - old.spent, result.spent);
  assert.deepEqual(load(w), w);
});
test("風暴啟動、緊急抽水、維持防護、自然退水與舊危機共存", () => {
  const w = demo();
  enableDrainage(w);
  drill(w);
  run(w, 150);
  assert.ok(w.hazards!.current!.cells.length);
  assert.ok(w.hazards!.current!.exposed);
  assert.deepEqual(load(w), w);
  assert.match(protect(w), /移動泵已部署/);
  assert.ok(w.drainage!.emergency > 0);
  assert.equal(wetRoads(w).length, 0);
  run(w, 160);
  assert.equal(wetRoads(w).length, 0);
  assert.deepEqual(load(w), w);
  const old = demo();
  drill(old);
  run(old, 155);
  assert.ok(enableDrainage(old));
  assert.equal(old.drainage, undefined);
  run(old, 150);
  assert.equal(enableDrainage(old), "");
});
test("拒絕無效路面、偽造泵或清淤、失衡雨量與超量淤積", () => {
  const w = start();
  upgrade(w, 0);
  install(w);
  run(w, 50);
  for (const edit of [
    (w: World) => (w.drainage!.inlets[37].used = 301),
    (w: World) => (w.drainage!.depth[0] = 5),
    (w: World) => w.drainage!.rain++,
    (w: World) => (w.drainage!.upgraded = 0),
    (w: World) => w.drainage!.repairs++,
    (w: World) => w.drainage!.inlets[37].used--,
  ]) {
    const copy = structuredClone(w);
    edit(copy);
    assert.throws(() => load(copy));
  }
});
