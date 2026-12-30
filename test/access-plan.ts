import { construction } from "../src/journal.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { gatePlan, blockedSites, supplyRisk } from "../src/accessPlan.ts";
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

test("施工前只報新增斷路，補給門與挖池合併計價，完成後實際卸貨", () => {
  const w = demo("細吻魚龍", false, true);
  const before = structuredClone(w);
  const plan = supplyRisk(w, 155, "池塘")!;
  assert.deepEqual(plan.lost, [114]);
  assert.equal(plan.cost, 80);
  assert.equal(plan.repair.cost, 45);
  assert.deepEqual(w, before);
  assert.deepEqual(blockedSites(plan.draft), [114]);
  assert.equal(plan.draft.cash, w.cash - 80);
  const next = load(plan.repair.draft);
  assert.equal(next.land[155].type, "池塘");
  assert.equal(next.land[69].type, "工作門");
  assert.equal(next.cash, w.cash - 125);
  assert.deepEqual(blockedSites(next), []);
  assert.equal(supply(next, 114), "");
  for (let i = 0; i < 1000 && next.land[114].stock <= 10; i++) tick(next);
  assert.ok(next.land[114].stock > 10);
  assert.equal(next.keeper!.delivered, 1);
  load(next);
});

test("不誤報可通行、已斷路或無法施工的格位，不能用同格工作門取代新圍欄", () => {
  const w = demo("細吻魚龍", false, true);
  assert.equal(supplyRisk(w, 155, "步道"), undefined);
  assert.equal(supplyRisk(w, 84, "池塘"), undefined);
  assert.equal(supplyRisk(w, 7, "池塘"), undefined);
  const plan = supplyRisk(w, 155, "圍欄")!;
  assert.equal(plan.repair.draft.land[155].type, "圍欄");
  assert.ok(plan.repair.changes.every((c) => c.tile !== 155));
  assert.equal(supplyRisk(plan.draft, 156, "池塘"), undefined);
  w.cash = 124;
  const short = supplyRisk(w, 155, "池塘")!;
  assert.deepEqual(short.repair.blocked, [114]);
  assert.match(short.repair.reason, /資金不足/);
  assert.equal(w.cash, 124);
  w.cash = 79;
  assert.equal(supplyRisk(w, 155, "池塘"), undefined);
});

test("舊園南岸四格已施工，重載後加門保留原水域和動物", () => {
  const w = demo("細吻魚龍", false, true);
  while (w.cash < 400 && w.time < 1500) tick(w);
  for (const p of [155, 156, 157, 158]) assert.equal(edit(w, p, "池塘"), "");
  const old = load(w);
  const { draft, cost, blocked } = gatePlan(old);
  assert.equal(cost, 45);
  assert.deepEqual(blocked, []);
  assert.equal(draft.cash, old.cash - 45);
  const expected = structuredClone(old);
  construction(expected, 69);
  assert.deepEqual(draft.animals, expected.animals);
  assert.ok(draft.animals.some((a) => a.journal?.at(-1)?.kind === "施工警戒"));
  for (const p of [155, 156, 157, 158])
    assert.equal(draft.land[p].type, "池塘");
  assert.equal(gatePlan(load(draft)).cost, 0);
});

import { shoreRepair } from "../src/shoreRepair.ts";
import { pondAccess } from "../src/world.ts";
test("四面環水的食臺換岸保留面積、存讀和補給，保護天然水域與資金", () => {
  const w = demo("虹鱒");
  for (const p of [99, 100, 115, 126, 127, 128, 129])
    assert.equal(edit(w, p, "池塘"), "");
  assert.deepEqual(gatePlan(w).blocked, [114]);
  const before = structuredClone(w);
  const q = shoreRepair(w, 114)!;
  assert.deepEqual(w, before);
  const next = load(q.next);
  assert.equal(q.cost, 90);
  assert.equal(next.cash, w.cash - 90);
  assert.equal(pondAccess(w, 82).cells.size, pondAccess(next, 82).cells.size);
  assert.deepEqual(blockedSites(next), []);
  assert.equal(shoreRepair(next, 114), undefined);
  w.cash = 89;
  assert.equal(shoreRepair(w, 114), undefined);
  w.cash = before.cash;
  for (const p of [113, 115, 99, 129]) w.land[p].naturalPond = true;
  assert.equal(shoreRepair(w, 114), undefined);
});
