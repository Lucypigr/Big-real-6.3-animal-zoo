import { census, setLimit } from "../src/population.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  catalog,
  fresh,
  tick,
  demo,
  type Species,
  type World,
} from "../src/world.ts";
import { openLedger } from "../src/finance.ts";
import {
  establish,
  supplies,
  nextTask,
  commission,
  reserve,
  archiveCase,
  exhibit,
  extinct,
  projects,
} from "../src/institute.ts";
import { dispatch, recallEscort, receive } from "../src/transfer.ts";
import { decode } from "../src/archive.ts";
import { plate } from "../src/fieldGuide.ts";
import { stars } from "../src/reviews.ts";
const copy = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, n: Species) {
  const t = nextTask(w, n)!;
  assert.ok(t);
  assert.equal(commission(w, n, t), "");
  const locked = structuredClone(w);
  assert.ok(commission(w, n, t));
  assert.ok(archiveCase(w));
  assert.deepEqual(w, locked);
  for (let i = 1; i < projects[t].ticks; i++) tick(w);
  const control = copy(w);
  tick(w);
  tick(control);
  assert.deepEqual(w, control);
  return w.institute!.current!.phase;
}
test("圖鑑涵蓋所有已接線物種，舊園和純閱讀不會自行設站", () => {
  const w = fresh();
  for (const n of Object.keys(catalog) as Species[]) {
    const info = plate(n);
    assert.ok(info.latin && info.description);
    assert.equal(new URL(info.source).protocol, "https:");
    assert.equal(
      nextTask({ ...w, institute: undefined }, n),
      extinct(n) ? "發掘" : "救援",
    );
  }
  assert.deepEqual(copy(w), w);
  assert.equal(w.institute, undefined);
});
test("救援、隔離、治療、安置原子交易與帳本，只產生一隻幼狐", () => {
  const w = demo("赤狐");
  openLedger(w);
  assert.equal(establish(w), "");
  assert.ok(establish(w));
  assert.equal(run(w, "赤狐"), "待檢疫");
  assert.ok(archiveCase(w));
  assert.ok(reserve(w, "放歸"));
  assert.equal(run(w, "赤狐"), "待治療");
  assert.ok(receive(w, 94));
  assert.equal(run(w, "赤狐"), "可安置");
  assert.equal(w.finance!.totals.research, 260 + 65 + 40 + 55);
  const before = structuredClone(w);
  assert.ok(receive(w, 1));
  assert.deepEqual(w, before);
  const free = w.land.findIndex(
    (c, i) =>
      c.type === "草地" &&
      i % 15 === 5 &&
      i >= 95 &&
      i <= 155 &&
      !w.animals.some((a) => a.p === i || a.path.includes(i)),
  );
  assert.equal(receive(w, free), "");
  assert.equal(w.animals.at(-1)?.rearedSince, w.time);
  assert.ok(receive(w, free));
  assert.equal(w.cash, before.cash);
  assert.equal(w.next, before.next + 1);
  assert.deepEqual(copy(w), w);
});
test("野生動物放歸和保護區互斥，耗材及保育點不透支", () => {
  const w = fresh();
  establish(w);
  assert.ok(commission(w, "基龍", "發掘", true));
  run(w, "赤狐");
  run(w, "赤狐");
  run(w, "赤狐");
  assert.equal(reserve(w, "放歸"), "");
  assert.ok(reserve(w, "放歸"));
  assert.equal(w.institute!.points, 2);
  assert.equal(commission(w, "基龍", "發掘", true), "");
  assert.equal(w.institute!.points, 1);
  assert.deepEqual(copy(w), w);
});
test("化石研究挫折可重試，耗材用盡需補給，不可野放史前動物", () => {
  const w = fresh();
  establish(w);
  for (const phase of [
    "線索中斷",
    "化石入藏",
    "重建完成",
    "培育中止",
    "待檢疫",
  ])
    assert.equal(run(w, "切齒龍"), phase);
  const before = structuredClone(w);
  assert.match(commission(w, "切齒龍", "檢疫"), /耗材/);
  assert.deepEqual(w, before);
  assert.equal(supplies(w), "");
  run(w, "切齒龍");
  if (nextTask(w, "切齒龍")) run(w, "切齒龍");
  assert.ok(reserve(w, "放歸"));
  assert.equal(reserve(w, "保護區"), "");
  assert.equal(w.institute!.points, 2);
  assert.deepEqual(copy(w), w);
});
test("只有完成目擊才會累計學習與口碑，關閉後停止", () => {
  const w = demo();
  establish(w);
  assert.ok(exhibit(w, "基龍"));
  assert.equal(exhibit(w, "灣鱷"), "");
  w.open = false;
  for (let i = 0; i < 100; i++) tick(w);
  assert.deepEqual(w.institute!.cases, []);
  w.open = true;
  for (let i = 0; i < 1300; i++) tick(w);
  assert.ok(w.views >= 5);
  assert.equal(w.institute!.cases[0].lessons, w.views);
  assert.equal(w.institute!.points, Math.floor(w.views / 5));
  const r = w.reviews.find((v) => v.learned)!;
  assert.ok(r);
  assert.equal(
    stars({ ...r, favorite: false }),
    stars({ ...r, learned: undefined, favorite: false }) + 1,
  );
  const seen = w.views;
  exhibit(w, "灣鱷");
  for (let i = 0; i < 500; i++) tick(w);
  assert.ok(w.views > seen);
  assert.equal(w.institute!.cases[0].lessons, seen);
  assert.deepEqual(copy(w), w);
});
test("拒收逾期任務、錯誤時代、破損庫存及偽造解說", () => {
  const w = fresh();
  establish(w);
  commission(w, "基龍", "發掘");
  for (const props of [
    { materials: -1 },
    { version: 2 },
    { cases: [{ species: "基龍", lessons: 3, restored: 0, admitted: 0 }] },
    { current: { ...w.institute!.current, due: 0 } },
    { current: { ...w.institute!.current, species: "赤狐" } },
  ])
    assert.throws(() =>
      copy({ ...w, institute: { ...w.institute!, ...props } }),
    );
  const poor = fresh();
  poor.spent = 5999;
  poor.cash = 1;
  assert.ok(establish(poor));
  assert.equal(poor.institute, undefined);
});

