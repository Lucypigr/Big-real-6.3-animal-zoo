import assert from "node:assert/strict";
import { test } from "node:test";
import { decode } from "../src/archive.ts";
import {
  fresh,
  tick,
  edit,
  gate,
  supply,
  hire,
  receivingEdges,
  type World,
} from "../src/world.ts";
import { expand, coalForest } from "../src/blueprint.ts";
import { alarm, startWatch } from "../src/safety.ts";
import { trainStaff, unloadTicks, rescueTicks } from "../src/staffSkill.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
function wait(w: World, done: () => boolean) {
  for (let i = 0; i < 1100 && !done(); i++) tick(w);
  assert.ok(done());
}
function garden() {
  const w = fresh();
  for (const p of [22, 23, 24, 25]) assert.equal(edit(w, p, "食臺"), "");
  hire(w, true);
  return load(w);
}
function check(w: World, p: number, duration: number) {
  assert.equal(supply(w, p), "");
  const n = w.keeper!.delivered;
  wait(w, () => w.keeper!.work === 1);
  const k = w.keeper!;
  assert.ok(receivingEdges(w, p).includes(k.p));
  const cash = w.finance?.totals.supplies ?? 0;
  run(w, duration - 2);
  assert.equal(k.delivered, n);
  assert.equal(w.land[p].stock, 10);
  assert.deepEqual(load(w).keeper, k);
  tick(w);
  assert.equal(k.delivered, n + 1);
  assert.equal(w.land[p].stock, 20);
  if (w.finance) assert.equal(w.finance.totals.supplies, cash + 35);
  wait(w, () => k.p === gate && !k.path.length);
}
test("未到職、餘額不足、外勤與重複報名拒絕扣款。舊園維持原卸貨節奏", () => {
  const w = fresh();
  assert.ok(trainStaff(w, "補給員"));
  assert.ok(trainStaff(w, "保全"));
  assert.ok(!load(w).skills);
  const t = garden();
  check(t, 22, 10);
  const k = structuredClone(t);
  k.cash = 79;
  assert.ok(trainStaff(k, "補給員"));
  assert.equal(k.cash, 79);
  assert.ok(!k.skills);
  assert.equal(supply(t, 24), "");
  tick(t);
  const copy = structuredClone(t);
  assert.ok(trainStaff(t, "補給員"));
  assert.deepEqual(t, copy);
});
test("補給入口上課保留排程、存讀、報名費、三次實務後進階。每站實際卸貨收款", () => {
  let w = garden();
  const cash = w.cash;
  supply(w, 22);
  assert.equal(trainStaff(w, "補給員"), "");
  assert.ok(trainStaff(w, "補給員"));
  assert.equal(w.cash, cash - 80);
  run(w, 79);
  assert.equal(w.keeper!.requested, 22);
  assert.equal(w.keeper!.job, null);
  assert.equal(unloadTicks(w), 10);
  w = load(w);
  tick(w);
  assert.equal(unloadTicks(w), 7);
  assert.match(trainStaff(w, "補給員"), /實務不足/);
  run(w, 6);
  assert.equal(w.keeper!.work, 6);
  w = load(w);
  tick(w);
  assert.equal(w.keeper!.delivered, 1);
  check(w, 23, 7);
  check(w, 24, 7);
  assert.equal(trainStaff(w, "補給員"), "");
  run(w, 119);
  assert.equal(unloadTicks(w), 7);
  w = load(w);
  tick(w);
  assert.equal(unloadTicks(w), 5);
  assert.equal(w.finance!.totals.wages, 220 + 20 * Math.floor(w.time / 100));
  assert.ok(trainStaff(w, "補給員"));
  check(w, 25, 5);
});
test("停止自動補給暫停計時，復聘後續課。未付費、異常進度和偽造等級拒讀", () => {
  const w = garden();
  trainStaff(w, "補給員");
  run(w, 30);
  hire(w, false);
  run(w, 100);
  const t = load(w);
  assert.equal(t.skills!.補給員!.remaining, 50);
  hire(t, true);
  run(t, 50);
  assert.equal(unloadTicks(t), 7);
  for (const change of [
    { rank: 3 },
    { remaining: -1 },
    { rank: 2 },
    { practice: 5 },
    { started: t.time },
  ]) {
    const bad = structuredClone(t);
    Object.assign(bad.skills!.補給員!, change);
    assert.throws(() => load(bad));
  }
  const poor = garden();
  poor.skills = t.skills;
  poor.time = t.time;
  assert.throws(() => load(poor));
});
test("保全訓練遇演練即中止上課，返程續課。進階縮短隔離及搶修，行程和支出仍完整", () => {
  let w = expand(fresh(), 0, false, coalForest).world!;
  assert.equal(startWatch(w), "");
  w.watch!.patrol = false;
  assert.equal(trainStaff(w, "保全"), "");
  run(w, 20);
  function drill(n: number) {
    assert.equal(alarm(w), "");
    assert.ok(trainStaff(w, "保全"));
    let isolation = 0,
      repair = 0;
    for (let i = 0; w.watch!.incident && i < 1000; i++) {
      tick(w);
      const e = w.watch!.incident;
      if (e?.stage === "隔離" && e.work) isolation++;
      if (e?.stage === "檢修" && e.work) repair++;
      if (e?.work === 4) w = load(w);
    }
    assert.equal(isolation, n - 1);
    assert.equal(repair, n - 1);
    assert.equal(w.watch!.report!.cost, 110);
    assert.equal(w.watch!.officer.p, gate);
    assert.equal(w.watch!.incident, undefined);
  }
  drill(40);
  assert.equal(w.skills!.保全!.remaining, 60);
  run(w, 60);
  assert.equal(rescueTicks(w), 30);
  drill(30);
  assert.equal(trainStaff(w, "保全"), "");
  run(w, 120);
  assert.equal(rescueTicks(w), 20);
  drill(20);
  assert.equal(load(w).watch!.drills, 3);
});
