import { test } from "node:test";
import assert from "node:assert/strict";
import fixture from "./fixtures/outer-ring.json" with { type: "json" };
import {
  supplyOptions,
  projectSupply,
  supplyHorizon,
} from "../src/supplyStudy.ts";
import { gate, edit, tick, orders, setCircuit, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const park = () => load(fixture as unknown as World);
test("四案共用快照，租車通路不等於食臺不缺料，採用後從原時間開始", () => {
  const w = park(),
    initial = structuredClone(w);
  const plans = supplyOptions(w);
  assert.deepEqual(
    plans.map((p) => p.cost),
    [0, 135, 180, 360],
  );
  const data = plans.map(projectSupply);
  assert.deepEqual(w, initial);
  assert.equal(data[0].blocked.length, 5);
  assert.equal(data[2].blocked.length, 0);
  assert.ok(data[2].empty.length > 0);
  assert.equal(data[3].first, undefined);
  assert.ok(data[3].health! > data[0].health!);
  const next = load(plans[3].draft);
  assert.equal(next.time, w.time);
  assert.equal(next.cash, w.cash - 360);
  const manual = park();
  assert.equal(setCircuit(manual, true), "");
  for (const door of [58, 91, 148, 198])
    assert.equal(edit(manual, door, "工作門"), "");
  assert.deepEqual(next, manual);
  assert.equal(next.keeper!.cart!.drops, 0);
  for (let i = 0; i < supplyHorizon; i++) tick(next);
  assert.equal(next.cash, data[3].cash);
  assert.equal(next.keeper!.delivered - w.keeper!.delivered, data[3].drops);
  assert.deepEqual(load(next), next);
});
test("預算不足不透支，已有推車不重複計費，退車途中只看現況", () => {
  const w = park();
  w.cash = 44;
  assert.equal(supplyOptions(w).length, 1);
  w.cash = 225;
  const p = supplyOptions(w).at(-1)!;
  assert.equal(p.cost, 225);
  assert.equal(p.doors.length, 1);
  w.cash = 4398;
  assert.equal(setCircuit(w, true), "");
  assert.deepEqual(
    supplyOptions(w).map((p) => p.cost),
    [0, 180],
  );
  assert.equal(setCircuit(w, false), "");
  assert.equal(supplyOptions(w).length, 1);
});
test("運送途中租車保留訂單，預覽不清掉原任務", () => {
  const w = park();
  for (let i = 0; i < 500 && w.keeper!.job === null; i++) tick(w);
  const job = w.keeper!.job;
  assert.notEqual(job, null);
  const draft = load(supplyOptions(w).find((p) => p.rent)!.draft);
  assert.equal(w.keeper!.job, job);
  assert.equal(orders(draft.keeper!)[0], job);
  assert.equal(draft.keeper!.cart!.load, 0);
});

import {toggleDepot, orderLot} from "../src/depot.ts";
import {projectionTicks} from "../src/supplyStudy.ts";
test("四種入口倉政策不改在途訂單，停自動時解除提前訂貨，預覽不動原園",()=>{
  const w=park();
  assert.equal(projectionTicks(w),supplyHorizon);
  assert.match(toggleDepot(w),/回到入口/);
  for (let i=0;i<1500 && (w.keeper!.p!==gate || w.keeper!.t || w.keeper!.job!==null);i++) tick(w);
  assert.equal(toggleDepot(w),"");
  w.depot!.ahead=true;
  assert.equal(orderLot(w), "");
  const before=structuredClone(w);
  const choices=supplyOptions(w).slice(0,4);
  assert.equal(projectionTicks(w),3600);
  assert.equal(new Set(choices.map(p=>[p.draft.depot!.auto,!!p.draft.depot!.mutualAid].join())).size,4);
  for(const plan of choices){
    const v=load(plan.draft);
    assert.deepEqual(v.depot!.order,before.depot!.order);
    assert.equal(v.depot!.ahead,v.depot!.auto?true:undefined);
    assert.equal(v.time,w.time);
    assert.equal(v.cash,w.cash);
    assert.equal(plan.cost,0);
  }
  assert.deepEqual(w,before);
  assert.equal(toggleDepot(w),"");
  assert.equal(projectionTicks(w),supplyHorizon);
  assert.ok(!supplyOptions(w).some(p=>p.name.includes("互助")));
});
