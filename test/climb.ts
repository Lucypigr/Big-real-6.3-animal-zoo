import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, edit, type World } from "../src/world.ts";
import { climbPose, recallClimber } from "../src/climb.ts";
import { primates, type Primate } from "../src/primates.ts";
import {
  canopyAt,
  changeCanopy,
  canClimb,
  platformHeight,
} from "../src/climbingFrame.ts";
import { begin } from "../src/family.ts";
import { assess } from "../src/welfare.ts";
import { switchStudy } from "../src/crowdNoise.ts";
import { decode } from "../src/archive.ts";
const save = (world: World) =>
  decode(JSON.stringify({ world, date: new Date(0).toISOString() })).world;
function start(name: Primate = "臺灣獼猴") {
  const w = demo(name);
  while (!w.animals.some((a) => a.climb) && w.time < 1200) tick(w);
  const a = w.animals.find((a) => a.climb)!;
  assert.ok(a?.climb);
  assert.equal(a.p, a.climb.site);
  assert.equal(a.t, 0);
  assert.equal(a.path.length, 0);
  return { w, a, p: a.p };
}
for (const name of primates)
  test(name + "：沿柱上攀、抵達才回復，途中存讀與同伴輪替", () => {
    const { w, a, p } = start(name);
    assert.ok(begin(w, 1, 2));
    assert.ok(changeCanopy(w, p, "停用"));
    const initial = a.energy;
    let height = 0;
    let top = false;
    const saved = save(w);
    for (let i = 0; i < 250 && a.climb; i++) {
      assert.equal(w.animals.filter((b) => b.climb?.site === p).length, 1);
      assert.equal(a.p, p);
      assert.equal(a.contact, undefined);
      const pose = climbPose(a.climb, 0, 1);
      assert.ok(Math.abs(pose.y - height) < 0.05);
      height = pose.y;
      if (a.action === "高臺觀望") {
        top = true;
        assert.equal(pose.y, platformHeight);
        assert.ok(a.journal?.some((e) => e.kind === "登上樹架"));
      }
      if (!top) assert.ok(a.energy <= initial);
      if (i % 29 === 0) assert.deepEqual(save(w), w);
      tick(w);
      tick(saved);
    }
    assert.deepEqual(w, saved);
    assert.equal(a.climb, undefined);
    assert.ok(top);
    assert.equal(canopyAt(w, p)?.uses, 1);
    const b = w.animals.find((b) => b !== a)!;
    for (let i = 0; i < 1500 && !b.landed; i++) tick(w);
    assert.ok(b.landed);
    assert.ok(w.sales > 0);
  });
test("中途下雨或召回均原路折返，重新載入不中斷，未到頂沒有登頂紀錄", () => {
  for (const cause of ["rain", "recall", "thirst"]) {
    const { w, a, p } = start();
    for (let i = 0; i < 44; i++) tick(w);
    if (cause === "rain") w.rainUntil = w.time + 900;
    else if (cause === "recall") {
      assert.ok(recallClimber(a));
      assert.ok(!recallClimber(a));
    } else a.thirst = 60;
    const clone = save(w);
    let last = climbPose(a.climb!, 0, 1).y;
    for (let i = 0; i < 60 && a.climb; i++) {
      tick(w);
      tick(clone);
      if (a.climb) {
        const y = climbPose(a.climb, 0, 1).y;
        assert.ok(y - last <= 0.035 && y - last >= -0.035);
        last = y;
        assert.equal(a.action, "攀下樹架");
      }
    }
    assert.equal(a.climb, undefined);
    assert.deepEqual(clone, w);
    assert.equal(canopyAt(w, p)?.uses, 1);
    assert.ok(!a.journal?.some((e) => e.kind === "登上樹架"));
  }
});
test("跨層診療與壓力，登頂後零壓力可存讀", () => {
  const { w, a, p } = start();
  a.health = 95;
  assert.match(edit(w, p, "治療"), /落地/);
  a.health = 100;
  while (a.climb!.elapsed < 91) tick(w);
  switchStudy(w);
  a.tension = 8;
  tick(w);
  assert.equal(a.tension, undefined);
  assert.deepEqual(save(w), w);
});
test("拒絕偽造的高度、折返、位置與在途重疊，保留舊地面存檔", () => {
  const { w, a } = start();
  for (const patch of [
    { elapsed: 128 },
    { elapsed: -1 },
    { down: 10 },
    { site: 0 },
    { down: 0 },
    { recall: "true" },
  ]) {
    const snapshot = structuredClone(w);
    Object.assign(snapshot.animals.find((b) => b.id === a.id)!.climb!, patch);
    assert.throws(() => save(snapshot));
  }
  a.path = [a.p - 1];
  assert.throws(() => save(w));
  const old = demo("黑鳶");
  assert.deepEqual(old, save(old));
});
test("耐久耗盡後不再使用，棲地評估警示，維護後實際再次登頂", () => {
  const { w, a, p } = start();
  for (let i = 0; i < 11000 && canClimb(w, p); i++) tick(w);
  assert.equal(canopyAt(w, p)?.uses, 12);
  assert.equal(canClimb(w, p), false);
  const status = () => assess(w, a).rows.find((r) => r[0] === "攀爬空間")![2];
  assert.equal(status(), false);
  for (let i = 0; i < 1000 && changeCanopy(w, p, "維護"); i++) tick(w);
  assert.ok(status());
  assert.deepEqual(save(w), w);
  for (let i = 0; i < 2500 && canopyAt(w, p)!.uses < 13; i++) tick(w);
  assert.ok(canopyAt(w, p)!.uses >= 13);
});

