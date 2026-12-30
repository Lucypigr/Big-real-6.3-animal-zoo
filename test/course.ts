import { test } from "node:test";
import assert from "node:assert/strict";
import { tick, demo, type World } from "../src/world.ts";
import { valley } from "../src/reserve.ts";
import { decode } from "../src/archive.ts";
import { establish } from "../src/institute.ts";
import { schedule, printBooks, pauseCourse } from "../src/course.ts";
import { startWatch, alarm } from "../src/safety.ts";
import { upgrade, breaker } from "../src/utilities.ts";
import { openLedger } from "../src/finance.ts";
import { sign } from "../src/funding.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ date: "2026-12-30", world })).world;
function school(from = 98, to = 142) {
  const w = valley(false);
  openLedger(w);
  assert.equal(establish(w), "");
  assert.equal(schedule(w, from, to, "古今對照"), "");
  assert.equal(printBooks(w), "");
  return w;
}
function walk(w: World) {
  while (!w.institute!.course!.roster.length && w.time < 900) tick(w);
  assert.ok(w.institute!.course!.roster.length);
}
test("由真實觀景次序發冊、讀檔並結業，離園評價要求完整兩次目擊", () => {
  const w = school();
  assert.equal(w.finance!.totals.research, 300);
  walk(w);
  const c = w.institute!.course!;
  assert.equal(c.completed, 0);
  const again = reload(w);
  while (w.time < 1200) {
    tick(w);
    tick(again);
  }
  assert.deepEqual(w, again);
  assert.equal(c.completed, 8);
  assert.equal(c.available, 0);
  assert.equal(w.institute!.points, 2);
  const reviews = w.reviews.filter((r) => r.fieldCourse);
  assert.ok(reviews.length);
  assert.ok(reviews.every((r) => r.learned && r.views === 2));
  assert.deepEqual(reload(w), w);
});
test("同時代不能領取古今點數，改線重開後按累積數結算", () => {
  const w = school(66, 98);
  const c = w.institute!.course!;
  const observations = new Set();
  while (w.time < 1500) {
    tick(w);
    if (c.lastMiss) observations.add(c.lastMiss);
  }
  assert.deepEqual(observations, new Set(["empty", "mismatch"]));
  assert.equal(c.completed, 0);
  assert.equal(c.missed, 8);
  assert.equal(c.lastMiss, "empty");
  assert.deepEqual(reload(w), w);
  assert.equal(w.institute!.points, 0);
  assert.ok(schedule(w, 98, 142, "古今對照"));
  pauseCourse(w);
  assert.equal(schedule(w, 98, 142, "古今對照"), "");
  assert.equal(printBooks(w), "");
  while (w.time < 3000) tick(w);
  assert.ok(w.institute!.course!.completed >= 4);
  assert.ok(reload(w).institute!.points);
});
test("中途停課、撤離不回收已用手冊，存檔拒絕重複名冊及虛報點數", () => {
  for (const crisis of [true, false]) {
    const w = school();
    if (crisis) assert.equal(startWatch(w), "");
    walk(w);
    const c = w.institute!.course!;
    const copy = structuredClone(w);
    copy.institute!.course!.roster.push(c.roster[0]);
    copy.institute!.course!.available--;
    assert.throws(() => reload(copy));
    if (crisis) assert.equal(alarm(w), "");
    else pauseCourse(w);
    assert.equal(c.roster.length, 0);
    assert.equal(c.missed, 1);
    assert.equal(c.lastMiss, crisis ? "evacuation" : "closed");
    assert.equal(c.available, 7);
    assert.deepEqual(reload(w), w);
    w.institute!.points++;
    assert.throws(() => reload(w));
  }
});
test("缺臺、經費不足與研究站斷電不扣費，復電恢復發冊", () => {
  const a = demo();
  assert.ok(schedule(a, 51, 51, "水陸空"));
  establish(a);
  assert.ok(schedule(a, 51, 51, "水陸空"));
  const w = school();
  assert.equal(upgrade(w, 0), "");
  assert.equal(breaker(w), "");
  const before = structuredClone(w);
  assert.ok(printBooks(w));
  assert.deepEqual(before, w);
  for (let i = 0; i < 350; i++) tick(w);
  assert.equal(w.institute!.course!.available, 8);
  assert.equal(breaker(w), "");
  walk(w);
  const empty = structuredClone(w);
  empty.cash = 0;
  assert.match(printBooks(empty), /不足/);
  assert.equal(empty.cash, 0);
});
test("科普合約只計入已離園學生，不用研習班當下結業總數", () => {
  const w = school();
  assert.equal(sign(w, "科普調查"), "");
  for (let i = 0; i < 600; i++) tick(w);
  const a = w.funding!.history[0];
  assert.ok(a.count > 0 && a.count < w.institute!.course!.completed);
  assert.equal(w.funding!.grants, 0);
  assert.deepEqual(reload(w), w);
});

