import {quoteWard} from "../src/ward.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { fresh, gate, hire, tick, upkeep, type World } from "../src/world.ts";
import { coalForest, expand } from "../src/blueprint.ts";
import {
  commission,
  covered,
  duration,
  establish,
  exhibit,
  reserve,
  supplies,
} from "../src/institute.ts";
import { newPark } from "../src/regions.ts";
import { borrow, openLedger, statement } from "../src/finance.ts";
import { startWatch, riskRate } from "../src/safety.ts";
import { recruit, request } from "../src/vet.ts";
import { upgrade, breaker, network } from "../src/utilities.ts";
import {
  cancelStudy,
  delay,
  discovered,
  install,
  train,
  launch,
  studyTime,
  type Discipline,
} from "../src/research.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-31" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
function park() {
  const w = expand(fresh(), 0, false, coalForest).world!;
  w.open = true;
  hire(w, true);
  openLedger(w);
  assert.equal(establish(w), "");
  assert.equal(exhibit(w, "楔齒龍"), "");
  assert.equal(install(w), "");
  return w;
}
function complete(w: World, topic: Discipline) {
  assert.equal(launch(w, topic), "");
  run(w, studyTime(w, topic));
  assert.ok(discovered(w, topic));
  assert.equal(w.research!.current, undefined);
  assert.deepEqual(load(w), w);
}
test("研究須有設備、專長與真實解說紀錄，重送不扣款，完成後同域觀賞也帶來學習", () => {
  const w = park(),
    s = w.institute!;
  assert.ok(install(fresh()));
  assert.ok(install(w));
  assert.match(launch(w, "醫療"), /前置/);
  assert.match(launch(w, "生態"), /專長/);
  assert.equal(train(w, "自然教育員"), "");
  assert.ok(train(w, "自然教育員"));
  const before = structuredClone(w);
  assert.match(launch(w, "生態"), /遊客/);
  assert.deepEqual(w, before);
  run(w, 600);
  assert.ok(s.cases[0].lessons > 0);
  assert.equal(covered(w, "基龍"), false);
  const money = w.cash;
  assert.equal(launch(w, "生態"), "");
  assert.ok(launch(w, "生態"));
  assert.equal(w.cash, money - 85);
  run(w, 60);
  w.research!.current!.paused = true;
  run(w, 50);
  assert.equal(s.materials, 4);
  const copy = load(w);
  assert.equal(copy.research!.current!.progress, 60);
  copy.research!.current!.paused = false;
  run(copy, 59);
  assert.equal(copy.institute!.materials, 3);
  assert.equal(covered(copy, "基龍"), false);
  tick(copy);
  assert.equal(covered(copy, "基龍"), true);
  assert.equal(covered(copy, "錦鯉"), false);
  assert.equal(copy.research!.completed[0].at, 770);
  run(copy, 340);
  assert.ok(
    copy.institute!.cases.some((c) => c.species === "基龍" && c.lessons),
  );
  assert.ok(launch(copy, "生態"));
  assert.equal(copy.finance!.totals.research, 260 + 120 + 65 + 85);
  assert.equal(statement(copy)!.unclassified, 0);
});
test("取消不退款，停電和缺耗材各自中止進度，復供補貨及多次讀檔只複核一次", () => {
  let w = park();
  train(w, "自然教育員");
  run(w, 300);
  assert.equal(upgrade(w, 0), "");
  for (let i = 0; i < 4; i++) {
    const cash = w.cash;
    assert.equal(launch(w, "生態"), "");
    assert.equal(cancelStudy(w), "");
    assert.ok(cancelStudy(w));
    assert.equal(w.cash, cash - 85);
  }
  assert.equal(w.institute!.materials, 1);
  assert.equal(launch(w, "生態"), "");
  run(w, 15);
  assert.equal(breaker(w), "");
  run(w, 50);
  assert.match(delay(w), /停機/);
  w = load(w);
  assert.equal(w.research!.current!.progress, 15);
  assert.equal(breaker(w), "");
  run(w, 95);
  assert.match(delay(w), /待補貨/);
  assert.equal(w.research!.current!.progress, 60);
  assert.equal(supplies(w), "");
  tick(w);
  assert.equal(w.institute!.materials, 4);
  w = load(load(w));
  run(w, 59);
  assert.equal(w.institute!.materials, 4);
  assert.equal(w.research!.cancelled, 4);
  assert.ok(discovered(w, "生態"));
});
test("設施從補給解鎖，安全與環保實際節省維護、門閂損耗和管網負載", () => {
  const w = park();
  train(w, "技術研究員");
  assert.match(launch(w, "設施"), /補給/);
  assert.equal(startWatch(w), "");
  run(w, 600);
  const cost = upkeep(w);
  assert.ok(w.keeper!.delivered && w.watch!.rounds);
  complete(w, "設施");
  assert.equal(upkeep(w), cost - Math.floor((cost - 20) / 10));
  const control = structuredClone(w);
  complete(w, "安全");
  run(control, 180);
  assert.equal(riskRate(control) - riskRate(w), 1);
  assert.match(launch(w, "環保"), /水電/);
  upgrade(w, 0);
  run(w, 100);
  supplies(w);
  const draw = () => {
    const s = network(w)!.byCell.get(gate)!;
    return [s.water, s.power];
  };
  assert.deepEqual(draw(), [3, 5]);
  const forecast = structuredClone(w);
  complete(w, "環保");
  run(forecast, 200);
  assert.deepEqual(draw(), [1, 3]);
  run(w, 100);
  run(forecast, 100);
  assert.ok(w.utilities!.billed < forecast.utilities!.billed);
});
test("醫療與遺傳須有現場診察及交接，委託只縮短時間，檢疫和保育點消耗仍有效", () => {
  const w = park();
  borrow(w, 1800);
  train(w, "自然教育員");
  train(w, "保育專員");
  run(w, 400);
  complete(w, "生態");
  assert.match(launch(w, "醫療"), /診察/);
  recruit(w);
  assert.equal(request(w, 1), "");
  for (let i = 0; i < 1200 && !w.vet!.checks; i++) tick(w);
  assert.ok(w.vet!.checks);
  assert.equal(quoteWard(w,1).duration,200);
  complete(w, "醫療");
  assert.equal(quoteWard(w,1).duration,150);
  supplies(w);
  assert.match(launch(w, "遺傳"), /交接/);
  const task = (t: "救援" | "檢疫" | "康復") => {
    assert.equal(commission(w, "赤狐", t), "");
    const time = w.institute!.current!.due! - w.time;
    run(w, time);
    return time;
  };
  assert.equal(task("救援"), 90);
  assert.ok(reserve(w, "放歸"));
  assert.equal(task("檢疫"), 53);
  if (w.institute!.current!.phase === "待治療") assert.equal(task("康復"), 75);
  assert.equal(reserve(w, "放歸"), "");
  assert.equal(duration(w, "楔齒龍", "培育"), 150);
  const points = w.institute!.points;
  assert.equal(launch(w, "遺傳"), "");
  assert.equal(w.institute!.points, points - 1);
  run(w, 240);
  assert.equal(duration(w, "楔齒龍", "培育"), 113);
  assert.equal(duration(w, "楔齒龍", "發掘"), 120);
  assert.deepEqual(load(w), w);
});
test("快速研究沙盒縮短兩階段時間，舊園不加分析室，拒絕偽造進度與先修", () => {
  const w = newPark("沙盒", 0, 0, 900, ["快速研究"]);
  assert.equal(studyTime(w, "遺傳"), 120);
  const legacy = fresh(),
    f = openLedger(legacy);
  run(legacy, 700);
  for (const row of [f.totals, ...f.days, ...f.months]) {
    Reflect.deleteProperty(row, "disaster");
    Reflect.deleteProperty(row, "cable");
  }
  const migrated = load(legacy);
  assert.equal("research" in migrated, false);
  assert.equal(migrated.finance!.totals.disaster, 0);
  assert.equal(statement(migrated)!.delta("cable"), 0);
  assert.deepEqual(load(migrated), migrated);
  const ref = park();
  run(ref, 300);
  train(ref, "自然教育員");
  launch(ref, "生態");
  run(ref, 30);
  for (const alter of [
    (u: World) => (u.research!.current!.progress = 31),
    (u: World) => (u.research!.current!.second = true),
    (u: World) => (u.research!.current!.topic = "遺傳"),
    (u: World) => (u.research!.roles = []),
    (u: World) => (u.research!.expenses = 0),
  ]) {
    const bad = structuredClone(ref);
    alter(bad);
    assert.throws(() => load(bad));
  }
});