import { prepare, relocate } from "../src/relocate.ts";
import { found } from "../src/federation.ts";
import { borrow } from "../src/finance.ts";
import { closeWard } from "../src/ward.ts";

test("跨園遷移：新建接收區保留樹架預算，取消不施工，檢疫後確實登架", () => {
  const w = demo("日本獼猴");
  w.open = false;
  assert.equal(borrow(w, 1800), "");
  assert.equal(found(w, 0), "");
  const before = structuredClone(w);
  assert.ok(relocate(w, 1, 1).error);
  const offer = prepare(w, 1, 1);
  assert.equal(offer.error, "");
  assert.deepEqual(w, before);
  const to = save(offer.world!);
  assert.equal(to.canopy?.builds, 1);
  assert.equal(before.peers![0].cash - to.cash, offer.setup! + offer.care!);
  const ward = to.vet!.ward!;
  for (let i = 0; i < 3000 && ward.stable < ward.duration; i++) {
    tick(to);
    assert.ok(!to.animals[0].climb);
  }
  assert.equal(closeWard(to), "");
  for (let i = 0; i < 2000 && !to.animals[0].landed; i++) tick(to);
  assert.ok(to.animals[0].landed);
  assert.deepEqual(save(to), to);
  const busy = start();
  assert.equal(borrow(busy.w, 1800), "");
  assert.equal(found(busy.w, 0), "");
  assert.match(prepare(busy.w, 1, busy.a.id).error, /地面/);
});

import { decks, planDeck } from "../src/canopyDeck.ts";
test("樹架觀景線：預覽無扣款，維持圈舍邊界，遊客實際登臺並記錄攀爬", () => {
  const w = demo("臺灣獼猴"),
    p = 141;
  const before = structuredClone(w);
  const offer = planDeck(w, p);
  assert.deepEqual(w, before);
  assert.equal(offer.error, "");
  assert.equal(offer.cost, 300);
  const next = save(offer.next!);
  assert.equal(w.cash - next.cash, offer.cost);
  assert.deepEqual(decks(next, p), [offer.deck]);
  assert.equal(assess(next, next.animals[0]).boundary.length, 0);
  assert.ok(planDeck(next, p).error);
  for (let i = 0; i < 4500; i++) {
    tick(next);
    const last = next.land[offer.deck!].lastView;
    if (last && ["攀上樹架", "高臺觀望", "攀下樹架"].includes(last.action)) {
      assert.ok(next.land[offer.deck!].sightings! > 0);
      assert.deepEqual(save(next), next);
      return;
    }
  }
  assert.fail("新觀景臺未觀察到攀爬");
});
test("樹架觀景線：資金不足、樹架遺失，草地和現金都不變", () => {
  const w = demo("獅尾獼猴");
  w.cash = 299;
  const before = structuredClone(w);
  assert.ok(planDeck(w, 141).error);
  assert.ok(planDeck(w, 140).error);
  assert.deepEqual(w, before);
});

import { recruit, checkStatus } from "../src/vet.ts";
import { scheduleChecks } from "../src/rounds.ts";
test("巡檢登記保留，三種獼猴落地後獸醫才到場，依完成日排程", () => {
  for (const name of primates) {
    const { w, a } = start(name);
    assert.equal(recruit(w), "");
    assert.match(scheduleChecks(w, [a.id], 1), /已更新/);
    assert.equal(checkStatus(w, a), "等待落地");
    for (let i = 0; i < 2400 && !w.vet!.checks; i++) {
      if (a.climb) assert.notEqual(w.vet!.target, a.id);
      tick(w);
      if (w.time % 53 === 0) assert.deepEqual(save(w), w);
    }
    assert.ok(a.landed && a.landed < w.time);
    assert.equal(w.vet!.checks, 1);
    assert.equal(w.vet!.rounds![a.id].due, w.time + 600);
    assert.equal(w.vet!.history.at(-1)?.id, a.id);
    assert.deepEqual(save(w), w);
  }
});