import { contrast, findCourse } from "../src/course.ts";
import { rigContracts } from "../src/fauna.ts";
test("同型辨識依模型家族核對，不以同類動物或同一物種重複計分", () => {
  const all = [...rigContracts.values()];
  for (const a of all)
    for (const b of all)
      assert.equal(
        contrast("相似體型辨識", a.species, b.species),
        a.species !== b.species && a.family === b.family,
      );
  const w = valley();
  assert.equal(findCourse(w, "相似體型辨識"), undefined);
  assert.ok(findCourse(w, "古今對照"));
});
for (const mixed of [true, false])
  test(
    (mixed ? "混齡" : "成年") + "雙狐園實地選站與印冊，途中讀檔後照常結業",
    () => {
      const w = valley(mixed, true);
      assert.equal(establish(w), "");
      const before = structuredClone(w);
      const selected = findCourse(w, "相似體型辨識")!;
      assert.deepEqual(selected, {
        from: 66,
        to: 98,
        steps: 9,
        pair: ["赤狐", "北極狐"],
      });
      assert.deepEqual(w, before);
      assert.equal(findCourse(w, "古今對照"), undefined);
      assert.equal(schedule(w, selected.from, selected.to, "相似體型辨識"), "");
      assert.equal(printBooks(w), "");
      walk(w);
      const other = reload(w);
      while (w.time < 1200) {
        tick(w);
        tick(other);
      }
      assert.deepEqual(other, w);
      const c = w.institute!.course!;
      assert.equal(c.completed, 8);
      assert.deepEqual(c.last, selected.pair);
      assert.equal(c.available, 0);
      assert.equal(w.institute!.points, 2);
      assert.ok(
        w.reviews.some((r) => r.fieldCourse && r.learned && r.views === 2),
      );
      assert.ok(w.animals.every((a) => a.health === 100));
      assert.deepEqual(reload(w), w);
    },
  );
test("中途暫緩可讀回、讓在途結業且不再發冊，恢復後沿用餘冊", () => {
  const w = school();
  walk(w);
  const c = w.institute!.course!;
  c.hold = true;
  const again = reload(w);
  while (again.time < 650) tick(again);
  const held = again.institute!.course!;
  assert.equal(held.completed, 1);
  assert.equal(held.available, 7);
  assert.equal(held.missed, 0);
  delete held.hold;
  while (again.time < 1800) tick(again);
  assert.equal(held.completed, 8);
  assert.deepEqual(reload(again), again);
  held.lastMiss = "closed";
  assert.throws(() => reload(again));
  delete held.lastMiss;
  pauseCourse(again);
  held.hold = true;
  assert.throws(() => reload(again));
});
test("第二站斷電後沒有結業點，復電後恢復", () => {
  const w = school();
  assert.equal(upgrade(w, 0), "");
  walk(w);
  assert.equal(breaker(w), "");
  const c = w.institute!.course!;
  while (c.roster.length && w.time < 900) tick(w);
  assert.equal(c.lastMiss, "power");
  assert.equal(c.completed, 0);
  assert.deepEqual(reload(w), w);
  assert.equal(breaker(w), "");
  while (w.time < 1600) tick(w);
  assert.equal(c.completed, 7);
});