import { recruit } from "../src/vet.ts";
import { clinicPlan, removeClinic } from "../src/clinic.ts";
import { fitHatch, recallHatch, hatchStatus } from "../src/hatch.ts";
import { borrow } from "../src/finance.ts";
import { upgrade, breaker } from "../src/utilities.ts";
import { edit, gate } from "../src/world.ts";
function annex(seed = 5) {
  let w = demo("基龍");
  w.seed = seed;
  assert.equal(establish(w), "");
  assert.equal(recruit(w), "");
  w = clinicPlan(w, 21).world!;
  assert.equal(borrow(w, 1800), "");
  assert.equal(fitHatch(w), "");
  assert.ok(fitHatch(w));
  assert.equal(run(w, "基龍"), "化石入藏");
  assert.equal(run(w, "基龍"), "重建完成");
  return w;
}
function steps(w: World, n: number) {
  for (let i = 0; i < n; i++) tick(w);
}
test("培育室到場計時，停電與缺料暫停，中途重載只扣一次，返程後可拆", () => {
  const w = annex();
  assert.equal(upgrade(w, 0), "");
  assert.equal(upgrade(w, 1), "");
  const cash = w.cash;
  assert.equal(commission(w, "基龍", "培育", false, true), "");
  assert.equal(w.cash, cash - 125);
  const k = w.vet!.clinic!.hatch!.staff!;
  steps(w, 6);
  assert.ok(k.t > 0);
  assert.match(edit(w, 22, "拆除"), /專員/);
  assert.ok(removeClinic(w));
  assert.deepEqual(copy(w), w);
  steps(w, 11);
  assert.equal(k.p, 22);
  assert.equal(k.work, 0);
  steps(w, 5);
  assert.equal(k.work, 5);
  breaker(w);
  steps(w, 18);
  assert.match(hatchStatus(w), /水電/);
  assert.equal(k.work, 5);
  breaker(w);
  w.land[21].stock = 0;
  steps(w, 14);
  assert.equal(k.work, 5);
  assert.match(hatchStatus(w), /缺補給/);
  for (let i = 0; i < 600 && !w.land[21].stock; i++) tick(w);
  assert.equal(w.land[21].stock, 10);
  steps(w, 149 - k.work);
  assert.equal(k.work, 149);
  const saved = copy(w);
  for (const p of [saved, w]) {
    tick(p);
    assert.equal(p.institute!.current!.phase, "待檢疫");
    assert.equal(p.land[21].stock, 9);
    assert.equal(p.vet!.clinic!.hatch!.uses, 1);
    assert.equal(p.institute!.incubations, 1);
    assert.ok(removeClinic(p));
    steps(p, 18);
    assert.equal(p.vet!.clinic!.hatch!.staff, undefined);
    assert.equal(removeClinic(p), "");
    assert.deepEqual(copy(p), p);
  }
  assert.deepEqual(saved, w);
});
test("途中轉入口保留原費與工時，專員完成在途步後走回入口，無加成或補給扣款", () => {
  const w = annex();
  const research = w.finance!.totals.research;
  assert.equal(commission(w, "基龍", "培育", false, true), "");
  steps(w, 9);
  assert.equal(recallHatch(w), "");
  assert.ok(recallHatch(w));
  assert.equal(w.finance!.totals.research, research + 125);
  steps(w, 8);
  assert.equal(w.vet!.clinic!.hatch!.staff!.p, 22);
  steps(w, 17);
  assert.equal(w.vet!.clinic!.hatch!.staff!.p, gate);
  steps(w, 125);
  assert.equal(w.institute!.current!.phase, "培育中止");
  assert.equal(w.land[21].stock, 10);
  assert.equal(w.vet!.clinic!.hatch!.uses, 0);
  assert.deepEqual(copy(w), w);
});
test("培育室失敗仍耗一次補給，可重新派工，拒絕偽造在場與重複委託", () => {
  const w = annex(38);
  assert.equal(commission(w, "基龍", "培育", false, true), "");
  const invalid = copy(w);
  invalid.vet!.clinic!.hatch!.staff!.work = 1;
  assert.throws(() => copy(invalid));
  assert.ok(commission(w, "基龍", "培育", false, true));
  steps(w, 167);
  assert.equal(w.institute!.current!.phase, "培育中止");
  assert.equal(w.land[21].stock, 9);
  assert.match(commission(w, "基龍", "培育", false, true), /返回/);
  steps(w, 18);
  assert.equal(commission(w, "基龍", "培育", false, true), "");
  steps(w, 167);
  assert.equal(w.institute!.current!.phase, "待檢疫");
  assert.equal(w.land[21].stock, 8);
  assert.deepEqual(copy(w), w);
});

