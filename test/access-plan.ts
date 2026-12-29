import { test } from "node:test";
import assert from "node:assert/strict";
import { gatePlan, blockedSites } from "../src/accessPlan.ts";
import { survey } from "../src/survey.ts";
import { decode } from "../src/archive.ts";
import { demo, edit, supply, tick, type World } from "../src/world.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function blocked() {
  const w = demo();
  assert.equal(edit(w, 64, "拆除"), "");
  assert.equal(edit(w, 64, "圍欄"), "");
  return load(w);
}
test("庫存未耗盡就標記中斷，施工預覽不改原園", () => {
  const w = blocked(),
    before = JSON.stringify(w);
  const spot = survey(w, "補給").find((s) => s.p === 96)!;
  assert.equal(spot.destination, "補給通道檢查");
  assert.equal(spot.level, 3);
  const plan = gatePlan(w);
  assert.deepEqual(plan.initial, [96]);
  assert.deepEqual(plan.changes, [{ tile: 66, stations: [96] }]);
  assert.equal(plan.cost, 45);
  assert.equal(JSON.stringify(w), before);
  w.cash = 44;
  assert.equal(gatePlan(w).reason, "資金不足");
  assert.deepEqual(gatePlan(w).blocked, [96]);
});
test("工作門完工後讀檔，員工可實際交貨，不重收施工費", () => {
  const w = blocked();
  w.land[96].stock = 3;
  assert.match(supply(w, 96), /無法接近/);
  const next = load(gatePlan(w).draft);
  assert.deepEqual(blockedSites(next), []);
  assert.equal(gatePlan(next).cost, 0);
  assert.equal(supply(next, 96), "");
  for (let i = 0; i < 450 && !next.keeper!.delivered; i++) tick(next);
  assert.ok(next.land[96].stock > 3);
});

import fixture from "./fixtures/outer-ring.json" with { type: "json" };
import { detourPlan } from "../src/accessPlan.ts";
import { setCircuit } from "../src/world.ts";

test("外環園有路仍需繞行，卸貨門另行確認、可負擔且不重複施工", () => {
  const w = load(fixture as unknown as World);
  assert.equal(blockedSites(w).length, 5);
  assert.equal(setCircuit(w, true), "");
  assert.deepEqual(blockedSites(w), []);
  const before = JSON.stringify(w);
  const alt = detourPlan(w);
  assert.equal(JSON.stringify(w), before);
  assert.equal(alt.cost, 180);
  assert.deepEqual(
    alt.changes.map((c) => c.tile),
    [58, 91, 148, 198],
  );
  assert.equal(detourPlan(load(alt.draft)).cost, 0);
  w.cash = 45;
  assert.equal(detourPlan(w).cost, 45);
});
