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

import { enclosure } from "../tools/vet-enclosure.mjs";
import { openLedger } from "../src/finance.ts";
import { vetAccess, visitQuote } from "../src/vetAccess.ts";
import { recruit, request } from "../src/vet.ts";
import { fresh, links } from "../src/world.ts";

test("多重圍欄從入口接通同高岸線，原園不扣款，診察及存讀只用一份藥", () => {
  const w = enclosure("錦鯉", 2, true);
  openLedger(w);
  assert.equal(recruit(w), "");
  w.vet!.auto = false;
  assert.match(request(w, 1), /無法到達/);
  const prior = structuredClone(w);
  const plan = vetAccess(w, 1);
  assert.deepEqual(w, prior);
  assert.deepEqual(plan.path, [7, 22, 37, 52]);
  assert.deepEqual(plan.doors, [37, 52]);
  assert.equal(plan.cost, 90);
  const live = load(plan.draft!);
  assert.equal(live.cash, w.cash - 90);
  assert.equal(live.spent, w.spent + 90);
  assert.equal(
    live.finance!.totals.construction - w.finance!.totals.construction,
    90,
  );
  assert.equal(vetAccess(live, 1).cost, 0);
  assert.equal(request(live, 1), "");
  const steps = new Set<number>();
  while (live.time < 1500 && !live.vet!.progress) {
    tick(live);
    steps.add(live.vet!.staff.p);
  }
  assert.ok(live.vet!.progress);
  assert.ok(plan.doors.every((p) => steps.has(p)));
  assert.ok(links(live, live.vet!.staff.p).includes(live.animals[0].p));
  const copy = load(live);
  for (let i = 0; i < 40; i++) {
    tick(copy);
    tick(live);
  }
  assert.deepEqual(copy, live);
  assert.equal(copy.vet!.stock, 1);
  assert.equal(copy.vet!.treatments, 1);
  assert.equal(copy.animals[0].health, 100);
});

test("巡診施工不足一元不動工，繞行比增門優先，不可穿越水域", () => {
  const w = enclosure("錦鯉", 2);
  assert.ok(!vetAccess(w, 1).draft);
  recruit(w);
  assert.ok(!vetAccess(w, 99).draft);
  const broke = structuredClone(w);
  broke.cash = 89;
  const plan = vetAccess(broke, 1);
  assert.match(plan.reason, /尚缺 \$1/);
  assert.equal(plan.draft, undefined);
  assert.equal(broke.cash, 89);
  for (const door of [97, 112]) assert.equal(edit(w, door, "工作門"), "");
  const free = vetAccess(w, 1);
  assert.equal(free.cost, 0);
  assert.ok(free.path.length > 4);
  assert.ok(free.path.every((p) => w.land[p].type !== "池塘"));
  assert.equal(request(w, 1), "");
});

test("高岸不能隔高差診察，打通同高岸線才可預約", () => {
  const w = fresh();
  for (const p of [67, 68]) {
    assert.equal(edit(w, p, "升高"), "");
    assert.equal(edit(w, p, "池塘"), "");
  }
  assert.equal(edit(w, 67, "錦鯉"), "");
  recruit(w);
  assert.match(vetAccess(w, 1).reason, /同高岸線/);
  assert.ok(request(w, 1));
  assert.equal(edit(w, 52, "升高"), "");
  assert.equal(vetAccess(w, 1).path.at(-1), 52);
  assert.equal(request(w, 1), "");
});

test("只修通路未復供時，狹翼魚龍在治療後仍受獨立水質傷害", () => {
  const w = enclosure("狹翼魚龍", 1, true);
  assert.equal(recruit(w), "");
  w.vet!.auto = false;
  const live = vetAccess(w, 1).draft!;
  assert.equal(request(live, 1), "");
  while (live.time < 1201) tick(live);
  assert.equal(live.vet!.treatments, 1);
  assert.equal(live.vet!.stock, 1);
  assert.equal(live.animals[0].waterInjury?.at, 1200);
  assert.equal(live.animals[0].health, 98);
});

test("通路預約只加入新接通且區內的受傷個體，保留單純施工選項", () => {
  const w = enclosure("錦鯉", 2, true);
  assert.equal(edit(w, 67, "錦鯉"), "");
  for (let i = 0; i < 100; i++) tick(w);
  assert.equal(recruit(w), "");
  w.vet!.auto = false;
  w.vet!.zone = "西區";
  assert.equal(visitQuote(w, 1).outside, true);
  assert.equal(visitQuote(w, 1).booked, undefined);
  w.vet!.zone = "全園";
  const prior = structuredClone(w);
  const q = visitQuote(w, 1);
  assert.deepEqual(w, prior);
  assert.deepEqual(q.added, [1, 2]);
  assert.deepEqual(q.draft!.vet!.orders, []);
  const live = load(q.booked!);
  assert.deepEqual(live.vet!.orders, [1, 2]);
  assert.equal(live.cash, prior.cash - 90);
  assert.equal(visitQuote(live, 1).booked, undefined);
  assert.match(request(live, 2), /已安排/);
  for (let i = 0; i < 1200 && live.vet!.orders.length; i++) tick(live);
  assert.equal(live.vet!.treatments, 2);
  assert.equal(live.vet!.stock, 0);
  assert.deepEqual(live.vet!.orders, []);
});