import { explore } from "../src/institute.ts";
import { pending, respondDig, odds } from "../src/dig.ts";
test("地圖委託中途等待，兩個分支沿用同一結果抽樣，重載與重複操作不另扣", () => {
  const w = fresh();
  w.seed = 10;
  establish(w);
  const cash = w.cash;
  assert.ok(explore(w, "赤狐", 0));
  assert.ok(explore(w, "基龍", -1));
  assert.equal(w.cash, cash);
  assert.equal(explore(w, "基龍", 0), "");
  assert.equal(w.cash, cash - 80);
  assert.ok(explore(w, "基龍", 1));
  assert.ok(respondDig(w, "裝備"));
  steps(w, 59);
  assert(!pending(w));
  tick(w);
  assert(pending(w));
  steps(w, 300);
  assert(pending(w));
  assert.equal(w.institute!.current!.due, w.time + 60);
  const slow = copy(w),
    fast = copy(w);
  assert.equal(respondDig(fast, "裝備"), "");
  assert.ok(respondDig(fast, "裝備"));
  assert.equal(fast.institute!.materials, 3);
  assert.equal(respondDig(slow, "繞行"), "");
  assert.equal(slow.institute!.materials, 4);
  steps(fast, 60);
  assert.equal(nextTask(fast, "基龍"), "考證");
  steps(slow, 60);
  assert.equal(slow.institute!.current!.due, slow.time + 40);
  const restored = copy(slow);
  for (const s of [slow, restored]) {
    steps(s, 40);
    assert.equal(s.institute!.current!.phase, "線索中斷");
    assert.equal(s.institute!.digs![0].found, false);
    assert.equal(explore(s, "基龍", 2), "");
  }
  assert.deepEqual(slow, restored);
  assert.deepEqual(copy(fast), fast);
  assert.equal(odds("基龍", 0, true), 93);
  assert.equal(odds("基龍", 2, true), 83);
});
test("探索停電、材料不足、備案中重載及非法事件拒載", () => {
  const w = fresh();
  establish(w);
  upgrade(w, 0);
  w.institute!.materials = 1;
  assert.equal(explore(w, "普通魚龍", 2), "");
  steps(w, 60);
  assert.match(respondDig(w, "裝備"), /耗材/);
  breaker(w);
  assert.match(respondDig(w, "繞行"), /供電/);
  steps(w, 24);
  assert(pending(w));
  breaker(w);
  assert.equal(respondDig(w, "繞行"), "");
  steps(w, 18);
  const mid = copy(w);
  assert.equal(mid.institute!.current!.dig!.wait, 22);
  for (const invalid of [
    { wait: 41 },
    { site: 3 },
    { decision: "裝備" },
    { half: 59 },
  ]) {
    const bad = copy(w);
    Object.assign(bad.institute!.current!.dig!, invalid);
    assert.throws(() => copy(bad));
  }
  steps(w, 82);
  steps(mid, 82);
  assert.deepEqual(mid, w);
  assert.equal(w.institute!.digs!.length, 1);
  w.institute!.digs![0].species = "赤狐";
  assert.throws(() => copy(w));
});
test("探索紀錄保留最近六筆，結案不阻擋再派隊", () => {
  const w = fresh();
  establish(w);
  for (let i = 0; i < 8; i++) {
    if (!w.institute!.materials) supplies(w);
    assert.equal(explore(w, "喙嘴翼龍", 1), "");
    steps(w, 60);
    assert.equal(respondDig(w, "繞行"), "");
    steps(w, 100);
    assert.equal(archiveCase(w), "");
  }
  assert.deepEqual(
    copy(w).institute!.digs!.map((r) => r.attempt),
    [3, 4, 5, 6, 7, 8],
  );
});

