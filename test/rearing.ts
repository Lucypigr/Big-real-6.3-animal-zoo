import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, toolCost } from "../src/world.ts";
import { begin } from "../src/family.ts";
import { decode } from "../src/archive.ts";
import { projectRearing, trialTrays, trayDraft } from "../src/rearing.ts";
import { growth } from "../src/growth.ts";

test("預測不改現況，拒絕無效配對和空間不足", () => {
  const w = demo("細吻魚龍"),
    before = structuredClone(w);
  assert.match(projectRearing(w, 1, 2).error, /擴充 5 格/);
  assert.match(projectRearing(w, 1, 1).error, /雌雄/);
  assert.match(projectRearing(w, 1, -1).error, /找不到/);
  assert.deepEqual(w, before);
});
test("試算能辨識有存糧仍無法及時取食，實際施工、讀檔與成年財務符合預測", () => {
  const w = demo("南非劍羚"),
    snapshot = structuredClone(w);
  const base = projectRearing(w, 2, 1);
  assert.ok(base.warning && base.warning.hunger > 90 && base.warning.stock > 0);
  assert.ok(base.minHealth < 50);
  const plan = trialTrays(w, 1, 2);
  assert.deepEqual(w, snapshot);
  assert.ok(plan);
  assert.equal(plan.health, 100);
  assert.equal(trayDraft(w, 1, 7), undefined);
  const build = trayDraft(w, 1, plan.tile)!;
  assert.equal(build.cash, w.cash - toolCost("食臺"));
  assert.equal(trayDraft(build, 1, plan.tile), undefined);
  assert.equal(begin(build, 2, 1), "");
  assert.match(projectRearing(build, 1, 2).error, /已有/);
  const real = decode(
    JSON.stringify({ world: build, date: "2026-12-30" }),
  ).world;
  let lowest = real.cash;
  while (
    real.time < 20000 &&
    (!real.animals[2] || growth(real.animals[2], real.time).remaining)
  ) {
    tick(real);
    lowest = Math.min(lowest, real.cash);
    assert.ok(real.animals.every((a) => a.health === 100));
  }
  assert.equal(growth(real.animals[2], real.time).stage, "成年");
  assert.equal(real.cash, plan.cash);
  assert.equal(lowest, plan.lowest);
  assert.deepEqual(w, snapshot);
});
