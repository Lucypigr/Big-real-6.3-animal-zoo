import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, tick, edit, type World } from "../src/world.ts";
import { setMixing, divert, mixingText } from "../src/mixing.ts";
import { openLedger, statement } from "../src/finance.ts";
import { assess } from "../src/welfare.ts";
import { decode } from "../src/archive.ts";
function reload(world: World) {
  return decode(JSON.stringify({ world, date: "2026-12-30" })).world;
}
function run(w: World, n: number) {
  for (let i = 0; i < n; i++) tick(w);
}
function park(trap = false) {
  const w = fresh();
  openLedger(w);
  assert.equal(setMixing(w, "風險管理"), "");
  if (trap)
    for (const p of [81, 67, 97, 68, 84, 98])
      assert.equal(edit(w, p, "圍欄"), "");
  assert.equal(edit(w, 82, "異齒龍"), "");
  assert.equal(edit(w, trap ? 83 : 84, "梅花鹿"), "");
  return w;
}
test("預設保留隔離，草食共棲不放行獵食者，封閉後可退回分隔模式", () => {
  const w = fresh();
  assert.equal(edit(w, 81, "梅花鹿"), "");
  assert.match(edit(w, 85, "平原斑馬"), /分隔/);
  assert.equal(setMixing(w, "草食共棲"), "");
  assert.equal(edit(w, 85, "平原斑馬"), "");
  assert.match(edit(w, 87, "異齒龍"), /分隔/);
  assert.match(setMixing(w, "分隔"), /隔開/);
  for (const p of [80, 82, 66, 96]) assert.equal(edit(w, p, "圍欄"), "");
  assert.equal(setMixing(w, "分隔"), "");
  assert.match(edit(w, 82, "拆除"), /隔離/);
  assert.equal(reload(w).land[82].type, "圍欄");
});
test("開闊地逃避與追逐按實際移動結算，分流費入帳且冷靜期間重載不重扣", () => {
  const w = park();
  assert.ok(assess(w, w.animals[1]).issues.some((s) => s.includes("獵食者")));
  run(w, 60);
  assert.equal(w.animals[1].action, "逃避");
  assert.notEqual(w.animals[1].p, 84);
  assert.equal(w.animals[0].action, "追逐");
  const r = reload(w),
    cash = w.cash;
  assert.equal(divert(r), "");
  assert.ok(divert(r));
  assert.equal(r.cash, cash - 30);
  assert.equal(statement(r).delta("safety"), 30);
  run(r, 150);
  assert.equal(reload(r).mixing?.injuries, 0);
  assert.equal(r.mixing?.alerts.length, 0);
});
test("封死退路時先完整預警六秒，接觸後受傷一次，接受治療可復原", () => {
  const w = park(true);
  run(w, 69);
  assert.equal(w.animals[1].health, 100);
  assert.match(mixingText(w), /受傷風險/);
  const r = reload(w);
  tick(r);
  assert.equal(r.mixing?.injuries, 1);
  assert.ok(r.animals[1].health < 100);
  const b = reload(r);
  assert.equal(edit(b, 83, "治療"), "");
  run(b, 50);
  assert.equal(b.animals[1].health, 100);
  assert.equal(reload(b).mixing?.injuries, 1);
});
test("追逐無法越過封閉圍欄，存檔拒絕未知個體", () => {
  const w = park();
  run(w, 10);
  const b = reload(w);
  b.mixing!.alerts[0].target = 999;
  assert.throws(() => reload(b));
  const c = fresh();
  setMixing(c, "風險管理");
  for (const p of [81, 83, 67, 97]) assert.equal(edit(c, p, "圍欄"), "");
  edit(c, 82, "異齒龍");
  edit(c, 84, "梅花鹿");
  run(c, 200);
  assert.equal(c.animals.length, 2);
  assert.equal(c.mixing?.alerts.length, 0);
  assert.equal(c.mixing?.injuries, 0);
});

import { ParkClock } from "../src/clock.ts";
import { boundaryPark } from "../src/partition.ts";
import { newThreat } from "../src/mixing.ts";