test("晚班候班保留工時，存讀後按時出發，途中停班仍完工返站", () => {
  const w = annex();
  assert.equal(w.time,200);
  w.vet!.clinic!.hatch!.shift="晚班";
  assert.equal(commission(w,"基龍","培育",false,true),"");
  const duration=w.institute!.current!.due!-w.time;
  assert.match(hatchStatus(w),/10 秒後/);
  steps(w,99);
  const v=copy(w),h=v.vet!.clinic!.hatch!;
  steps(v,1);
  assert.equal(h.staff!.t,0);
  assert.equal(v.institute!.current!.due!-v.time,duration);
  steps(v,1);
  assert.ok(h.staff!.t>0);
  h.shift="停班";
  steps(v,duration+40);
  assert.equal(h.staff,undefined);
  assert.equal(h.uses,1);
  assert.equal(v.land[21].stock,9);
  assert.deepEqual(copy(v),v);
});
test("停班跨日不耗補給，可改派入口，拒絕未知班次",()=>{
  const w=annex(),h=w.vet!.clinic!.hatch!;
  h.shift="停班";
  assert.equal(commission(w,"基龍","培育",false,true),"");
  steps(w,601);
  assert.match(hatchStatus(w),/停班/);
  assert.equal(h.staff!.p,gate);
  assert.equal(recallHatch(w),"");
  steps(w,151);
  assert.equal(h.staff,undefined);
  assert.equal(w.land[21].stock,10);
  assert.equal(w.institute!.current!.due,undefined);
  assert.deepEqual(copy(w),w);
  Object.assign(h,{shift:"假班"});
  assert.throws(()=>copy(w));
});

