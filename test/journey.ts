import { test } from "node:test";
import assert from "node:assert/strict";
import { newPark, replay } from "../src/regions.ts";
import { chapters, limits, regions, tasks } from "../src/expedition.ts";
import {
  tick,
  hire,
  edit,
  gate,
  near,
  links,
  type Species,
  type World,
} from "../src/world.ts";
import { begin } from "../src/family.ts";
import { phases, expand, foxDens } from "../src/blueprint.ts";
import {
  commission,
  establish,
  exhibit,
  reserve,
  nextTask,
  supplies,
} from "../src/institute.ts";
import { decode } from "../src/archive.ts";
const copy = (world: World) =>
  decode(JSON.stringify({ date: "2026-12-30", world })).world;
function wait(w: World, condition: () => boolean, limit: number) {
  for (let i = 0; !condition() && i < limit; i++) tick(w);
  assert.ok(
    condition(),
    JSON.stringify({
      t: w.time,
      goals: tasks(w),
      cash: w.cash,
      ward: w.institute?.current,
    }),
  );
}
function build(w: World, phase: number, fox = false) {
  const v = expand(w, phase, false, fox ? foxDens : phases);
  assert.ok(v.world, v.error);
  if (!phase) {
    hire(v.world, true);
    v.world.open = true;
    v.world.pricing.fee = 35;
  }
  return v.world;
}
function play(w: World) {
  const stage = w.expedition!.stage;
  if ([0, 1, 3, 5].includes(stage)) w = build(w, 0, stage === 3);
  if (stage === 1) {
    assert.equal(establish(w), "");
    assert.equal(exhibit(w, "錦鯉"), "");
  }
  if (stage === 2 || stage === 4) {
    const n: Species = stage === 2 ? "赤狐" : "異齒龍";
    establish(w);
    for (let j = 0; j < 15; j++) {
      const t = nextTask(w, n);
      if (!t) break;
      if (!w.institute!.materials) assert.equal(supplies(w), "");
      assert.equal(commission(w, n, t), "");
      wait(w, () => !w.institute!.current!.due, 200);
    }
    assert.equal(reserve(w, stage === 2 ? "放歸" : "保護區"), "");
  }
  if (stage === 3) {
    assert.equal(begin(w, 1, 2), "");
    assert.equal(begin(w, 3, 4), "");
  }
  if (stage === 5) {
    wait(w, () => w.cash >= 3500, 4500);
    w = build(w, 1);
  }
  wait(w, () => !!w.expedition!.result, 12500);
  assert.equal(w.expedition!.result, "過關", JSON.stringify(tasks(w)));
  assert.deepEqual(copy(w), w);
  return w;
}
test("生涯每站從空地實作任務，存讀後解鎖下一站，完結不能跳關", () => {
  let w = newPark("生涯", 0, 0, 2026);
  for (let i = 0; i < chapters.length; i++) {
    assert.equal(w.expedition!.history.length, i);
    assert.throws(() => replay(w, true));
    w = play(w);
    console.log(chapters[i][0], w.time, w.expedition!.score, w.cash);
    if (i < 5) w = replay(copy(w), true);
  }
  assert.throws(() => replay(w, true));
});
test("六類挑戰可於期限內完成，逾時維持舊園且原種子可重試", () => {
  for (let i = 0; i < 6; i++) {
    const trial = newPark("挑戰", i, i, 497);
    const w = play(trial);
    assert.ok(w.time <= limits[i]);
    const best = w.expedition!.best;
    const retry = replay(w);
    assert.equal(retry.expedition!.seed, 497);
    if (i === 0) {
      wait(retry, () => !!retry.expedition!.result, limits[i]);
      assert.equal(retry.expedition!.result, "逾時");
      assert.equal(retry.expedition!.best, best);
      assert.equal(retry.expedition!.score, 0);
      assert.deepEqual(copy(retry), retry);
    }
  }
});
test("八張生態地圖同種子重現，入口可達，模式及獎勵資料不可混用", () => {
  const snapshots = new Set<string>();
  for (let i = 0; i < regions.length; i++) {
    const w = newPark("沙盒", 0, i, 3932);
    assert.deepEqual(copy(w), newPark("沙盒", 0, i, 3932));
    assert.notDeepEqual(w.land, newPark("沙盒", 0, i, 491).land);
    assert.deepEqual(links(w, gate), near(gate));
    snapshots.add(JSON.stringify(w.land));
  }
  assert.equal(snapshots.size, regions.length);
  const w = newPark("生涯", 0, 0, 497);
  w.expedition!.rules = ["快速研究"];
  assert.throws(() => copy(w));
  assert.throws(() => newPark("生涯", 2, 3, 497));
});
test("沙盒開關獨立影響資金、資格、工時、降雨和需求傷害", () => {
  const w = newPark("沙盒", 0, 0, 497, [
    "創作資金",
    "快速研究",
    "自然陣雨",
    "福利保護",
    "節育",
  ]);
  assert.equal(w.cash, 1000000);
  assert.match(begin(w, 1, 2), /節育/);
  assert.equal(edit(w, 37, "赤狐"), "");
  establish(w);
  commission(w, "赤狐", "救援");
  assert.equal(w.institute!.current!.due, 45);
  wait(w, () => !!w.rainUntil, 1800);
  assert.equal(w.animals[0].health, 100);
  assert.equal(w.animals[0].hunger, 100);
  assert.deepEqual(copy(w), w);
});
