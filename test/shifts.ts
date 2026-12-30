import { borrow } from "../src/finance.ts";
import { hireVendor } from "../src/vendor.ts";
import { amenityPlan } from "../src/amenities.ts";
import { upgradeInn } from "../src/inn.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  demo,
  hire,
  tick,
  edit,
  gate,
  supply,
  setCircuit,
  type World,
} from "../src/world.ts";
import { decode } from "../src/archive.ts";
import {
  paidSince,
  supportTeam, rewardTeam, enrollField, trainingStatus,
  toggleReserve, reservePay,
  pauseShift,
  setShift,
  roles,
  validShifts,
} from "../src/shifts.ts";
import { trainStaff } from "../src/staffSkill.ts";
import { cleaningPayroll, combineStops, enableCleaning, recruitCleaner } from "../src/cleaning.ts";
import { startWatch, alarm } from "../src/safety.ts";
import { recruit, request } from "../src/vet.ts";
import { establish } from "../src/institute.ts";
import { recruitGuide, planGuide, duty } from "../src/docent.ts";
import { toggleClerk, issue } from "../src/gift.ts";
import { statement } from "../src/finance.ts";
import { forecast } from "../src/forecast.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ date: "2026-12-30", world })).world;
function run(w: World, n: number) {
  while (n-- > 0) {
    tick(w);
    assert.ok(validShifts(w), "tick " + w.time);
  }
}
function until(w: World, f: () => boolean, n = 1500) {
  while (n-- > 0 && !f()) run(w, 1);
  assert.ok(f(), JSON.stringify(w.shifts));
}
test("舊園不自動入班、無職不開帳；早晚換班與疲勞、停薪及復工", () => {
  const w = demo();
  w.open = false;
  const old = structuredClone(w);
  assert.ok(setShift(w, "導覽員", "停班"));
  assert.deepEqual(reload(w), old);
  assert.equal(setShift(w, "補給員", "晚班"), "");
  run(w, 300);
  assert.equal(w.finance!.totals.wages, 0);
  run(w, 300);
  assert.equal(paidSince(w, "補給員"), 60);
  assert.equal(w.finance!.totals.wages, 60);
  assert.equal(w.shifts!.補給員!.fatigue, 300);
  setShift(w, "補給員", "早班");
  run(w, 60);
  assert.equal(w.shifts!.補給員!.fatigue, 0);
  assert.equal(w.shifts!.補給員!.worked, 300);
  run(w, 100);
  assert.equal(paidSince(w, "補給員"), 80);
  assert.equal(statement(w)!.delta("wages"), 20);
  assert.deepEqual(reload(w), w);
});
test("巡迴補給員完成在途交付才返程，保留候單和已計工時", () => {
  const w = demo();
  w.open = false;
  assert.equal(setCircuit(w, true), "");
  assert.equal(setShift(w, "補給員", "停班"), "");
  assert.equal(supply(w, 50), "");
  assert.equal(supply(w, 96), "");
  run(w, 25);
  assert.equal(w.keeper!.job, null);
  setShift(w, "補給員", "全天");
  until(w, () => w.keeper!.p !== gate);
  setShift(w, "補給員", "停班");
  until(w, () => !w.shifts!.補給員!.on);
  assert.equal(w.keeper!.p, gate);
  assert.equal(w.keeper!.delivered, 1);
  assert.equal(w.keeper!.requested, 96);
  assert.deepEqual(reload(w), w);
  setShift(w, "補給員", "全天");
  until(w, () => w.keeper!.delivered >= 2);
});
test("清潔員途中休息先交運，重載不重複交貨，休息後再派工", () => {
  const w = demo();
  enableCleaning(w);
  recruitCleaner(w);
  setShift(w, "清潔員", "停班");
  run(w, 320);
  assert.ok(w.cleaning!.created > 0);
  assert.equal(w.cleaning!.staff!.hours, 0);
  setShift(w, "清潔員", "全天");
  run(w, 30);
  assert.equal(pauseShift(w, "清潔員"), "");
  assert.ok(pauseShift(w, "清潔員"));
  run(w, 50);
  assert.ok(w.shifts!.清潔員!.closing);
  const copy = reload(w);
  run(w, 150);
  run(copy, 150);
  assert.deepEqual(copy, w);
  assert.equal(w.cleaning!.trips, 1);
  assert.equal(w.cleaning!.staff!.p, gate);
  assert.ok(!w.shifts!.清潔員!.on);
  const hours = w.cleaning!.staff!.hours;
  run(w, w.shifts!.清潔員!.rest);
  assert.equal(w.cleaning!.staff!.hours, hours);
  until(w, () => w.cleaning!.staff!.job !== null);
  assert.equal(paidSince(w, "清潔員"), 24);
});
test("保全停班不巡查，警報強制召回且救援薪資可對帳；獸醫保留排隊並完成巡診", () => {
  const w = demo();
  w.open = false;
  startWatch(w);
  recruit(w);
  setShift(w, "保全", "停班");
  setShift(w, "獸醫", "停班");
  assert.equal(request(w, w.animals[0].id), "");
  run(w, 250);
  assert.equal(w.watch!.rounds, 0);
  assert.equal(w.vet!.checks, 0);
  assert.equal(w.vet!.orders.length, 1);
  assert.equal(alarm(w), "");
  until(w, () => w.watch!.drills > 0);
  assert.ok(paidSince(w, "保全") > 0);
  assert.equal(w.finance!.totals.safety, paidSince(w, "保全") + 110);
  assert.equal(w.finance!.totals.vet, 0);
  setShift(w, "獸醫", "全天");
  until(w, () => w.vet!.target !== undefined);
  setShift(w, "獸醫", "停班");
  until(w, () => !w.shifts!.獸醫!.on);
  assert.equal(w.vet!.checks, 1);
  assert.equal(w.vet!.staff.p, gate);
  assert.equal(w.finance!.totals.vet, paidSince(w, "獸醫"));
  assert.deepEqual(reload(w), w);
});
test("售貨員停班完成收銀後休店，重新排班開張；導覽員完成一輪再下班", () => {
  const w = demo();
  edit(w, 36, "禮品店");
  toggleClerk(w, 36);
  establish(w);
  recruitGuide(w);
  planGuide(w, 52);
  duty(w);
  setShift(w, "售貨員", "停班");
  setShift(w, "導覽員", "停班");
  run(w, 100);
  assert.equal(w.retail!.hours, 0);
  assert.equal(w.docent!.hours, 0);
  setShift(w, "售貨員", "全天");
  setShift(w, "導覽員", "全天");
  until(w, () => w.docent!.arrived !== undefined);
  setShift(w, "導覽員", "停班");
  until(w, () => w.land[36].service > 0);
  setShift(w, "售貨員", "停班");
  until(w, () => !w.shifts!.售貨員!.on && !w.shifts!.導覽員!.on);
  assert.ok(w.retail!.income > 0);
  assert.equal(issue(w, 36), "換班休店");
  assert.equal(w.docent!.staff.p, gate);
  assert.equal(w.docent!.circuits, 1);
  assert.ok(w.docent!.income > 0);
  const hours = w.docent!.hours;
  run(w, 100);
  assert.equal(w.docent!.hours, hours);
  assert.deepEqual(reload(w), w);
});
test("八職同園跨日、警報、試算及不合法班表拒載", () => {
  const w = demo();
  enableCleaning(w);
  recruitCleaner(w);
  edit(w, 36, "禮品店");
  toggleClerk(w, 36);
  startWatch(w);
  recruit(w);
  establish(w);
  recruitGuide(w);
  planGuide(w, 52);
  duty(w);
  assert.equal(edit(w, 21, "驛站"), "");
  assert.equal(upgradeInn(w, 21), "");
  assert.equal(borrow(w,600),"");
  Object.assign(w,amenityPlan(w,23,"鮮果攤").world!);
  assert.equal(hireVendor(w,23),"");
  for (const r of roles) assert.equal(setShift(w, r, "全天"), "");
  run(w, 852);
  assert.equal(alarm(w), "");
  run(w, 948);
  assert.deepEqual(reload(w), w);
  const before = structuredClone(w);
  const sim = forecast(w)[0];
  assert.deepEqual(w, before);
  const copy = reload(w);
  copy.open = true;
  run(copy, 600);
  assert.equal(sim.net, copy.cash - w.cash);
  for (const patch of [
    { shift: "未知" },
    { rest: 61 },
    { fatigue: 401 },
    { worked: 0 },
    { base: 60 },
    { closing: true, on: false },
  ]) {
    const bad = structuredClone(w);
    Object.assign(bad.shifts!.補給員!, patch);
    assert.throws(() => reload(bad));
  }
});
test("連續全天出勤會先休息再恢復士氣，正常錯班可避免過勞", () => {
  const w = demo();
  w.open = false;
  assert.ok(supportTeam(w,"補給員"));
  setShift(w,"補給員","全天");
  assert.equal(supportTeam(w,"補給員"),"");
  const alternate = structuredClone(w);
  setShift(alternate,"補給員","早班");
  run(alternate,600);
  assert.equal(alternate.shifts!.補給員!.morale!.points,400);
  until(w,()=>!!w.shifts!.補給員!.morale!.recovering);
  const e = w.shifts!.補給員!;
  assert.ok(e.morale!.points < 160);
  assert.ok(supportTeam(w,"補給員"));
  until(w,()=>!e.on);
  const hours = e.worked;
  const copy = reload(w);
  until(w,()=>e.on);
  assert.equal(e.worked,hours+1);
  assert.ok(e.morale!.points >= 240);
  run(copy,w.time-copy.time);
  assert.deepEqual(copy,w);
});
test("團隊獎金入帳、冷卻、存讀與錯誤回復", () => {
  const w = demo();
  setShift(w,"補給員","全天");
  supportTeam(w,"補給員");
  const cash = w.cash;
  w.cash = 19;
  assert.equal(rewardTeam(w,"補給員"),"資金不足");
  w.cash = cash;
  assert.equal(rewardTeam(w,"補給員"),"");
  assert.equal(w.cash,cash-20);
  assert.equal(w.finance!.totals.wages,20);
  assert.equal(paidSince(w,"補給員"),0);
  const copy = reload(w);
  assert.ok(rewardTeam(copy,"補給員"));
  assert.deepEqual(copy,w);
  for(const patch of [{points:401},{awards:2},{recovering:true},{last:1},{start:-1}]){
    const bad = structuredClone(w);
    Object.assign(bad.shifts!.補給員!.morale!,patch);
    assert.throws(()=>reload(bad));
  }
  run(copy,600);
  assert.equal(rewardTeam(copy,"補給員"),"");
  assert.equal(copy.finance!.totals.wages,paidSince(copy,"補給員")+40);
  assert.deepEqual(reload(copy),copy);
});

