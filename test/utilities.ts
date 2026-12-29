import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { expand } from "../src/blueprint.ts";
import { care } from "../src/care.ts";
import { openLedger, statement } from "../src/finance.ts";
import { establish, commission } from "../src/institute.ts";
import { teaReport, teaRoute } from "../src/tea.ts";
import { fresh, hire, gate, tick, type World, edit } from "../src/world.ts";
import {
  upgrade,
  breaker,
  network,
  supplied,
  dismantle,
  pipePlan,
  connect,
  recharge,
  chargeTicks,
  lifespan,
  maintenance,
} from "../src/utilities.ts";
function load(w: World) {
  return decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
}
function run(w: World, n: number) {
  for (let i = 0; i < n; i++) tick(w);
}
function park(links = true) {
  const w = expand(fresh(), 0).world!;
  openLedger(w);
  assert.equal(upgrade(w, 0), "");
  if (links)
    for (const site of network(w)!.sites) {
      const q = pipePlan(w, site.p);
      if (q) assert.equal(connect(w, site.p, q.cost), "");
    }
  return w;
}
test("埋管實際經道路連接同高池，拆線、重接及存讀時不沿用舊網絡", () => {
  const w = park(false);
  assert.ok(supplied(w, 6));
  assert.equal(supplied(w, 34), false);
  assert.deepEqual(pipePlan(w, 34), { path: [50], cost: 12 });
  const before = structuredClone(w);
  assert.ok(connect(w, 34, 0));
  assert.deepEqual(w, before);
  assert.equal(connect(w, 34, 12), "");
  assert.equal(supplied(w, 48), true);
  assert.ok(connect(w, 34, 12));
  assert.equal(connect(w, 40, 36), "");
  assert.equal(network(w)?.water, 5);
  assert.equal(dismantle(w, 39), "");
  assert.equal(supplied(w, 40), false);
  assert.equal(supplied(w, 48), true);
  assert.deepEqual(pipePlan(w, 40), { path: [39], cost: 12 });
  const restored = load(w);
  assert.deepEqual(restored, w);
  assert.equal(connect(restored, 40, 12), "");
  assert.equal(supplied(restored, 40), true);
  assert.equal(supplied(w, 40), false);
});
test("研究站優先，超載茶屋斷供後擴容，經費只按使用量累計", () => {
  const w = park();
  assert.equal(establish(w), "");
  assert.equal(network(w)?.demandWater, 7);
  assert.equal(network(w)?.demandPower, 9);
  assert.equal(network(w)?.byCell.get(6)?.issue, "超出水量");
  assert.equal(teaRoute(w, gate), null);
  assert.equal(teaReport(w, 6).status, "水電中斷");
  run(w, 100);
  assert.equal(w.utilities!.billed, 12);
  assert.ok(upgrade(w, 0));
  assert.ok(upgrade(w, 2));
  assert.equal(upgrade(w, 1), "");
  assert.deepEqual(teaRoute(w, gate), [6]);
  run(w, 100);
  assert.equal(w.utilities!.billed, 28);
  assert.equal(statement(w)?.delta("utilities"), 120 + 12 + 36 + 180 + 28);
  assert.equal(statement(w)?.delta("research"), 260);
  assert.equal(statement(w)?.unclassified, 0);
  assert.deepEqual(load(w), w);
});
test("停機清除在途茶飲及排隊，不扣款不重賣，恢復後有新消費", () => {
  const w = park();
  w.open = true;
  hire(w, true);
  for (let i = 0; i < 600 && w.land[6].service < 8; i++) tick(w);
  assert.ok(w.land[6].service >= 8);
  const serving = w.land[6].queue[0];
  const sales = w.sales;
  breaker(w);
  tick(w);
  assert.equal(w.land[6].queue.length, 0);
  assert.equal(w.land[6].service, 0);
  assert.equal(w.guests.find((g) => g.id === serving)?.phase, 2);
  assert.deepEqual(load(w), w);
  run(w, 300);
  assert.equal(w.sales, sales);
  breaker(w);
  run(w, 500);
  assert.ok(w.sales > sales);
  assert.equal(w.sales, w.land[6].cups! * 12);
});
test("備援逐步耗盡，研究停機不消耗委託時間，復供完成原任務", () => {
  const w = park();
  establish(w);
  upgrade(w, 1);
  recharge(w);
  breaker(w);
  run(w, chargeTicks - 10);
  assert.equal(commission(w, "赤狐", "救援"), "");
  run(w, 10);
  assert.equal(w.utilities!.backup, 0);
  run(w, 200);
  assert.equal(w.institute!.current!.due! - w.time, 80);
  const resumed = load(w);
  assert.deepEqual(w, resumed);
  breaker(resumed);
  run(resumed, 80);
  assert.equal(resumed.institute!.current?.phase, "待檢疫");
  assert.equal(resumed.institute!.materials, 4);
});
test("斷水、池水污染、福利警告與實際健康損失，覆水後可治療", () => {
  const w = park(false);
  hire(w, true);
  const fish = w.animals.find((a) => a.species === "錦鯉")!;
  assert.ok(care(w, fish).issues.some((x) => x.includes("淨水泵")));
  run(w, 1100);
  assert.equal(w.utilities!.waterLoss[fish.p], 55);
  assert.ok(care(w, fish).issues.some((x) => x.includes("水質")));
  assert.equal(fish.health, 98);
  assert.equal(connect(w, 34, 12), "");
  run(w, 600);
  assert.equal(w.utilities!.waterLoss[fish.p], undefined);
  assert.equal(edit(w, fish.p, "治療"), "");
  assert.equal(fish.health, 100);
  assert.deepEqual(load(w), w);
});
test("檢修期限前後斷電與真實支出，損毀管線、帳單不能匯入", () => {
  const w = fresh();
  assert.equal(edit(w, 6, "茶屋"), "");
  upgrade(w, 0);
  run(w, lifespan);
  assert.equal(supplied(w, 6), false);
  assert.equal(w.utilities!.wear, lifespan);
  const restored = load(w);
  assert.equal(maintenance(restored), "");
  assert.equal(restored.cash, w.cash - 60);
  assert.equal(supplied(restored, 6), true);
  for (const change of [
    (s: World) => (s.utilities!.lines = [1, 1]),
    (s: World) => (s.utilities!.lines = [225]),
    (s: World) => (s.utilities!.power += 100),
    (s: World) => (s.utilities!.waterLoss[6] = 10),
    (s: World) => s.utilities!.billed++,
    (s: World) => (s.utilities!.backup = 9999),
  ]) {
    const bad = structuredClone(w);
    change(bad);
    assert.throws(() => load(bad));
  }
});

import { newPark } from "../src/regions.ts";
test("海岸原生水體無待機費，投放魚群後整池納管，沙盒可保護健康", () => {
  const w = newPark("沙盒", 0, 6, 497, ["福利保護"]);
  upgrade(w, 0);
  assert.equal(network(w)?.sites.length, 0);
  const pond = w.land.findIndex((c) => c.naturalPond);
  assert.ok(pond >= 0);
  assert.equal(edit(w, pond, "錦鯉"), "");
  assert.equal(network(w)?.sites.length, 1);
  assert.ok(network(w)!.sites[0].cells.length > 1);
  run(w, 1200);
  assert.ok(w.utilities!.waterLoss[pond] > 50);
  assert.equal(w.animals[0].health, 100);
  assert.deepEqual(load(w), w);
});