import { waitCase, removeWaiting, caseHold } from "../src/institute.ts";
test("候補等到交接才派案，缺耗材等待補貨，復育首段後停下",()=>{
  const w=fresh();
  establish(w);
  run(w,"赤狐");
  const s=w.institute!;
  assert.equal(waitCase(w,"基龍"),"");
  assert.equal(waitCase(w,"錦鯉"),"");
  assert.ok(waitCase(w,"赤狐"));
  assert.ok(waitCase(w,"基龍"));
  assert.equal(removeWaiting(s,"錦鯉"),"");
  assert.ok(removeWaiting(s,"錦鯉"));
  run(w,"赤狐");
  if(s.current!.phase==="待治療") run(w,"赤狐");
  assert.equal(caseHold(w),"等待結案");
  assert.equal(reserve(w,"放歸"),"");
  s.materials=0;
  steps(w,30);
  assert.equal(caseHold(w),"等待補貨");
  const v=copy(w);
  assert.equal(supplies(v),"");
  const fee=v.spent;
  tick(v);
  assert.equal(v.spent-fee,80);
  assert.equal(v.institute!.current!.species,"基龍");
  assert.equal(v.institute!.waiting,undefined);
  steps(v,200);
  assert.equal(v.institute!.materials,4);
  assert.ok(["線索中斷","化石入藏"].includes(v.institute!.current!.phase));
  assert.deepEqual(copy(v),v);
});
test("物種候補拒絕超額與非法存檔，手動派案取消同名預約",()=>{
  const w=fresh();
  establish(w);
  for(const n of ["赤狐","錦鯉","基龍","灣鱷","異齒龍"] as const) assert.equal(waitCase(w,n),"");
  assert.ok(waitCase(w,"普通魚龍"));
  assert.equal(commission(w,"錦鯉","救援"),"");
  assert.deepEqual(w.institute!.waiting,["赤狐","基龍","灣鱷","異齒龍"]);
  assert.deepEqual(copy(w),w);
  for(const waiting of [["赤狐","赤狐"],["錦鯉"],["未知"],[],null])
    assert.throws(()=>copy({...w,institute:{...w.institute!,waiting} as typeof w.institute}));
});

function escortPark() {
  const w = demo("赤狐");
  assert.equal(establish(w), "");
  while (run(w, "赤狐") !== "可安置") assert.ok(w.time < 800);
  assert.equal(dispatch(w, 110), "");
  return w;
}
test("救援護送途中召回與斷路均保留原案件，拒絕竄改路徑", () => {
  const w = escortPark();
  const original = w.animals.map(a => a.id);
  for (let i = 0; i < 22; i++) tick(w);
  const a = copy(w);
  assert.match(edit(w, w.institute!.escort!.path[0], "拆除"), /護送/);
  assert.ok(reserve(w, "放歸"));
  assert.ok(receive(w, 110));
  assert.ok(dispatch(w, 110));
  const bad = copy(w);
  bad.institute!.escort!.path = [218];
  assert.throws(() => copy(bad));
  assert.equal(recallEscort(w), "");
  assert.equal(edit(a, 49, "拆除"), "");
  for (const park of [w, a]) {
    for (let i = 0; i < 90; i++) tick(park);
    assert.equal(park.institute!.escort, undefined);
    assert.equal(park.institute!.current!.phase, "可安置");
    assert.deepEqual(park.animals.map(a => a.id), original);
    assert.equal(park.institute!.cases.length, 0);
    assert.deepEqual(copy(park), park);
  }
  assert.match(a.institute!.last, /中斷/);
});
test("赤狐交接等候棲地空出，重載後只領入一隻幼體", () => {
  const w = escortPark(),
    original = w.animals.map(a => a.id);
  for (let i = 0; i < 130; i++) tick(w);
  assert.ok(w.institute!.escort!.work >= 20);
  const reload = copy(w);
  for (const park of [w, reload]) {
    for (let i = 0; i < 160; i++) tick(park);
    assert.equal(park.institute!.escort, undefined);
    assert.equal(park.animals.length, original.length + 1);
    const id = park.animals.at(-1)!.id;
    assert.ok(!original.includes(id));
    assert.equal(park.institute!.cases[0].admitted, 1);
    assert.equal(park.institute!.last, "赤狐 · 入園 " + id);
    assert.equal(park.institute!.current, undefined);
  }
  assert.deepEqual(reload, w);
});