test("追逐預警可在四倍速低幀率中斷，存讀後繼續不重播或重複扣款",()=>{
 const original=boundaryPark(fresh(),"獵豹").world!;
 assert.equal(reload(original).mixing!.pauseOnAlert,undefined);
 original.mixing!.pauseOnAlert=true;
 const w=reload(original),clock=new ParkClock(0);
 let paused=false;
 function step(){
  tick(w);
  if(w.mixing!.pauseOnAlert && newThreat(w))paused=true;
 }
 assert.equal(clock.advance(3000,4,step,()=>paused),0);
 assert.equal(paused,true);
 assert.equal(w.time,w.mixing!.alerts[0].since);
 assert.equal(w.mixing!.injuries,0);
 const at=w.time;
 clock.advance(8000,0,step);
 assert.equal(w.time,at);
 paused=false;
 clock.advance(8025,4,step,()=>paused);
 assert.equal(paused,false);
 assert.equal(w.time,at+1);
 const restored=reload(w),cash=restored.cash;
 assert.equal(divert(restored),"");
 assert.ok(divert(restored));assert.equal(restored.cash,cash-30);
 assert.deepEqual(reload(restored),restored);
 const bad=JSON.parse(JSON.stringify(restored));bad.mixing.pauseOnAlert="true";
 assert.throws(()=>reload(bad));
});

test("雙鱸需要明確啟用，分隔失敗保留模式，異種不替代同種魚群", async () => {
  const {demo} = await import("../src/world.ts");
  const {neighbours} = await import("../src/shoaling.ts");
  const w = demo("河鱸");
  const cash = w.cash;
  assert.match(edit(w,81,"黃鱸"),/分隔/);
  assert.equal(w.cash,cash);
  assert.equal(setMixing(w,"雙鱸共棲"),"");
  assert.equal(edit(w,81,"黃鱸"),"");
  assert.equal(w.cash,cash-225);
  assert.equal(neighbours(w,w.animals[3]).length,0);
  assert.match(edit(w,83,"玻璃梭鱸"),/分隔/);
  assert.match(setMixing(w,"分隔"),/隔開/);
  assert.equal(reload(w).mixing?.mode,"雙鱸共棲");
  assert.match(mixingText(w),/擴池 3 格/);
  for(const p of [126,127,128])assert.equal(edit(w,p,"池塘"),"");
  assert.match(mixingText(w),/12\/12 格/);
  assert.equal(setMixing(w,"風險管理"),"");
  assert.match(setMixing(w,"草食共棲"),/隔開/);
});

test("雙鱸隊首被圍時逐格讓路，兩岸供食及巡診在讀檔後繼續", async () => {
  const { perchPond } = await import("../src/mixing.ts");
  const { recruit, request } = await import("../src/vet.ts");
  const w = perchPond();
  for (const p of [81, 83, 97]) assert.equal(edit(w, p, "黃鱸"), "");
  assert.match(mixingText(w), /擴池 8 格/);
  assert.equal(recruit(w), "");
  w.vet!.auto = false;
  for (const id of [4, 1]) assert.equal(request(w, id), "");
  run(w, 151);
  const r = reload(w);
  const fed = new Set<number>();
  for (let i = 151; i < 1500; i++) {
    tick(r);
    for (const a of r.animals) if (a.action === "進食") fed.add(a.id);
  }
  assert.equal(fed.size, 9);
  assert.deepEqual(r.vet!.history.map(h => h.id), [4, 1]);
  assert.ok(r.keeper!.delivered > 0);
});

import { recruit, request } from "../src/vet.ts";
import { visitQuote } from "../src/vetAccess.ts";