test("八職同園士氣恢復期間保全優先處理警報，工資與獎金進入預測帳本", () => {
  const w = demo();
  enableCleaning(w);
  recruitCleaner(w);
  edit(w, 36, "禮品店");
  toggleClerk(w, 36);
  startWatch(w);
  recruit(w);
  establish(w);
  recruitGuide(w);
  planGuide(w, 52);
  duty(w);
  assert.equal(edit(w, 21, "驛站"), "");
  assert.equal(upgradeInn(w, 21), "");
  assert.equal(borrow(w,600),"");
  Object.assign(w,amenityPlan(w,23,"鮮果攤").world!);
  assert.equal(hireVendor(w,23),"");
  for (const r of roles) assert.equal(setShift(w, r, "全天"), "");

  for (const r of roles) {
    assert.equal(supportTeam(w,r),"");
    assert.equal(rewardTeam(w,r),"");
  }
  for (let i=0;i<3600;i++) {
    if (w.shifts!.保全!.morale!.recovering && !w.shifts!.保全!.on && alarm(w)==="") break;
    run(w,1);
  }
  assert.ok(w.watch!.incident);
  assert.equal(w.shifts!.保全!.on,false);
  run(w,1);
  assert.equal(w.shifts!.保全!.on,true);
  until(w,()=>w.watch!.drills>0);
  const copy = reload(w);
  const sim = forecast(w)[0];
  copy.open = true;
  run(copy,600);
  assert.equal(sim.net,copy.cash-w.cash);
  assert.deepEqual(reload(copy),copy);
});
test("巡迴車交班必須回入口，替班途中收班仍完成一單，不重複計薪或扣貨",()=>{
  const w=demo();
  w.open=false;
  assert.equal(setCircuit(w,true),"");
  assert.equal(setShift(w,"補給員","晚班"),"");
  assert.equal(toggleReserve(w,"補給員"),"");
  const e=w.shifts!.補給員!, b=e.reserve!;
  for (const p of [50,96]) assert.equal(supply(w,p),"");
  until(w,()=>w.keeper!.p!==gate);
  assert.ok(b.active);
  const at=w.time;
  assert.equal(toggleReserve(w,"補給員"),"");
  setShift(w,"補給員","全天");
  run(w,1);
  assert.ok(e.closing && b.active);
  const copy=reload(w);
  until(w,()=>!b.active);
  run(copy,w.time-at-1);
  assert.deepEqual(copy,w);
  assert.equal(b.completed,1);
  assert.equal(e.worked,1);
  assert.equal(w.keeper!.delivered,1);
  until(w,()=>w.keeper!.delivered===2);
  assert.equal(b.completed,1);
  assert.equal(e.worked+b.worked,w.time);
  assert.equal(w.finance!.totals.wages,90+paidSince(w,"補給員")+reservePay(w,"補給員"));
  assert.deepEqual(reload(w),w);
});
test("獸醫替班接手預約，正班停班不再出診，恢復後不重複看診",()=>{
  const w=demo();
  recruit(w);
  setShift(w,"獸醫","晚班");
  toggleReserve(w,"獸醫");
  const e=w.shifts!.獸醫!,b=e.reserve!;
  assert.equal(request(w,1),"");
  assert.equal(request(w,2),"");
  until(w,()=>w.vet!.target===1);
  setShift(w,"獸醫","停班");
  const copy=reload(w);
  until(w,()=>!e.on);
  run(copy,w.time-copy.time);
  assert.deepEqual(copy,w);
  assert.equal(b.completed,1);
  assert.equal(w.vet!.checks,1);
  assert.deepEqual(w.vet!.orders,[2]);
  assert.equal(e.worked,0);
  assert.equal(w.vet!.staff.p,gate);
  assert.equal(w.finance!.totals.vet,reservePay(w,"獸醫"));
  setShift(w,"獸醫","全天");
  until(w,()=>w.vet!.checks===2);
  assert.equal(b.completed,1);
  assert.deepEqual(w.vet!.orders,[]);
  assert.deepEqual(reload(w),w);
});
test("替班員待命、正班排休和長期早晚交接，分開結薪與疲勞，財務預測一致",()=>{
  const w=demo();
  setShift(w,"補給員","全天");
  toggleReserve(w,"補給員");
  const e=w.shifts!.補給員!,b=e.reserve!;
  run(w,20);
  assert.equal(b.worked,0);
  pauseShift(w,"補給員");
  run(w,60);
  assert.equal(b.worked,60);
  assert.equal(e.fatigue,0);
  assert.equal(b.fatigue,60);
  setShift(w,"補給員","早班");
  let delayed=0;
  for(let n=0;n<1200;n++){
    const prior=b.worked;
    run(w,1);
    const night=(w.time-1)%600>=300;
    if(night && !b.active){
      assert.ok(e.closing);
      delayed++;
    }
    assert.equal(b.worked-prior,Number(night && !e.closing));
    assert.equal(e.worked+b.worked,w.time);
  }
  assert.ok(delayed>0);
  assert.equal(b.worked,60+600-delayed);
  assert.equal(w.finance!.totals.wages,90+reservePay(w,"補給員")+paidSince(w,"補給員"));
  const sim=forecast(w)[0],copy=reload(w);
  copy.open=true;
  run(copy,600);
  assert.equal(sim.net,copy.cash-w.cash);
  assert.deepEqual(reload(copy),copy);
});
test("替班招募資金不足不變更狀態，拒收偽造工時、件數及重疊值勤",()=>{
  const w=demo();
  assert.ok(toggleReserve(w,"補給員"));
  setShift(w,"補給員","全天");
  const poor={...w,cash:89};
  assert.ok(toggleReserve(poor,"補給員"));
  assert.equal(w.shifts!.補給員!.reserve,undefined);
  toggleReserve(w,"補給員");
  run(w,50);
  for(const patch of [{worked:10},{since:-1},{completed:1},{enabled:0},{active:true},{rest:61}]){
    const bad=structuredClone(w);
    Object.assign(bad.shifts!.補給員!.reserve!,patch);
    assert.throws(()=>reload(bad));
  }
});