test("護送存檔拒絕替換物種，舊提箱案保留原工時",()=>{
 const w=escortPark();
 const e=w.institute!.escort!;
 e.cargo="亞洲象";
 assert.throws(()=>copy(w));
 delete e.cargo;
 const old=copy(w);
 for(let i=0;i<280;i++){tick(w);tick(old)}
 assert.equal(old.institute!.escort,undefined);
 assert.equal(old.animals.length,3);
 assert.deepEqual(old,w);
});

import { sectionFor, trialFee, trialTicks } from "../src/strata.ts";
import { trialDig, successLimit } from "../src/dig.ts";
test("試掘只扣一次經費，同一案件按判讀結果調整入藏，錯層可以重試", () => {
  const w = fresh();
  w.seed = 10;
  const totals = openLedger(w).totals;
  establish(w);
  explore(w,"基龍",0);
  assert.ok(trialDig(w,0));
  steps(w,60);
  const {answer} = sectionFor(10,1,0);
  const wrong = copy(w);
  const cost = totals.research, cash=w.cash, spent=w.spent;
  assert.equal(trialDig(w,answer),"");
  assert.ok(trialDig(w,answer));
  assert.ok(respondDig(w,"裝備"));
  assert.equal(totals.research,cost+trialFee);
  assert.equal(w.cash,cash-trialFee);
  assert.equal(w.spent,spent+trialFee);
  assert.equal(w.institute!.materials,4);
  assert.equal(trialDig(wrong,(answer+1)%3),"");
  assert.equal(successLimit("基龍",10,1,w.institute!.current!.dig!),97);
  assert.equal(successLimit("基龍",10,1,wrong.institute!.current!.dig!),80);
  steps(w,9);
  const mid=copy(w);
  for(const fields of [{row:3},{row:-1},{row:1.2},{row:undefined},{decision:"繞行"},{wait:21}]){
    const bad=copy(w);
    Object.assign(bad.institute!.current!.dig!,fields);
    assert.throws(()=>copy(bad));
  }
  steps(w,51+trialTicks);
  steps(mid,51+trialTicks);
  steps(wrong,60+trialTicks);
  assert.deepEqual(w,mid);
  assert.equal(w.institute!.digs![0].found,true);
  assert.equal(wrong.institute!.digs![0].found,false);
  assert.equal(explore(wrong,"基龍",0),"");
  assert.equal(nextTask(copy(w),"基龍"),"考證");
  const altered = copy(w);
  altered.institute!.digs![0].found=false;
  assert.throws(()=>copy(altered));
  w.institute!.digs![0].row=3;
  assert.throws(()=>copy(w));
});
test("無耗材可試掘，停電與資金不足保留現場，斷電不計入試掘工時",()=>{
  const w=fresh();
  establish(w);
  upgrade(w,0);
  w.institute!.materials=1;
  explore(w,"普通魚龍",2);
  steps(w,60);
  breaker(w);
  assert.match(trialDig(w,0),/供電/);
  breaker(w);
  assert.match(trialDig(w,3),/岩層/);
  const poor=copy(w);
  poor.cash=34;
  const snapshot=structuredClone(poor);
  assert.match(trialDig(poor,1),/經費/);
  assert.deepEqual(poor,snapshot);
  assert.equal(respondDig(poor,"繞行"),"");
  assert.equal(trialDig(w,0),"");
  breaker(w);
  steps(w,30);
  assert.equal(copy(w).institute!.current!.dig!.wait,20);
  breaker(w);
  steps(w,80);
  assert.equal(w.institute!.digs![0].decision,"試掘");
});

