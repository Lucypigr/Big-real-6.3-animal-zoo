import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, edit, gate, tick, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import {
  recruit,
  course,
  dispatch,
  refill,
  outsource,
  requestBreak,
  closedForRepair,
  workTime,
  candidates,
} from "../src/personnel.ts";
import { statement } from "../src/finance.ts";
import { teaReport, teaRoute } from "../src/tea.ts";
import { forecast } from "../src/forecast.ts";

const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function advance(w: World, n: number) {
  while (n-- > 0) tick(w);
}
function until(w: World, goal: () => boolean, max = 2400) {
  for (let n = 0; n < max && !goal(); n++) tick(w);
  assert.ok(goal(), JSON.stringify([w.time, w.personnel]));
}
function equipped() {
  const w = demo();
  w.parties = true;
  assert.equal(edit(w, 21, "驛站"), "");
  assert.equal(recruit(w), "");
  return w;
}
test("舊園不自動啟用耗損。招募和培訓需資金，分班計薪，休班保留訓練進度", () => {
  let w = demo();
  advance(w, 1400);
  assert.ok(w.land[50].cups! > 12);
  assert.equal(w.personnel, undefined);
  assert.deepEqual(load(w), w);
  const low = { ...w, cash: 89 };
  assert.ok(recruit(low));
  assert.equal(low.personnel, undefined);
  w = demo();
  const start = w.cash;
  assert.equal(recruit(w), "");
  assert.ok(recruit(w));
  assert.equal(course(w), "");
  assert.ok(course(w));
  assert.equal(w.cash, start - 180);
  const a = w.personnel!;
  advance(w, 50);
  a.shift = "晚班";
  advance(w, 249);
  assert.equal(a.paid, 0);
  assert.equal(a.course, 50);
  assert.deepEqual(load(w), w);
  advance(w, 50);
  assert.ok(a.trained);
  assert.equal(a.paid, 16);
  assert.equal(workTime(a), 10);
  assert.equal(w.finance!.totals.wages, 180 + 16 + 60);
  assert.equal(statement(w)!.closing, w.cash);
});
test("停班茶屋故障不吞庫存，指定跨區檢修、在途存讀、抵達維修、收班回站休息後復工", () => {
  let w = demo();
  recruit(w);
  course(w);
  advance(w, 100);
  w.personnel!.shift = "停班";
  w.personnel!.zone = "東區";
  until(w, () => closedForRepair(w, 50));
  const before = w.sales;
  assert.match(teaReport(w, 50).status, /故障/);
  assert.equal(teaRoute(w, gate), null);
  advance(w, 200);
  assert.equal(w.sales, before);
  assert.equal(w.personnel!.paid, 16);
  w.personnel!.shift = "全天";
  advance(w, 100);
  assert.equal(w.personnel!.repairs, 0);
  assert.equal(dispatch(w, 50), "");
  assert.ok(dispatch(w, 50));
  until(w, () => w.personnel!.staff.p === 37 && w.personnel!.staff.t > 0);
  assert.match(edit(w, 37, "拆除"), /維護員/);
  assert.match(edit(w, 50, "拆除"), /維護員/);
  assert.ok(outsource(w, 50));
  w = load(w);
  w.personnel!.shift = "停班";
  assert.equal(requestBreak(w), "");
  until(w, () => w.personnel!.staff.work === 5);
  w = load(w);
  advance(w, 4);
  assert.equal(w.personnel!.stock, 3);
  tick(w);
  assert.equal(w.personnel!.stock, 2);
  assert.equal(w.personnel!.repairs, 1);
  assert.ok(!closedForRepair(w, 50));
  assert.equal(w.personnel!.rest, 60);
  until(w, () => w.personnel!.rest === 0);
  assert.equal(w.personnel!.staff.p, gate);
  assert.equal(w.personnel!.fatigue, 0);
  until(w, () => w.sales > before);
  assert.deepEqual(load(w), w);
});
test("兩站真實消耗與排隊改道，外包及補貨恢復營運，帳目與時薪一致", () => {
  let w = equipped();
  until(w, () => closedForRepair(w, 50) && closedForRepair(w, 21));
  assert.equal(w.personnel!.stock, 0);
  assert.equal(w.personnel!.repairs, 3);
  assert.match(w.personnel!.status, /缺零件/);
  const cups = w.sales,
    served = w.land[21].rested!;
  advance(w, 200);
  assert.equal(w.sales, cups);
  assert.equal(w.land[21].rested, served);
  w = load(w);
  const cash = w.cash;
  assert.equal(outsource(w, 21), "");
  assert.ok(outsource(w, 21));
  assert.equal(refill(w), "");
  assert.equal(w.cash, cash - 76);
  assert.ok(w.finance!.totals.maintenance >= 76);
  until(w, () => w.sales > cups && w.land[21].rested! > served);
  assert.ok(w.personnel!.repairs >= 4);
  assert.equal(w.personnel!.outsourced, 1);
  assert.equal(statement(w)!.closing, w.cash);
  assert.deepEqual(load(w), w);
});
test("停班工單跨日保留，優先級與區域約束有效，派工後禁止重複預約", () => {
  const w = equipped();
  const a = w.personnel!;
  a.shift = "停班";
  until(w, () => closedForRepair(w, 21) && closedForRepair(w, 50));
  a.priority = "茶屋優先";
  assert.deepEqual(candidates(w), [50, 21]);
  a.priority = "驛站優先";
  assert.deepEqual(candidates(w), [21, 50]);
  a.zone = "東區";
  assert.deepEqual(candidates(w), []);
  assert.equal(dispatch(w, 50), "");
  advance(w, 600);
  assert.deepEqual(load(w).personnel!.queue, [50]);
  assert.equal(a.hours, 0);
  a.shift = "全天";
  tick(w);
  assert.equal(a.staff.job, 50);
  assert.ok(dispatch(w, 50));
  assert.deepEqual(a.queue, []);
});
test("損壞人事資料拒收，低額採購與重複排休不改變帳目", () => {
  const w = equipped();
  until(w, () => !!w.personnel!.staff.t);
  assert.equal(requestBreak(w), "");
  assert.ok(requestBreak(w));
  const poor = { ...w, cash: 34 };
  assert.ok(refill(poor));
  assert.equal(poor.cash, 34);
  const before = structuredClone(w);
  forecast(w);
  assert.deepEqual(w, before);
  for (const alter of [
    (p: World) => (p.personnel!.staff.t = 1),
    (p: World) => (p.personnel!.staff.path[0] = 0),
    (p: World) => p.personnel!.stock++,
    (p: World) => p.personnel!.paid++,
    (p: World) => p.personnel!.queue.push(p.personnel!.staff.job!),
    (p: World) => (p.personnel!.course = 80),
    (p: World) => (p.personnel!.wear[gate] = 10),
    (p: World) => Reflect.set(p.personnel!, "priority", "偽造"),
  ]) {
    const p = structuredClone(w);
    alter(p);
    assert.throws(() => load(p));
  }
});
test("連續出勤疲勞達上限才回站休息，休息結束恢復士氣，不搶先啟動課程", () => {
  const w = equipped(),
    a = w.personnel!;
  until(
    w,
    () => a.fatigue >= 300 && a.staff.p === gate && a.staff.job === null,
  );
  assert.ok(course(w));
  const morale = a.morale;
  tick(w);
  assert.equal(a.rest, 59);
  assert.equal(a.status, "入口休息");
  assert.deepEqual(load(w), w);
  advance(w, 59);
  assert.equal(a.rest, 0);
  assert.equal(a.fatigue, 0);
  assert.equal(a.morale, Math.min(100, morale + 20));
  assert.equal(course(w), "");
  assert.deepEqual(load(w), w);
});

