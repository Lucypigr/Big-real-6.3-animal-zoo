import { bookWaterVisits, recruit, revoke } from "../src/vet.ts";
import { survey } from "../src/survey.ts";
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
  assert.equal(w.animals[0].waterInjury, undefined);
  assert.deepEqual(load(w), w);
});

function waterPatients() {
  const w=park(false);
  hire(w,true);
  w.open=true;
  run(w,1000);
  assert.ok(w.animals.every(a=>!a.waterInjury));
  run(w,100);
  assert.deepEqual(w.animals.filter(a=>a.waterInjury).map(a=>a.id),[1,2]);
  assert.equal(connect(w,34,12),"");
  assert.equal(connect(w,40,36),"");
  run(w,600);
  assert.deepEqual(w.utilities!.waterLoss,{});
  assert.equal(recruit(w),"");
  w.vet!.auto=false;
  return load(w);
}

test("復供後仍追蹤受損個體，工作區阻擋、重試、撤銷、去重及兩尾實診",()=>{
  const w=waterPatients(),v=w.vet!;
  assert.equal(survey(w,"檢疫").filter(r=>r.detail.includes("水質受損")).length,2);
  assert.ok(care(w,w.animals[0]).issues.some(s=>s.includes("水質追蹤")));
  v.zone="東區";
  assert.equal(bookWaterVisits(w).blocked.length,2);
  assert.deepEqual(v.orders,[]);
  v.zone="全園";
  assert.deepEqual(bookWaterVisits(w),{added:2,existing:0,blocked:[]});
  revoke(w,2);
  assert.deepEqual(bookWaterVisits(w),{added:1,existing:1,blocked:[]});
  assert.deepEqual(v.orders,[1,2]);
  run(w,20);
  assert.equal(v.target,1);
  assert.deepEqual(bookWaterVisits(w),{added:0,existing:2,blocked:[]});
  const mid=load(w);
  run(mid,830);
  run(w,830);
  assert.deepEqual(mid,w);
  assert.equal(v.stock,0);
  assert.equal(v.treatments,2);
  assert.deepEqual(v.history.map(r=>r.waterInjury?.at),[1100,1100]);
  const bad=structuredClone(w);
  bad.vet!.history[0].waterInjury!.at=1900;
  assert.throws(()=>load(bad));
  assert.deepEqual(v.history.map(r=>r.finding),["水質受損","水質受損"]);
  assert.deepEqual(v.orders,[]);
  assert.ok(w.animals.every(a=>!a.waterInjury && a.health===100));
  assert.deepEqual(load(w),w);
});

test("水質事件驗證時間、位置和缺損，手動治療解除候診，舊檔不推測病因",()=>{
  const w=waterPatients(),a=w.animals[0];
  for(const patch of [{at:w.time+100},{at:101},{cell:-1},{cell:w.land.length},{loss:50},{loss:59.5},{loss:105}]){
    const bad=structuredClone(w);
    Object.assign(bad.animals[0].waterInjury!,patch);
    assert.throws(()=>load(bad));
  }
  const old=structuredClone(w);
  delete old.animals[0].waterInjury;
  assert.equal(bookWaterVisits(load(old)).added,1);
  bookWaterVisits(w);
  assert.equal(edit(w,a.p,"治療"),"");
  assert.equal(a.waterInjury,undefined);
  assert.deepEqual(w.vet!.orders,[2]);
  assert.equal(w.vet!.history.at(-1)!.outcome,"手動接手");
  assert.equal(w.vet!.history.at(-1)!.finding,"水質受損");
  assert.equal(w.vet!.stock,2);
  assert.deepEqual(load(w),w);
});

test("舊園缺損不是五的倍數，後續傷害、重載與手動治療仍可完成",()=>{
  const w=park(false);
  run(w,100);
  const fish=w.animals[0];
  for(const p of Object.keys(w.utilities!.waterLoss))w.utilities!.waterLoss[+p]=54;
  const old=load(w);
  run(old,100);
  const hit=load(old);
  assert.equal(hit.animals[0].waterInjury!.loss,59);
  assert.equal(edit(hit,hit.animals[0].p,"治療"),"");
  assert.equal(load(hit).animals[0].waterInjury,undefined);
  assert.equal(fish.health,100);
});