test("護送預留至交接，召回釋出，額滿禁止重派和直接安置", () => {
  const w = escortPark();
  assert.ok(setLimit(w, "赤狐", 2));
  assert.equal(setLimit(w, "赤狐", 3), "");
  const inbound = copy(w);
  assert.equal(census(w, "赤狐").arriving, 1);
  assert.match(edit(w, 110, "赤狐"), /族群上限/);
  assert.equal(recallEscort(w), "");
  assert.equal(setLimit(w, "赤狐", 2), "");
  for (let i = 0; i < 500; i++) {
    tick(w);
    tick(inbound);
  }
  assert.equal(census(inbound, "赤狐").arriving, 0);
  assert.equal(copy(inbound).animals.length, 3);
  const before = copy(w);
  assert.match(dispatch(w, 110), /族群上限/);
  assert.match(receive(w, 110), /族群上限/);
  assert.deepEqual(w, before);
});

test("雙區只付一次委託與跨區費，首站不結算，第二站斷電與重載保留原決策",()=>{
  const w=fresh();
  const totals=openLedger(w).totals;
  establish(w);
  upgrade(w,0);
  const research=totals.research;
  const poor=structuredClone(w);
  poor.cash=114;
  const before=structuredClone(poor);
  assert.match(explore(poor,"阿氏海蜥",2,1),/經費/);
  assert.deepEqual(poor,before);
  assert.ok(explore(w,"阿氏海蜥",2,2));
  assert.ok(explore(w,"阿氏海蜥",2,-1));
  assert.equal(explore(w,"阿氏海蜥",2,0),"");
  assert.equal(totals.research-research,115);
  steps(w,60);
  assert.equal(respondDig(w,"裝備"),"");
  steps(w,60);
  assert.equal(w.institute!.digs,undefined);
  assert.equal(w.institute!.current!.dig!.site,0);
  assert.equal(w.institute!.attempts,1);
  assert.equal(w.institute!.materials,3);
  const v=copy(w);
  steps(v,90);
  assert.ok(pending(v));
  breaker(v);
  steps(v,25);
  assert.match(respondDig(v,"裝備"),/供電/);
  assert.equal(v.institute!.materials,3);
  breaker(v);
  const row=sectionFor(v.institute!.seed,1,0).answer;
  assert.equal(trialDig(v,row),"");
  assert.ok(trialDig(v,row));
  assert.equal(successLimit("阿氏海蜥",v.institute!.seed,1,v.institute!.current!.dig!),97);
  const end=copy(v);
  steps(end,80);
  assert.equal(end.institute!.digs!.length,1);
  assert.equal(end.institute!.attempts,1);
  assert.deepEqual(copy(end),end);
  const log=end.institute!.digs![0];
  log.found=!log.found;
  assert.throws(()=>copy(end));
});
test("拒絕重疊或錯誤的跨區進度，首站試掘線索只記錄一次",()=>{
  const w=fresh();
  establish(w);
  explore(w,"長吻伸展龍",2,1);
  steps(w,60);
  const row=sectionFor(w.institute!.seed,1,2).answer;
  assert.equal(trialDig(w,row),"");
  steps(w,80);
  const d=w.institute!.current!.dig!;
  assert.deepEqual(d.first,{site:2,decision:"試掘",row});
  for(const invalid of [{next:2},{first:{...d.first,site:1}},{first:{...d.first,row:3}},{first:{site:2,decision:"繞行",row:1}}]){
    const bad=structuredClone(w);
    Object.assign(bad.institute!.current!.dig!,invalid);
    assert.throws(()=>copy(bad));
  }
  steps(w,60);
  assert.equal(respondDig(w,"繞行"),"");
  steps(w,100);
  assert.deepEqual(copy(w).institute!.digs![0].first,d.first);
});

test("三區出發前檢查完整行程與總預算，拒絕重複站與缺站", () => {
  const w = fresh();
  establish(w);
  w.cash = 149;
  const before = structuredClone(w);
  for (const [next, third] of [[0, 0], [0, 2], [1, 3], [undefined, 0]]) {
    assert.match(explore(w, "阿氏海蜥", 2, next, third), /不同調查區/);
  }
  assert.match(explore(w, "阿氏海蜥", 2, 0, 1), /經費/);
  assert.deepEqual(w, before);
});