test("清潔替班載貨中停派，入口交運後交班，存讀不重複處理或發薪", () => {
  const w = demo();
  enableCleaning(w);
  recruitCleaner(w);
  setShift(w, "清潔員", "晚班");
  assert.equal(toggleReserve(w, "清潔員"), "");
  const e = w.shifts!.清潔員!, b = e.reserve!, s = w.cleaning!, k = s.staff!;
  until(w, () => k.loose > 0 && k.t > 0);
  const amount = k.loose;
  assert.ok(b.active && !e.worked);
  assert.equal(toggleReserve(w, "清潔員"), "");
  run(w, 1);
  assert.ok(e.closing && b.active);
  const copy = reload(w);
  until(w, () => s.trips === 1);
  assert.equal(b.completed, 1);
  assert.equal(s.disposed, amount);
  assert.equal(k.p, gate);
  assert.equal(k.hours, 0);
  assert.equal(k.loose, 0);
  assert.equal(cleaningPayroll(w), 170 + reservePay(w,"清潔員"));
  run(w, 1);
  assert.ok(!b.active && k.hours === 1);
  run(copy, w.time-copy.time);
  assert.deepEqual(copy, w);
  toggleReserve(w, "清潔員");
  until(w, () => b.completed === 2);
  assert.equal(s.trips, 4);
  assert.equal(k.hours, e.worked);
  assert.equal(k.hours+b.worked,w.time);
  assert.equal(w.finance!.totals.wages,cleaningPayroll(w)+paidSince(w,"補給員")+Math.floor(w.time/100)*20);
  const bad = reload(w);
  bad.shifts!.清潔員!.reserve!.completed = s.trips + 1;
  assert.throws(() => reload(bad));
});

