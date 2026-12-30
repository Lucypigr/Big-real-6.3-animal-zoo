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

import { BuildHistory } from "../src/plots.ts";
import { familySpace } from "../src/family.ts";
import { supply } from "../src/world.ts";

test("食臺移設拒絕使用中、預約配送、費用不足和無效地點，不先拆舊臺", () => {
  const w = demo("甲龍");
  const reject = () => {
    const before = structuredClone(w);
    assert.equal(trayDraft(w, 1, 157, 124), undefined);
    assert.deepEqual(w, before);
  };
  assert.equal(trayDraft(w, 1, 157, 7), undefined);
  assert.equal(trayDraft(w, 1, 96, 124), undefined);
  const cash = w.cash;
  w.cash = 99;
  reject();
  w.cash = cash;
  w.animals[0].path = [124];
  reject();
  w.animals[0].path = [];
  w.land[124].stock = 1;
  assert.equal(supply(w, 124), "");
  reject();
});

test("三座滿額園區移設、撤銷、重做，親子全程健康且成年結餘與預測一致", () => {
  for (const species of ["甲龍", "釘狀龍", "祖魯龍"] as const) {
    const w = demo(species);
    const history = new BuildHistory();
    const snapshot = structuredClone(w);
    const space = familySpace(w, w.animals[0]);
    assert.equal(space.space, space.demand);
    const plan = trialTrays(w, 1, 2);
    assert.ok(plan && plan.from !== undefined, species);
    assert.deepEqual(w, snapshot);
    const draft = trayDraft(w, 1, plan.tile, plan.from)!;
    assert.equal(draft.cash, w.cash - 100);
    assert.equal(draft.land[plan.from].type, "草地");
    assert.equal(draft.land[plan.from].stock, 0);
    assert.equal(draft.land[plan.tile].stock, 10);
    assert.equal(familySpace(draft, draft.animals[0]).space, space.space);
    history.record(w, JSON.stringify(w), draft);
    const undo = history.step(draft, "undo")!;
    assert.equal(JSON.stringify(undo), JSON.stringify(w));
    const next = history.step(undo, "redo")!;
    assert.equal(JSON.stringify(next), JSON.stringify(draft));
    assert.equal(begin(next, 1, 2), "");
    const real = decode(
      JSON.stringify({ world: next, date: "2026-12-30" }),
    ).world;
    let lowest = real.cash,
      delivered = 0,
      meals = 0;
    while (
      real.time < 30000 &&
      (!real.animals[2] || growth(real.animals[2], real.time).remaining)
    ) {
      const stock = real.land[plan.tile].stock;
      tick(real);
      if (real.land[plan.tile].stock > stock) delivered++;
      if (real.land[plan.tile].stock < stock) meals++;
      lowest = Math.min(lowest, real.cash);
      assert.ok(
        real.animals.every((a) => a.health === 100),
        species,
      );
    }
    assert.equal(growth(real.animals[2], real.time).stage, "成年");
    assert.equal(real.cash, plan.cash);
    assert.ok(lowest >= 0);
    assert.equal(lowest, plan.lowest);
    console.log(
      species,
      plan.from,
      plan.tile,
      meals,
      delivered,
      real.time,
      lowest,
      real.cash,
    );
    assert.ok(meals > 0, species);
    assert.ok(delivered > 0, species);
  }
});