test("混養接觸受傷後，獸醫換區並通過工作門治療，不解除動物隔離", () => {
  const w = park(true);
  run(w, 70);
  assert.equal(w.mixing?.injuries, 1);
  assert.equal(recruit(w), "");
  w.vet!.auto = false;
  w.vet!.zone = "西區";
  assert.equal(visitQuote(w, 2).outside, true);
  assert.match(request(w, 2), /工作區/);
  w.vet!.zone = "東區";
  assert.match(request(w, 2), /無法到達/);
  const plan = visitQuote(w, 2);
  assert.equal(plan.outside, false);
  assert.equal(plan.cost, 45);
  assert.equal(plan.booked, undefined);
  const next = reload(plan.draft!);
  assert.equal(request(next, 2), "");
  let crossed = false;
  for (let i = 0; i < 600 && next.vet!.orders.length; i++) {
    tick(next);
    if (next.vet!.staff.p === plan.doors[0]) crossed = true;
    assert.ok(next.animals.every(a => [82, 83].includes(a.p)));
  }
  assert.ok(crossed);
  assert.equal(next.vet!.treatments, 1);
  assert.equal(reload(next).animals[1].health, 100);
});

import { partition } from "../src/partition.ts";
import { catalog, demo, type Species } from "../src/world.ts";
import { approachingTray, feedFor, trayMenus, type Feed } from "../src/trayMenu.ts";
import { mixedProvisions, traySlot } from "../src/provisions.ts";
import { NullEngine, Scene, StandardMaterial, TransformNode } from "@babylonjs/core";

test("各示範園至少一座食臺可達，水龜與魚類飼料分開辨認", () => {
  assert.equal(feedFor("佛羅里達紅腹龜"), "植物");
  assert.equal(feedFor("北美地圖龜"), "魚料");
  assert.equal(feedFor("錦鯉"), "顆粒");
  for (const s of Object.keys(catalog) as Species[]) {
    const menus = trayMenus(demo(s));
    assert.ok(menus.size, s);
    for (const menu of menus.values()) assert.deepEqual(menu, [feedFor(s)], s);
  }
});

test("雙區演練園依通道共用食臺，隔開後各吃一種，讀檔後逐份扣庫存", () => {
  const w = boundaryPark(fresh(), "異齒龍").world!;
  const menus = trayMenus(w);
  for (const p of [79,85]) assert.deepEqual(menus.get(p), ["植物","魚料"]);
  assert.deepEqual(trayMenus({...w, animals: [...w.animals].reverse()}), menus);
  const separate = trayMenus(partition(w).world!);
  assert.deepEqual(separate.get(79), ["魚料"]);
  assert.deepEqual(separate.get(85), ["植物"]);
  run(w,456);
  const atTray = (park: World) => feedFor(park.animals.find(a => approachingTray(park,a) === 85)!.species);
  assert.equal(atTray(w),"魚料");
  tick(w);
  assert.equal(w.land[85].stock,9);
  run(w,151);
  const restored = reload(w);
  assert.equal(atTray(restored),"植物");
  tick(restored);
  assert.equal(restored.land[85].stock,8);
  assert.equal(edit(restored,85,"補料"),"");
  assert.equal(restored.land[85].stock,18);
});

test("混養盤從空臺到滿臺切換下一份，不增生網格或多顯示庫存", () => {
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine);
    const material = new StandardMaterial("test",scene);
    const menu: Feed[] = ["植物","魚料"];
    const serve = mixedProvisions(scene,new TransformNode("tray",scene),material,material,false,menu);
    const meshes = scene.meshes.length;
    for (let n=0;n<=20;n++) for (const arriving of [undefined,...menu]) {
      serve(n,false,arriving);
      const expected = Array.from({length:n},(_,i)=> i===n-1 && arriving ? arriving : menu[i%2]);
      assert.equal(scene.meshes.length,meshes);
      for (const kind of menu) {
        const bins = scene.meshes.filter(m=>m.metadata.kind===kind);
        const next = bins.find(m=>m.name==="next ration")!;
        const indices = bins.reduce((total,m)=>total+(m.isEnabled()?m.subMeshes[0].indexCount:0),0);
        assert.equal(indices,expected.filter(f=>f===kind).length*next.getTotalIndices());
        if (next.isEnabled()) {
          const slot = traySlot(n-1);
          assert.equal(next.position.x,slot.x);
          assert.equal(next.position.z,slot.z);
        }
      }
    }
  } finally { engine.dispose(); }
});