test("正班未滿薪期保留，替班受訓及清運可重載，停班不派工", () => {
  const w = demo();
  enableCleaning(w);
  recruitCleaner(w);
  run(w, 37);
  setShift(w, "清潔員", "晚班");
  const old = reload(w);
  assert.deepEqual(old,w);
  assert.ok(!old.shifts!.清潔員!.reserve);
  toggleReserve(w, "清潔員");
  combineStops(w,true);
  run(w, 1);
  assert.equal(trainStaff(w, "清潔員"), "");
  run(w, 80);
  assert.equal(w.cleaning!.staff!.hours,37);
  assert.equal(w.skills!.清潔員!.rank,1);
  assert.deepEqual(reload(w),w);
  until(w,()=>w.cleaning!.trips>0);
  assert.equal(w.shifts!.清潔員!.reserve!.completed,1);
  assert.deepEqual(reload(w),w);
  setShift(w,"清潔員","停班");
  const before=cleaningPayroll(w);
  run(w,200);
  assert.equal(cleaningPayroll(w),before);
  assert.equal(w.cleaning!.trips,1);
  setShift(w,"清潔員","全天");
  run(w,63);
  assert.equal(paidSince(w,"清潔員"),12);
  const projection=forecast(w)[0];
  const copy=reload(w);
  run(copy,600);
  assert.equal(projection.net,copy.cash-w.cash);
  assert.deepEqual(reload(copy),copy);
});