test("分析室與物種委託並行，共用同一庫存，保留立案依據並拒收超出實測的記錄", () => {
  const w = park();
  train(w, "自然教育員");
  run(w, 400);
  const recorded = w.institute!.cases[0].lessons;
  assert.equal(launch(w, "生態"), "");
  assert.equal(commission(w, "赤狐", "救援"), "");
  assert.equal(w.institute!.materials, 3);
  run(w, 120);
  assert.equal(w.institute!.materials, 2);
  assert.equal(w.institute!.current!.phase, "待檢疫");
  assert.equal(w.research!.completed[0].sample, recorded);
  const other = load(w);
  other.research!.completed[0].sample = w.views + 1;
  assert.throws(() => load(other));
});

import { enqueueStudy, editStudyQueue, nextStudy } from "../src/research.ts";
test("候補不預扣，跳過缺前置的專案，停派可跨存讀，後續自動接案", () => {
  const w = park();
  train(w,"技術研究員");
  startWatch(w);
  const expenses = w.research!.expenses;
  assert.equal(enqueueStudy(w,"安全"),"");
  assert.equal(enqueueStudy(w,"設施"),"");
  assert.ok(enqueueStudy(w,"設施"));
  assert.equal(w.research!.expenses, expenses);
  assert.equal(w.institute!.materials,5);
  w.research!.holdQueue=true;
  run(w,600);
  const v=load(w), r=v.research!;
  assert.equal(nextStudy(v),undefined);
  delete r.holdQueue;
  assert.equal(nextStudy(v),"設施");
  tick(v);
  assert.equal(r.current?.topic,"設施");
  assert.equal(r.expenses,expenses+100);
  assert.equal(r.current?.progress,0);
  assert.deepEqual(r.queue,["安全"]);
  assert.deepEqual(load(v),v);
  run(v,160);
  assert.ok(discovered(v,"設施"));
  tick(v);
  assert.equal(r.current?.topic,"安全");
  assert.equal(r.queue,undefined);
  run(v,180);
  assert.ok(discovered(v,"安全"));
  assert.equal(r.expenses,expenses+215);
  assert.equal(v.institute!.materials,1);
  assert.deepEqual(load(v),v);
});
test("重排、手動插單、取消候補與存檔防重",()=>{
  const w=park(),r=w.research!;
  train(w,"自然教育員");
  train(w,"技術研究員");
  run(w,600);
  enqueueStudy(w,"設施");
  enqueueStudy(w,"生態");
  assert.equal(editStudyQueue(w,"生態",true),"");
  assert.equal(nextStudy(w),"生態");
  r.holdQueue=true;
  assert.equal(launch(w,"生態"),"");
  assert.deepEqual(r.queue,["設施"]);
  assert.ok(enqueueStudy(w,"生態"));
  assert.equal(editStudyQueue(w,"設施"),"");
  assert.equal(r.holdQueue,undefined);
  assert.equal(r.queue,undefined);
  assert.ok(editStudyQueue(w,"設施"));
  for(const queue of [["設施","設施"],["未知"],["生態"],[],null]){
    assert.throws(()=>load({...w,research:{...r,queue} as typeof r}));
  }
  run(w,120);
  assert.ok(enqueueStudy(w,"生態"));
  assert.deepEqual(load(w),w);
});
test("耗材用盡不派案，補貨後自動啟動且只收一次",()=>{
  const w=park(),r=w.research!;
  train(w,"自然教育員");
  run(w,600);
  w.institute!.materials=0;
  enqueueStudy(w,"生態");
  const cost=r.expenses;
  run(w,50);
  assert.equal(r.expenses,cost);
  assert.equal(supplies(w),"");
  run(w,5);
  assert.equal(r.expenses,cost+85);
  assert.equal(w.institute!.materials,4);
  assert.equal(r.current?.progress,4);
  assert.deepEqual(load(w),w);
});