import { inspectFence, fencePressure } from "../src/personnel.ts";
import { riskRate } from "../src/safety.ts";
import { targets } from "../src/workzones.ts";

test("圍欄分段巡檢，停班累積門閂壓力，跨區工單在途重載只耗一組零件", () => {
  let w = demo();
  assert.ok(inspectFence(w,65));
  recruit(w);
  assert.ok(inspectFence(w,63));
  assert.ok(inspectFence(w,64));
  assert.equal(inspectFence(w,65),"");
  assert.ok(targets(w,"維護員").some(t=>t.p===65 && t.reachable));
  w.personnel!.shift="停班";
  w.personnel!.zone="東區";
  advance(w,99);
  assert.equal(w.personnel!.wear[65],undefined);
  advance(w,1);
  assert.ok(w.personnel!.wear[65]);
  assert.ok(inspectFence(w,65));
  assert.equal(w.personnel!.wear[66],undefined);
  until(w,()=>w.personnel!.wear[65]===12);
  assert.equal(fencePressure(w),3);
  assert.equal(riskRate(w)-riskRate({...w,personnel:undefined}),3);
  assert.ok(!candidates(w).includes(65));
  assert.equal(dispatch(w,65),"");
  assert.ok(dispatch(w,65));
  w.personnel!.shift="全天";
  advance(w,1);
  assert.equal(w.personnel!.staff.job,65);
  assert.ok(outsource(w,65));
  assert.ok(edit(w,65,"工作門"));
  w=load(w);
  until(w,()=>w.personnel!.staff.work>0);
  assert.ok(w.personnel!.stock===3 && w.personnel!.staff.p===50);
  until(w,()=>!w.personnel!.wear[65]);
  assert.equal(w.personnel!.stock,2);
  assert.equal(fencePressure(w),0);
  assert.deepEqual(load(w),w);
  assert.equal(inspectFence(w,65),"");
  assert.equal(w.personnel!.fences,undefined);
});