test("清潔替班招募差一元不入帳，補足後暫停及恢復不重收招募費", () => {
  const w = demo();
  enableCleaning(w);
  recruitCleaner(w);
  setShift(w,"清潔員","晚班");
  w.cash = 89;
  const before = structuredClone(w);
  assert.equal(toggleReserve(w,"清潔員"),"招募資金不足");
  assert.deepEqual(w,before);
  w.cash++;
  assert.equal(toggleReserve(w,"清潔員"),"");
  assert.equal(w.cash,0);
  for (let i=0;i<2;i++) assert.equal(toggleReserve(w,"清潔員"),"");
  assert.equal(w.finance!.totals.wages,170);
  assert.equal(w.cash,0);
});

test("三種替班共用個人規則，獎金、冷卻、排休與存檔分開", () => {
  for (const r of ["補給員","獸醫","清潔員"] as const) {
    const w = demo();
    if (r === "獸醫") recruit(w);
    if (r === "清潔員") {
      enableCleaning(w);
      recruitCleaner(w);
    }
    setShift(w,r,"晚班");
    assert.ok(supportTeam(w,r,true));
    toggleReserve(w,r);
    const old = reload(w);
    assert.deepEqual(old,w);
    assert.ok(!old.shifts![r]!.reserve!.morale);
    assert.equal(supportTeam(w,r,true),"");
    assert.equal(supportTeam(w,r),"");
    const e = w.shifts![r]!, b = e.reserve!;
    const cash = w.cash, wages = w.finance!.totals.wages;
    assert.equal(rewardTeam(w,r,true),"");
    assert.equal(e.morale!.points,320);
    assert.equal(b.morale!.points,400);
    assert.equal(rewardTeam(w,r),"");
    assert.equal(w.cash,cash-40);
    assert.equal(w.finance!.totals.wages,wages+40);
    const paid=reload(w);
    assert.ok(rewardTeam(w,r,true));
    assert.ok(rewardTeam(w,r));
    assert.deepEqual(w,paid);
    assert.equal(pauseShift(w,r,true),"");
    assert.equal(e.rest,0);
    run(w,60);
    assert.equal(b.worked,0);
    run(w,1);
    assert.equal(b.worked,1);
    assert.deepEqual(reload(w),w);
    for(const patch of [{points:401},{awards:2},{recovering:true},{start:-1}]){
      const bad=structuredClone(w);
      Object.assign(bad.shifts![r]!.reserve!.morale!,patch);
      assert.throws(()=>reload(bad));
    }
  }
});