import { waitCase } from "../src/institute.ts";
test("兩邊同時待派只剩一份耗材，先救援，補貨後研究再接案",()=>{
  const w=park();
  train(w,"自然教育員");
  run(w,600);
  w.institute!.materials=1;
  waitCase(w,"赤狐");
  enqueueStudy(w,"生態");
  tick(w);
  assert.equal(w.institute!.materials,0);
  assert.equal(w.institute!.current!.phase,"救援");
  assert.deepEqual(w.research!.queue,["生態"]);
  assert.equal(w.research!.current,undefined);
  assert.equal(supplies(w),"");
  tick(w);
  assert.equal(w.institute!.materials,4);
  assert.equal(w.research!.current?.topic,"生態");
  assert.deepEqual(load(w),w);
});

import { found, visit, remit } from "../src/federation.ts";
import { disciplines, specialists, researchTree } from "../src/research.ts";
test("六項跨園逆序候補按先修、耗材和保育點續派，完成後實際降低醫療與培育時間", () => {
  const home = park();
  assert.equal(borrow(home, 1800), "");
  for (const role of specialists) assert.equal(train(home, role), "");
  assert.equal(startWatch(home), "");
  assert.equal(recruit(home), "");
  assert.equal(request(home, 1), "");
  run(home, 700);
  complete(home, "生態");
  complete(home, "設施");
  assert.equal(supplies(home), "");
  complete(home, "醫療");
  complete(home, "安全");
  assert.equal(upgrade(home, 0), "");
  run(home, 100);
  complete(home, "環保");
  assert.equal(supplies(home), "");
  for (const task of ["救援", "檢疫", "康復"] as const) {
    if (home.institute!.current?.phase === "可安置") break;
    assert.equal(commission(home, "赤狐", task), "");
    run(home, home.institute!.current!.due! - home.time);
  }
  assert.equal(reserve(home, "放歸"), "");
  complete(home, "遺傳");
  for (let i = 0; i < 7200 && home.cash < 1200; i++) tick(home);
  assert.equal(found(home, 3), "");
  const w = visit(load(home), 1)!;
  assert.equal(establish(w), "");
  assert.equal(install(w), "");
  for (const role of specialists) assert.equal(train(w, role), "");
  for (const topic of [...disciplines].reverse())
    assert.equal(enqueueStudy(w, topic, 0), "");
  assert.equal(nextStudy(w), "設施");
  const cost = w.research!.expenses;
  run(w, 500);
  assert.equal(
    w.research!.current!.progress,
    w.research!.current!.duration / 2,
  );
  assert.equal(w.institute!.materials, 0);
  assert.equal(supplies(w), "");
  run(w, 500);
  assert.equal(w.research!.completed.length, 5);
  assert.deepEqual(w.research!.queue, ["遺傳"]);
  assert.equal(supplies(w), "");
  assert.equal(nextStudy(w), undefined);
  const back = visit(load(w), 0)!;
  assert.equal(remit(back, back.peers![0], "保育點"), "");
  const dest = visit(load(back), 1)!;
  run(dest, 121);
  const r = dest.research!;
  assert.equal(r.completed.length, 6);
  assert.equal(r.queueSources, undefined);
  assert.equal(r.queue, undefined);
  assert.equal(
    r.expenses - cost,
    disciplines.reduce((sum, t) => sum + researchTree[t].fund, 0),
  );
  assert.equal(dest.institute!.materials, 3);
  assert.equal(dest.institute!.points, 0);
  for (const record of r.completed) {
    assert.equal(record.source, 0);
    assert.equal(record.duration, researchTree[record.topic].ticks / 2);
  }
  assert.equal(duration(dest, "赤狐", "檢疫"), 53);
  assert.equal(duration(dest, "楔齒龍", "培育"), 113);
  assert.deepEqual(load(dest), dest);
});
