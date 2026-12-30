import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, type World } from "../src/world.ts";
import { newPark } from "../src/regions.ts";
import { enableClimate, skyAt, slowTransit, bulletin } from "../src/climate.ts";
import { upgrade } from "../src/utilities.ts";
import { decode } from "../src/archive.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
test("四季十二日循環，種子與區域決定天候，重載保留事件", () => {
  const w = newPark("沙盒", 0, 2, 101);
  enableClimate(w);
  const c = w.climate!;
  const days = Array.from({ length: 12 }, (_, i) => skyAt(c, i * 600));
  assert.deepEqual(
    [...new Set(days.map((d) => d.season))],
    ["春", "夏", "秋", "冬"],
  );
  assert.deepEqual(
    [0, 300, 370, 540].map((t) => skyAt(c, t).light),
    ["白晝", "夕照", "夜間", "晨曦"],
  );
  const wet = days.findIndex((d) => d.forecast.endsWith("雨"));
  assert.ok(wet >= 0);
  run(w, wet * 600 + 100);
  assert.equal(w.rainUntil, w.time + 200);
  const r = reload(w);
  run(r, 200);
  run(w, 200);
  assert.equal(w.rainUntil, undefined);
  assert.deepEqual(w, r);
  assert.match(bulletin(w), /明日/);
  w.climate!.region = 10;
  assert.throws(() => reload(w));
});
test("寒帶雪天每四個時鐘接駁緩行一次，關閉後恢復", () => {
  const w = newPark("沙盒", 0, 5, 28);
  enableClimate(w);
  let t = 100;
  while (t < 14400 && skyAt(w.climate!, t).weather !== "降雪") t += 600;
  assert.ok(t < 14400);
  assert.equal(slowTransit(w, t), true);
  assert.equal(slowTransit(w, t + 1), false);
  enableClimate(w);
  assert.equal(slowTransit(w, t), false);
});
test("熱天飲水、寒天進食與用電影響實際需要及支出", () => {
  const w = demo();
  upgrade(w, 0);
  const hot = structuredClone(w),
    cold = structuredClone(w);
  hot.climate = { version: 1, region: 4, seed: 3 };
  cold.climate = { version: 1, region: 5, seed: 1 };
  assert.ok(skyAt(hot.climate, 1).temp >= 30);
  for (const a of [w, hot, cold]) tick(a);
  assert.ok(hot.animals[0].thirst > w.animals[0].thirst);
  assert.ok(cold.animals[0].hunger > w.animals[0].hunger);
  for (const a of [w, hot, cold]) run(a, 99);
  assert.ok(cold.utilities!.billed > w.utilities!.billed);
  assert.equal(reload(cold).spent, cold.spent);
});
test("夜間降低新入園流量，既有遊客繼續活動", () => {
  const w = demo();
  w.open = true;
  run(w, 370);
  const r = structuredClone(w);
  enableClimate(r);
  run(w, 160);
  run(r, 160);
  assert.ok(r.tickets < w.tickets);
  assert.ok(r.views > 0);
  assert.equal(reload(r).tickets, r.tickets);
});

test("寒帶草地積雪隨降雪、停雪與降雨改變，重載不重算舊雪", () => {
  const w = newPark("沙盒", 0, 5, 1);
  enableClimate(w);
  assert.equal(skyAt(w.climate!, 100).weather, "降雪");
  run(w, 99);
  assert.equal(reload(w).climate!.snow, undefined);
  run(w, 100);
  assert.equal(w.climate!.snow, 200);
  assert.match(bulletin(w), /覆雪 · 堆積中/);
  const restored = reload(w);
  run(w, 100);
  run(restored, 100);
  assert.deepEqual(restored, w);
  assert.equal(w.climate!.snow, 400);
  run(w, 1);
  assert.equal(w.climate!.snow, 399);
  assert.match(bulletin(w), /緩慢消退/);
  w.rainUntil = w.time + 110;
  run(w, 100);
  assert.equal(w.climate!.snow, undefined);
  assert.doesNotMatch(bulletin(w), /積雪/);
});

test("雪量上限、氣溫回升、停用與舊版缺欄位", () => {
  const w = newPark("沙盒", 0, 5, 1);
  enableClimate(w);
  w.climate!.snow = 590;
  w.time = 99;
  run(w, 10);
  assert.equal(w.climate!.snow, 600);
  for (const invalid of [-1, 601, 0.5, null, "50"]) {
    assert.throws(() => reload({ ...w, climate: { ...w.climate!, snow: invalid as number } }));
  }
  w.climate!.region = 2;
  run(w, 1);
  assert.equal(w.climate!.snow, 596);
  assert.match(bulletin(w), /消融中/);
  enableClimate(w);
  assert.equal(reload(w).climate, undefined);
  enableClimate(w);
  assert.equal(reload(w).climate!.snow, undefined);
});