test("低士氣替班完成在途交運；自然休養和獎金均可恢復，無重複入帳",()=>{
  const w=demo();
  enableCleaning(w);
  recruitCleaner(w);
  const r="清潔員";
  setShift(w,r,"晚班");
  toggleReserve(w,r);
  supportTeam(w,r,true);
  const e=w.shifts![r]!, b=e.reserve!;
  until(w,()=>b.morale!.recovering);
  assert.ok(b.active && e.closing && w.cleaning!.staff!.loose);
  const mid=reload(w);
  until(w,()=>!b.active && !b.rest && b.morale!.points>=160);
  run(mid,w.time-mid.time);
  assert.deepEqual(mid,w);
  assert.equal(b.completed,1);
  assert.equal(w.cleaning!.trips,1);
  assert.ok(b.morale!.recovering);
  const paid=reload(w);
  const before=paid.cash;
  assert.equal(rewardTeam(paid,r,true),"");
  assert.equal(paid.cash,before-20);
  assert.ok(!paid.shifts![r]!.reserve!.morale!.recovering);
  assert.deepEqual(reload(paid),paid);
  until(w,()=>!b.morale!.recovering);
  assert.ok(b.morale!.points>=240);
  assert.equal(b.morale!.awards,0);
  until(w,()=>b.active && !e.closing);
  const predicted=forecast(w)[0];
  const copy=reload(w);
  run(copy,600);
  assert.equal(copy.cash-w.cash,predicted.net);
});

test("正班未到時，替班在 40% 仍拒接新單，達 60% 才補位",()=>{
  const w=demo(), r="清潔員";
  enableCleaning(w);
  recruitCleaner(w);
  setShift(w,r,"晚班");
  toggleReserve(w,r);
  supportTeam(w,r,true);
  const e=w.shifts![r]!, b=e.reserve!;
  until(w,()=>b.completed===1);
  setShift(w,r,"早班");
  until(w,()=>!b.rest && b.morale!.points>=160);
  assert.ok(b.morale!.recovering && !b.active && !e.on);
  const paid=reload(w);
  assert.equal(rewardTeam(paid,r,true),"");
  run(paid,1);
  assert.ok(paid.shifts![r]!.reserve!.active);
  const worked=b.worked;
  until(w,()=>!b.morale!.recovering);
  assert.equal(b.worked,worked);
  run(w,1);
  assert.ok(b.active);
  assert.equal(b.completed,1);
});

test("個人耐力課要本人交單且滿十秒，正替班各自計時與計薪",()=>{
  for (const reserve of [false,true]) {
    const w=demo(), r="補給員";
    setShift(w,r,reserve?"晚班":"全天");
    toggleReserve(w,r);
    const before=w.cash;
    const control=reload(w);
    assert.equal(enrollField(w,r,reserve),"");
    assert.ok(enrollField(w,r,reserve));
    assert.equal(w.cash,before-80);
    for(const park of [w,control]) assert.equal(supply(park,50),"");
    const e=w.shifts![r]!, trainee=reserve?e.reserve!:e;
    const other=reserve?e:e.reserve!;
    until(w,()=>!!trainee.training?.taskAt);
    assert.ok(trainee.worked<100);
    assert.match(trainingStatus(trainee),/實務完成/);
    assert.equal(other.training,undefined);
    const copy=reload(w);
    run(copy,150-w.time);
    run(w,150-w.time);
    run(control,150);
    assert.deepEqual(w,copy);
    assert.equal(w.cash,control.cash-80);
    assert.equal(trainee.fatigue,140);
    assert.equal(trainee.worked,150);
    assert.equal(w.keeper!.delivered,control.keeper!.delivered);
    assert.equal(control.shifts![r]!.reserve!.fatigue,reserve?150:0);
    assert.equal(control.shifts![r]!.fatigue,reserve?0:150);
    if (!reserve) {
      run(control,151);
      run(w,151);
      assert.ok(control.shifts![r]!.reserve!.active);
      assert.ok(!e.reserve!.active && !e.rest);
      until(w,()=>!!e.rest);
      assert.equal(e.worked,349);
      assert.deepEqual(reload(w),w);
    }
  }
});

test("清潔交運和獸醫診察只認本人，替班出勤時正班未上課，候診重載不重收",()=>{
  for(const r of ["清潔員","獸醫"] as const) {
    const w=demo();
    if(r==="獸醫"){recruit(w);request(w,1)}
    else {enableCleaning(w);recruitCleaner(w)}
    setShift(w,r,"晚班");
    toggleReserve(w,r);
    for(const relief of [true,false])assert.equal(enrollField(w,r,relief),"");
    const e=w.shifts![r]!,b=e.reserve!;
    run(w,150);
    assert.match(trainingStatus(b),/待完成一單/);
    const copy=reload(w);
    until(w,()=>b.completed===1);
    assert.equal(e.training!.taskAt,undefined);
    assert.equal(e.worked,0);
    assert.match(trainingStatus(b),/結訓/);
    run(copy,w.time-copy.time);
    assert.deepEqual(w,copy);
    const first=b.worked;
    until(w,()=>b.worked===first+50);
    assert.deepEqual(reload(w),w);
    const predicted=forecast(w)[0],cash=w.cash;
    run(w,600);
    assert.equal(w.cash-cash,predicted.net);
  }
});

