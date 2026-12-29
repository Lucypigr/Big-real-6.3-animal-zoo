import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, edit, type World } from "../src/world.ts";
import { companions, setSociety, friends, inclination } from "../src/bonds.ts";
import { decode } from "../src/archive.ts";
import { encounters } from "../src/encounters.ts";
import { switchStudy } from "../src/crowdNoise.ts";
import { assess } from "../src/welfare.ts";
import { disposition } from "../src/traits.ts";
import { toggleLife, lifespan } from "../src/lifetime.ts";
import { found } from "../src/federation.ts";
import { borrow } from "../src/finance.ts";
import { begin } from "../src/family.ts";
import { recruit } from "../src/vet.ts";
import { prepare } from "../src/relocate.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function until(w: World, step: number) {
  while (w.time < step) tick(w);
}
function meet(w: World, peer: number, n = 10) {
  for (const a of w.animals) {
    a.path = [];
    a.t = 0;
    a.timer = 0;
    a.action = "休息";
  }
  const a = w.animals[0],
    b = w.animals[peer];
  a.action = "社交";
  b.action = "巡遊";
  a.p = 110;
  b.p = peer === 1 ? 109 : 111;
  for (let i = 0; i < n; i++) {
    w.time++;
    encounters(w);
  }
}
test("預設舊園讀檔不改變決策，開啟後中途重載保留接觸進度，停用後只淡化", () => {
  const w = demo("旋角羚");
  const seed = w.seed;
  assert.deepEqual(companions(w, 1), []);
  assert.equal(w.seed, seed);
  assert.deepEqual(reload(w), w);
  assert.equal(w.society, undefined);
  setSociety(w, true);
  until(w, 441);
  assert.equal(w.animals[0].contact?.since, 437);
  const b = reload(w);
  until(w, 446);
  until(b, 446);
  assert.deepEqual(w, b);
  assert.deepEqual(companions(w, 1), [
    { peer: 2, score: 32, count: 2, age: 0 },
  ]);
  until(w, 449);
  assert.equal(companions(w, 2)[0].count, 2);
  setSociety(w, false);
  until(w, 646);
  assert.equal(companions(w, 1)[0].score, 31);
  assert.equal(inclination(w, w.animals[0]), 0.3);
  assert.deepEqual(reload(w), w);
});
test("可記住多位同伴，短暫擦身不計，忙於繁殖或飢餓不追熟伴", () => {
  const w = demo("旋角羚");
  assert.equal(edit(w, 94, "旋角羚"), "");
  setSociety(w, true);
  const [a, b, c] = w.animals;
  assert.notEqual(inclination(w, a), inclination(w, b));
  meet(w, 1, 9);
  assert.equal(companions(w, 1).length, 0);
  meet(w, 1, 20);
  assert.equal(companions(w, 1)[0].count, 1);
  meet(w, 2);
  meet(w, 1);
  assert.deepEqual(
    companions(w, 1).map((r) => r.peer),
    [2, 3],
  );
  for (const animal of w.animals) animal.hunger = animal.thirst = 10;
  const list = new Map(w.animals.map((x) => [x.id, x]));
  assert.equal(friends(w, list, new Set()).get(1), b);
  assert.equal(friends(w, list, new Set([2])).get(1), undefined);
  b.hunger = 60;
  assert.equal(friends(w, list, new Set()).get(1), undefined);
  assert.equal(companions(w, c.id)[0].count, 1);
});
test("熟伴相遇才舒緩壓力，並在棲地評估顯示", () => {
  const w = demo("旋角羚");
  setSociety(w, true);
  switchStudy(w);
  const [a, b] = w.animals;
  a.tension = 30;
  b.tension = 2;
  meet(w, 1);
  assert.equal(a.tension, 30);
  for (let i = 0; i < 2; i++) {
    b.action = "休息";
    w.time++;
    encounters(w);
    meet(w, 1);
  }
  assert.equal(a.tension, 24);
  assert.equal(b.tension, undefined);
  assert.ok(
    assess(w, a).rows.some((r) => r[0] === "熟伴同區" && r[1] === "1 / 1 隻"),
  );
});
test("跨園家系保留熟悉程度、相遇時間差和個性，接收園不擅自開啟", () => {
  const w = demo("赤狐");
  w.open = false;
  setSociety(w, true);
  assert.equal(begin(w, 1, 2), "");
  until(w, 448);
  const before = companions(w, 1)[0];
  assert.ok(before);
  assert.equal(borrow(w, 1800), "");
  assert.equal(recruit(w), "");
  assert.equal(found(w, 0), "");
  const move = prepare(w, 1, 3);
  assert.equal(move.error, "");
  const dest = reload(move.world!);
  assert.equal(dest.society?.active, false);
  assert.deepEqual(companions(dest, dest.animals[0].id)[0], {
    ...before,
    peer: dest.animals[1].id,
  });
  assert.deepEqual(disposition(dest.animals[0]), disposition(w.animals[0]));
  assert.equal(Object.keys(dest.peers![0].society!.links).length, 0);
});
test("拒收交情超界、未知同伴、時間倒置及偽造次數，離世不留懸空關係", () => {
  const w = demo("旋角羚");
  setSociety(w, true);
  until(w, 446);
  for (const bad of [
    { points: 101 },
    { hi: 999 },
    { last: 447 },
    { last: -1 },
    { visits: 1 },
    { visits: 900 },
  ]) {
    const broken = structuredClone(w);
    Object.assign(broken.society!.links["1-2"], bad);
    assert.throws(() => reload(broken));
  }
  toggleLife(w);
  w.time = lifespan(w.animals[0]) - 1;
  tick(w);
  assert.ok(w.life!.records.length);
  assert.equal(companions(reload(w), 2).length, 0);
});