test("三區中途停電、重載及改派備案，結算只計原委託與一次試掘", () => {
  const w = fresh();
  const totals = openLedger(w).totals;
  establish(w);
  upgrade(w, 0);
  const start = totals.research;
  assert.equal(explore(w, "阿氏海蜥", 2, 0, 1), "");
  assert.equal(totals.research - start, 150);
  assert.deepEqual(copy(w), w);
  steps(w, 60);
  assert.equal(respondDig(w, "裝備"), "");
  steps(w, 120);
  const row = sectionFor(w.institute!.seed, 1, 0).answer;
  assert.equal(trialDig(w, row), "");
  assert.ok(trialDig(w, row));
  assert.equal(totals.research - start, 185);
  assert.deepEqual(copy(w), w);
  steps(w, 140);
  assert.ok(pending(w));
  assert.equal(w.institute!.digs, undefined);
  breaker(w);
  steps(w, 30);
  const v = copy(w);
  assert.match(respondDig(v, "裝備"), /供電/);
  breaker(v);
  assert.equal(respondDig(v, "繞行"), "");
  assert.ok(respondDig(v, "裝備"));
  assert.equal(successLimit("阿氏海蜥", v.institute!.seed, 1, v.institute!.current!.dig!), 96);
  const restored = copy(v);
  steps(restored, 100);
  const log = copy(restored).institute!.digs!;
  assert.equal(log.length, 1);
  assert.equal(log[0].at, 450);
  assert.deepEqual(log[0].second, {site: 0, decision: "試掘", row});
  assert.equal(restored.institute!.attempts, 1);
  assert.equal(restored.institute!.materials, 3);
  log[0].second!.site = 2;
  assert.throws(() => copy({...restored, institute: {...restored.institute!, digs: log}}));
});

test("三區存檔須符合已走訪順序，不能插隊、跳站或偽造試掘", () => {
  const w = fresh();
  establish(w);
  explore(w, "阿氏海蜥", 2, 0, 1);
  for (const patch of [{route:[2,0,2]}, {route:[2,0]}, {next:1}, {route:null}]) {
    const bad = structuredClone(w);
    Object.assign(bad.institute!.current!.dig!, patch);
    assert.throws(() => copy(bad));
  }
  for (let i = 0; i < 2; i++) {
    steps(w, 60);
    assert.equal(respondDig(w, "裝備"), "");
    steps(w, 60);
  }
  for (const patch of [{route:[0,2,1]}, {second:undefined}, {first:undefined}, {second:{site:0, decision:"試掘"}}, {next:0}]) {
    const bad = structuredClone(w);
    Object.assign(bad.institute!.current!.dig!, patch);
    assert.throws(() => copy(bad));
  }
});

import { recipe, feedFor } from "../src/trayMenu.ts";
import { predatorPair } from "../src/mixing.ts";
test("盧佩龍與異齒龍共用背帆母版，復育食譜與混養角色獨立", () => {
  const species = "盧佩龍";
  assert.equal(feedFor(species), "植物");
  assert.equal(recipe({species}).name, "嫩蕨葉");
  assert.equal(recipe({species:"異齒龍"}).name, "肉塊");
  assert.ok(predatorPair("異齒龍",species));
  assert.ok(!predatorPair(species,"異齒龍"));
  const w=demo(species);
  assert.equal(establish(w),"");
  for(let i=0;i<12 && nextTask(w,species);i++){
    if(!w.institute!.materials)assert.equal(supplies(w),"");
    run(w,species);
  }
  assert.equal(w.institute!.current!.phase,"可安置");
  assert.ok(reserve(w,"放歸"));
  const before=copy(w);
  assert.ok(receive(w,1));
  assert.deepEqual(w,before);
  const plot=w.land.findIndex((c,i)=>i%15===5 && i>=95 && i<=155 && c.type==="草地" &&
    !w.animals.some(a=>a.p===i||a.path.includes(i)));
  assert.equal(receive(w,plot),"");
  assert.equal(w.animals.at(-1)?.species,species);
  assert.equal(w.animals.at(-1)?.rearedSince,w.time);
  assert.ok(receive(w,plot));
  assert.deepEqual(copy(w),w);
});