test("耐力課未到職、餘額不足、無替班與未付費或越界的進度不能生效",()=>{
  const w=demo(),r="補給員";
  assert.ok(enrollField(w,r));
  setShift(w,r,"全天");
  assert.ok(enrollField(w,r,true));
  const short=reload(w);
  short.cash=79;
  assert.ok(enrollField(short,r));
  assert.equal(short.cash,79);
  assert.equal(short.shifts![r]!.training,undefined);
  const unpaid=reload(w);
  assert.equal(enrollField(w,r),"");
  unpaid.shifts![r]!.training=w.shifts![r]!.training;
  assert.throws(()=>reload(unpaid));
  run(w,30);
  for(const patch of [{start:-1},{baseline:31},{taskAt:0},{taskAt:31},{taskAt:0.5}]) {
    const bad=structuredClone(w);
    Object.assign(bad.shifts![r]!.training!,patch);
    assert.throws(()=>reload(bad));
  }
});

import { guidePayroll, attendance, atBase } from "../src/docent.ts";
import { atCounter } from "../src/vendor.ts";
function serviceShift(role: "導覽員" | "果攤員") {
  let w = demo();
  hire(w, false); // 隔離示範園原有的補給員薪資。
  if (role === "導覽員") {
    assert.equal(establish(w), "");
    assert.equal(recruitGuide(w), "");
    assert.equal(planGuide(w, 52), "");
    assert.equal(duty(w), "");
  } else {
    w.parties = true;
    w = amenityPlan(w, 36, "鮮果攤").world!;
    assert.equal(hireVendor(w, 36), "");
  }
  assert.equal(setShift(w, role, "晚班"), "");
  assert.equal(toggleReserve(w, role), "");
  assert.equal(enrollField(w, role, true), "");
  return w;
}
for (const r of ["導覽員", "果攤員"] as const) {
  test(r + "替班本人完成服務才結訓，正班返勤不拆單，重載不重扣", () => {
    let w = serviceShift(r);
    const guide = r === "導覽員";
    const originals = w.finance!.totals.wages;
    until(w, () => (guide ? w.time === 100 : w.land[36].service === 13));
    assert.equal(w.shifts![r]!.reserve!.completed, 0);
    assert.match(trainingStatus(w.shifts![r]!.reserve!), /待完成/);
    const stock = guide ? w.docent!.books : w.land[36].stock;
    const sale = guide ? w.docent!.income : w.amenities!.income;
    const control = structuredClone(w);
    w = reload(w);
    until(w, () => w.shifts![r]!.reserve!.completed === 1);
    run(control, w.time - control.time);
    assert.deepEqual(w, control);
    const e = w.shifts![r]!,
      b = e.reserve!;
    assert.equal(e.worked, 0);
    assert.equal(b.worked, w.time);
    assert.equal(guide ? w.docent!.books : w.land[36].stock, stock - 1);
    assert.equal(
      (guide ? w.docent!.income : w.amenities!.income) - sale,
      guide ? 6 : 4,
    );
    assert.match(trainingStatus(b), /結訓/);
    assert.equal(paidSince(w, r), 0);
    assert.equal(w.finance!.totals.wages - originals, reservePay(w, r));
    const bad = structuredClone(w);
    bad.shifts![r]!.reserve!.completed++;
    assert.throws(() => reload(bad));
    assert.equal(setShift(w, r, "全天"), "");
    run(w, 1);
    assert.ok(b.active && e.closing);
    const trip = reload(w);
    until(w, () => !b.active);
    run(trip, w.time - trip.time);
    assert.deepEqual(trip, w);
    assert.equal(e.worked, 1);
    assert.equal(b.worked + e.worked, w.time);
    if (guide) {
      assert.ok(atBase(w.docent!));
      assert.equal(b.completed, attendance(w.docent!));
      assert.equal(guidePayroll(w), 190 + reservePay(w, r));
    } else {
      assert.equal(atCounter(w, 36), false);
      assert.equal(b.completed, w.amenities!.vendor!.served);
    }
    const prior = b.worked;
    run(w, 99);
    assert.equal(b.worked, prior);
    assert.equal(e.worked, 100);
    assert.equal(
      w.finance!.totals.wages - originals,
      reservePay(w, r) + paidSince(w, r),
    );
    assert.deepEqual(reload(w), w);
  });
  test(r + "招募失敗保留原狀，停班雙方不派工，恢復後正常接班", () => {
    const w = serviceShift(r);
    const e = w.shifts![r]!;
    setShift(w, r, "停班");
    run(w, 120);
    assert.equal(e.worked + e.reserve!.worked, 0);
    const poor = structuredClone(w);
    delete poor.shifts![r]!.reserve;
    poor.cash = 89;
    const before = structuredClone(poor);
    assert.match(toggleReserve(poor, r), /不足/);
    assert.deepEqual(poor, before);
    setShift(w, r, "晚班");
    toggleReserve(w, r);
    run(w, 1);
    assert.equal(e.on, false);
    const cash = w.cash;
    toggleReserve(w, r);
    assert.equal(w.cash, cash);
    run(w, 1);
    assert.ok(e.reserve!.active);
    assert.deepEqual(reload(w), w);
  });
}