test("圍欄外包保留巡檢，改門取消指定與磨損，拒收錯誤座標、時間與偽造耗損",()=>{
  const w=demo();
  recruit(w);
  const a=w.personnel!;
  a.shift="停班";
  inspectFence(w,66);
  for(const fences of [{66:1},{64:0},{"066":0},null,[]]){
    assert.throws(()=>load({...w,personnel:{...a,fences} as any}));
  }
  a.wear[66]=12;
  assert.throws(()=>load(w));
  delete a.wear[66];
  advance(w,100);
  const cash=w.cash;
  assert.equal(outsource(w,66),"");
  assert.ok(outsource(w,66));
  assert.equal(w.cash,cash-40);
  assert.equal(a.fences?.[66],w.time);
  assert.deepEqual(load(w),w);
  advance(w,100);
  assert.equal(dispatch(w,66),"");
  assert.equal(edit(w,66,"工作門"),"");
  assert.deepEqual(a.queue,[]);
  assert.equal(a.fences,undefined);
  assert.equal(a.wear[66],undefined);
  assert.deepEqual(load(w),w);
});

test("雨天同段加速磨損，區內自動派工到場後恢復巡檢",()=>{
  const w=demo();
  recruit(w);
  inspectFence(w,65);
  const sunny=structuredClone(w);
  w.rainUntil=900;
  advance(w,100);
  advance(sunny,100);
  assert.equal(w.personnel!.wear[65],sunny.personnel!.wear[65]+1);
  until(w,()=>w.personnel!.staff.job===65);
  assert.ok(w.personnel!.wear[65]>=8);
  assert.deepEqual(load(w),w);
  until(w,()=>!w.personnel!.wear[65]);
  assert.equal(w.personnel!.fences?.[65],w.time);
  assert.deepEqual(load(w),w);
  advance(w,100);
  assert.ok(w.personnel!.wear[65]);
});
