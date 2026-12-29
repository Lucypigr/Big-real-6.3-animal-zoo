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