function watchShift(){
 const w=demo();
 assert.equal(startWatch(w),"");
 assert.equal(setShift(w,"保全","晚班"),"");
 assert.equal(toggleReserve(w,"保全"),"");
 assert.equal(enrollField(w,"保全",true),"");
 return w;
}
test("保全替班巡查滿十步才記功，跨班回到入口再移交，薪資進安全帳",()=>{
 const w=watchShift();
 const e=w.shifts!.保全!,b=e.reserve!,s=w.watch!;
 until(w,()=>s.officer.work===9);
 assert.ok(e.closing && b.active);
 assert.equal(b.completed,0);
 const saved=reload(w);
 run(w,1);
 assert.equal(b.completed,1);
 assert.equal(s.rounds,1);
 assert.match(trainingStatus(b),/結訓/);
 assert.equal(e.worked,0);
 until(w,()=>!b.active);
 assert.equal(s.officer.p,gate);
 assert.equal(e.worked,1);
 run(w,99);
 run(saved,w.time-saved.time);
 assert.deepEqual(w,saved);
 assert.equal(w.finance!.totals.safety,reservePay(w,"保全")+paidSince(w,"保全"));
 assert.equal(e.worked+b.worked,w.time);
 const bad=structuredClone(w);
 bad.shifts!.保全!.reserve!.completed++;
 assert.throws(()=>reload(bad));
});
for (const manual of [false,true])test("保全替班救援跨班、停派及重載均保留承辦人，結案只扣一次 "+(manual?"逾時派員":"途中召回"),()=>{
 const w=watchShift();
 const e=w.shifts!.保全!,b=e.reserve!,s=w.watch!;
 s.auto=!manual;
 run(w,manual?100:210);
 assert.equal(alarm(w),"");
 assert.equal(toggleReserve(w,"保全"),"");
 setShift(w,"保全","停班");
 pauseShift(w,"保全",true);
 const count=w.guests.length;
 until(w,()=>s.incident?.stage==="隔離" && !!s.incident.responding);
 assert.ok(b.active && !b.enabled);
 assert.equal(b.completed,0);
 assert.equal(s.rounds,0);
 assert.equal(e.worked,0);
 const copy=reload(w);
 until(w,()=>!s.incident);
 assert.equal(s.report!.responder,"替班");
 assert.equal(s.report!.count,count);
 assert.equal(s.officer.p,gate);
 assert.equal(s.drills,1);
 assert.equal(b.completed,1);
 assert.equal(b.worked,w.time);
 assert.match(trainingStatus(b),/結訓/);
 run(w,1);
 assert.ok(!b.active&&!e.on);
 assert.equal(w.finance!.totals.safety,reservePay(w,"保全")+110);
 run(copy,w.time-copy.time);
 assert.deepEqual(w,copy);
 assert.deepEqual(reload(w),w);
 const forged=structuredClone(w);
 forged.shifts!.保全!.reserve!.completed=0;
 delete forged.shifts!.保全!.reserve!.training;
 assert.throws(()=>reload(forged));
});
test("停班無人值勤時警報召回正班，結案後啟用替班不重收聘金", () => {
  const w = watchShift();
  setShift(w, "保全", "停班");
  run(w, 100);
  assert.equal(alarm(w), "");
  until(w, () => !!w.watch!.report);
  const e = w.shifts!.保全!,
    b = e.reserve!;
  assert.equal(w.watch!.report!.responder, "正班");
  assert.equal(b.completed + b.worked, 0);
  assert.equal(w.finance!.totals.safety, paidSince(w, "保全") + 110);
  const cash = w.cash;
  toggleReserve(w, "保全");
  toggleReserve(w, "保全");
  assert.equal(w.cash, cash);
  assert.deepEqual(reload(w), w);
});
