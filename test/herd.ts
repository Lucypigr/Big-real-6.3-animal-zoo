import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, tick, edit, demo, type World } from "../src/world.ts";
import { herdPark, riverPark } from "../src/riverPark.ts";
import { herds, enableHerd, regroup } from "../src/herd.ts";
import { setSociety, detach } from "../src/bonds.ts";
import { startStudy, running } from "../src/herdStudy.ts";
import { decode } from "../src/archive.ts";
import { assess } from "../src/welfare.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const plan = () => herdPark(fresh()).world!;
test("群居方案實付三隻、三座食臺、兩岸供水。缺款時不得部分扣款", () => {
  const source = fresh();
  const w = plan();
  assert.equal(w.cash, 403);
  assert.equal(w.animals.length, 3);
  assert.equal(w.land.filter((c) => c.type === "食臺").length, 3);
  for (const a of w.animals) assert.deepEqual(assess(w, a).issues, []);
  source.cash = 5596;
  const before = structuredClone(source);
  assert.ok(herdPark(source).error);
  assert.deepEqual(source, before);
  assert.ok(riverPark(source, true).world);
});
test("帶隊依個性、體重與群內交情，順序固定，幼體和傷病成體讓位", () => {
  const w = plan();
  const seed = w.seed;
  const leader = () => herds(w).get(1)!.leader?.id;
  assert.equal(leader(), 3);
  w.animals.reverse();
  assert.equal(leader(), 3);
  w.animals[0].health = 40;
  assert.equal(leader(), 1);
  w.time = 80;
  w.society!.links = {
    "2-3": { lo: 2, hi: 3, last: 80, visits: 8, points: 100 },
  };
  assert.equal(leader(), 2);
  w.society!.links = {};
  assert.equal(leader(), 1);
  w.animals[2].rearedSince = w.time;
  assert.equal(leader(), 2);
  w.animals[1].health = 20;
  assert.equal(leader(), undefined);
  assert.equal(w.seed, seed);
});
test("隔欄不成群，重通後恢復。獨居及不足三隻不可啟動觀察", () => {
  const w = plan();
  const solo = demo("灣鱷");
  enableHerd(solo, true);
  assert.equal(herds(solo).size, 0);
  for (const p of [124, 125]) assert.equal(edit(w, p, "圍欄"), "");
  // The south edge has an exit through the third feeder. Close the rest of the row.
  for (const p of [126, 127, 128, 129, 130])
    assert.equal(edit(w, p, "圍欄"), "");
  assert.equal(herds(w).get(3)?.order.length, 1);
  assert.equal(startStudy(w, 3), false);
  assert.equal(edit(w, 125, "拆除"), "");
  assert.equal(startStudy(w, 3), true);
});
test("歸群只走可達空格，保留補給通道與緊急食水優先", () => {
  const w = plan(),
    a = w.animals[0],
    g = herds(w).get(a.id)!;
  a.hunger = a.thirst = 0;
  const step = regroup(w, a, g, new Map());
  assert.ok(step !== undefined && w.land[step].type !== "食臺");
  assert.equal(g.distance.get(step), g.distance.get(a.p)! - 1);
  assert.equal(
    regroup(w, a, g, new Map(w.land.map((_, p) => [p, 1]))),
    undefined,
  );
  a.thirst = 50;
  assert.equal(regroup(w, a, g, new Map()), undefined);
  a.thirst = 0;
  a.hunger = 50;
  assert.equal(regroup(w, a, g, new Map()), undefined);
});
test("觀察不改 AI 或亂數。進行中重載與結案重載不重算，停用後可重試", () => {
  let w = plan();
  const copy = structuredClone(w);
  assert.ok(startStudy(w, 1));
  assert.ok(!startStudy(w, 2));
  for (let i = 1; i <= 700; i++) {
    tick(w);
    tick(copy);
    if ([13, 333, 599, 600, 607].includes(i)) w = reload(w);
  }
  const s = w.society!.study!;
  assert.equal(s.samples, 60);
  assert.ok(s.close && s.apart);
  assert.equal(s.healthy, 60);
  assert.deepEqual(w.animals, JSON.parse(JSON.stringify(copy.animals)));
  assert.equal(w.seed, copy.seed);
  assert.ok(startStudy(w, 3));
  setSociety(w, false);
  assert.ok(!running(reload(w).society!.study));
  enableHerd(w, true);
  assert.ok(startStudy(w, 1));
  detach(w, new Map([[1, 0]]));
  assert.ok(!running(w.society?.study));
});
test("舊資料保留，偽造秒數或失效對象拒收", () => {
  const w = plan();
  enableHerd(w, false);
  assert.ok(!reload(w).society!.herds);
  enableHerd(w, true);
  startStudy(w, 1);
  for (const change of [
    { samples: 61 },
    { close: 1 },
    { healthy: 100 },
    { id: 999 },
    { start: 1 },
    { max: 200 },
  ]) {
    const bad = structuredClone(w);
    Object.assign(bad.society!.study!, change);
    assert.throws(() => reload(bad));
  }
});
