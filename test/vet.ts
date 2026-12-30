import { newPark } from "../src/regions.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { coalForest, expand, phases } from "../src/blueprint.ts";
import { openLedger, statement } from "../src/finance.ts";
import { startWatch, alarm } from "../src/safety.ts";
import {
  request,
  visitQueue, prioritizeVisit,
  recruit,
  provision,
  shift,
  revoke,
  isolate,
} from "../src/vet.ts";
import {
  fresh,
  demo,
  tick,
  hire,
  edit,
  gate,
  links,
  type World,
} from "../src/world.ts";

const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-31" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
function wait(w: World, until: () => boolean, n = 1500) {
  while (n-- > 0 && !until()) tick(w);
  assert.ok(until(), JSON.stringify(w.vet));
}
function park() {
  const w = expand(fresh(), 0, false, coalForest).world!;
  openLedger(w);
  hire(w, true);
  w.open = true;
  assert.equal(recruit(w), "");
  return w;
}
test("真實巡診通過步道與工作門，接觸前不治療，途中與診察重載不重複扣藥", () => {
  let w = park();
  w.animals[0].health = 52;
  assert.equal(request(w, 1), "");
  assert.ok(request(w, 1));
  const steps = [];
  for (let i = 0; i < 103; i++) {
    const before = w.vet!.staff.p;
    tick(w);
    const after = w.vet!.staff.p;
    if (before !== after) {
      assert.ok(links(w, before).includes(after));
      steps.push(after);
    }
    if (i === 42) w = load(w);
    assert.equal(w.animals[0].health, 52);
    assert.equal(w.vet!.stock, 2);
  }
  assert.deepEqual(steps, [22, 37, 36]);
  assert.ok(w.vet!.progress > 0);
  assert.ok(links(w, w.vet!.staff.p).includes(w.animals[0].p));
  assert.ok(provision(w, "保養"));
  assert.ok(edit(w, 36, "拆除"));
  const other = load(w);
  run(w, 115);
  run(other, 115);
  assert.deepEqual(other, w);
  assert.equal(w.animals[0].health, 100);
  assert.equal(
    w.animals[0].journal?.filter((e) => e.kind === "治療").length,
    1,
  );
  assert.equal(w.vet!.history[0].before, 52);
  assert.equal(w.vet!.checks, 1);
  assert.equal(w.vet!.treatments, 1);
  assert.equal(w.vet!.stock, 1);
  assert.equal(w.vet!.staff.p, gate);
  assert.equal(w.finance!.totals.vet, 120 + 16 * 2);
  assert.equal(statement(w)!.unclassified, 0);
});
test("工作區、急件優先、預約撤銷、改由人工治療與安全警報不會造成重複用藥", () => {
  const w = park(),
    v = w.vet!;
  v.zone = "西區";
  assert.match(request(w, 2), /工作區/);
  v.zone = "全園";
  w.animals[1].health = 41;
  assert.equal(request(w, 1), "");
  run(w, 10);
  assert.equal(v.target, 2);
  revoke(w, 1);
  assert.deepEqual(v.orders, []);
  wait(w, () => v.progress > 0);
  assert.equal(edit(w, w.animals[1].p, "治療"), "");
  assert.equal(v.target, undefined);
  assert.equal(v.stock, 2);
  assert.equal(v.history.at(-1)?.outcome, "手動接手");
  run(w, 200);
  assert.equal(v.treatments, 0);
  assert.equal(w.finance!.totals.care, 75);
  assert.equal(startWatch(w), "");
  w.animals[0].health = 52;
  wait(w, () => v.target === 1);
  assert.equal(alarm(w), "");
  tick(w);
  assert.equal(v.target, undefined);
  assert.equal(load(w).vet!.stock, 2);
});
test("缺藥會留單與記錄，排休補藥後完成；器材耗損須保養，訓練縮短診察", () => {
  const w = park(),
    v = w.vet!;
  v.auto = false;
  const patient = w.animals[0];
  patient.timer = 2500;
  patient.action = "休息";
  function book() {
    patient.health = 66;
    patient.hunger = 20;
    patient.thirst = 20;
    assert.equal(request(w, patient.id), "");
    const n = v.checks;
    wait(w, () => v.checks === n + 1);
    wait(w, () => v.staff.p === gate && !v.staff.t);
  }
  book();
  book();
  book();
  assert.equal(v.stock, 0);
  assert.equal(v.history.at(-1)?.outcome, "缺藥");
  assert.match(visitQueue(w).get(1)!, /缺藥/);
  assert.deepEqual(v.orders, [1]);
  assert.equal(patient.health, 66);
  shift(w);
  const wages = w.finance!.totals.vet;
  run(w, 110);
  assert.equal(w.finance!.totals.vet, wages);
  assert.equal(provision(w, "補藥"), "");
  assert.equal(provision(w, "訓練"), "");
  assert.ok(provision(w, "訓練"));
  shift(w);
  wait(w, () => v.progress === 1);
  run(w, 18);
  assert.equal(v.stock, 3);
  tick(w);
  assert.equal(v.stock, 2);
  wait(w, () => v.staff.p === gate && !v.staff.t);
  assert.equal(v.wear, 4);
  assert.equal(v.treatments, 3);
  assert.equal(request(w, 1), "");
  run(w, 100);
  assert.equal(v.checks, 4);
  assert.equal(provision(w, "保養"), "");
  wait(w, () => v.checks === 5);
  assert.equal(load(w).vet!.repairs, 1);
});
test("虛構棲熱來自長期失衡，接觸傳播與防護可對照，手動治療解除病例", () => {
  const w = fresh();
  assert.equal(edit(w, 50, "赤狐"), "");
  assert.equal(edit(w, 51, "赤狐"), "");
  assert.equal(recruit(w), "");
  w.vet!.auto = false;
  for (const a of w.animals) {
    a.action = "休息";
    a.timer = 250;
  }
  w.animals[0].health = 91;
  w.animals[0].hunger = 95;
  run(w, 100);
  assert.equal(w.vet!.cases[1].source, 0);
  assert.equal(w.vet!.cases[2], undefined);
  const other = load(w);
  assert.equal(isolate(w, 1), "");
  assert.ok(isolate(w, 1));
  run(w, 100);
  run(other, 100);
  assert.equal(w.vet!.cases[2], undefined);
  assert.equal(other.vet!.cases[2].source, 1);
  assert.equal(edit(w, 50, "治療"), "");
  assert.deepEqual(load(w).vet!.cases, {});
});
test("水族靠岸才可看診，安全缺口與阻斷返程會被拒絕", () => {
  const w = expand(fresh(), 0, false, phases).world!;
  hire(w, true);
  recruit(w);
  w.animals[0].health = 52;
  assert.equal(request(w, 1), "");
  wait(w, () => w.vet!.progress > 0);
  assert.notEqual(w.land[w.vet!.staff.p].type, "池塘");
  assert.ok(links(w, w.vet!.staff.p).includes(w.animals[0].p));
  assert.equal(edit(w, 36, "拆除"), "");
  assert.match(edit(w, 36, "圍欄")!, /獸醫返程/);
  wait(w, () => w.vet!.treatments === 1);
  assert.equal(load(w).vet!.stock, 1);
});
test("舊帳缺獸醫與回收欄位可遷移，多載一次結果一致，偽造存貨或職員位置被拒", () => {
  const w = fresh(),
    f = openLedger(w);
  run(w, 650);
  for (const item of [f.totals, ...f.days, ...f.months]) {
    Reflect.deleteProperty(item, "vet");
    Reflect.deleteProperty(item, "salvage");
  }
  const migrated = load(w);
  assert.equal(migrated.finance!.totals.vet, 0);
  assert.equal("vet" in migrated, false);
  assert.equal(statement(migrated)!.delta("salvage"), 0);
  assert.deepEqual(load(migrated), migrated);
  assert.equal(recruit(migrated), "");
  const valid = load(migrated);
  for (const change of [
    (v: World) => v.vet!.stock++,
    (v: World) => (v.vet!.staff.p = 225),
    (v: World) => (v.vet!.orders = [1234]),
    (v: World) => (v.vet!.progress = 1),
    (v: World) => (v.finance!.totals.vet = -1),
  ]) {
    const bad = structuredClone(valid);
    change(bad);
    assert.throws(() => load(bad));
  }
});
test("沙盒預防疾病開關只阻止發病，健康仍會受缺料影響", () => {
  for (const protect of [true, false]) {
    const w = newPark("沙盒", 0, 0, 497, protect ? ["預防疾病"] : []);
    assert.equal(edit(w, 50, "赤狐"), "");
    assert.equal(recruit(w), "");
    w.vet!.auto = false;
    const a = w.animals[0];
    a.health = 91;
    a.hunger = 96;
    a.action = "休息";
    a.timer = 150;
    run(w, 100);
    assert.ok(a.health < 91);
    assert.equal(!!load(w).vet!.cases[1], !protect);
  }
});
test("池心預約僅在同池岸邊接觸，診察前保留藥量和個體移動",()=>{
  const w=demo("河鱸");
  recruit(w);
  const a=w.animals[0],v=w.vet!;
  a.health=52;
  assert.ok(links(w,a.p).every(p=>["池塘","圍欄"].includes(w.land[p].type)));
  assert.equal(request(w,a.id),"");
  let seenBank=false;
  const positions=new Set([a.p]);
  for(let n=0;n<600&&!v.progress;n++){
    tick(w);
    if(v.status==="岸邊等候靠近")seenBank=true;
    positions.add(a.p);
    assert.equal(v.stock,2);
    assert.notEqual(w.land[v.staff.p].type,"池塘");
  }
  assert.ok(seenBank && positions.size>1);
  assert.equal(v.progress,1);
  assert.ok(links(w,v.staff.p).includes(a.p));
  assert.equal(w.land[v.staff.p].h,w.land[a.p].h);
  const copy=load(w);
  run(copy,39);run(w,39);
  assert.deepEqual(copy,w);
  assert.equal(v.treatments,1);
  assert.equal(v.stock,1);
});
test("已在時限內接觸的診察不因返程計時取消，存讀保留連續診察時間",()=>{
  const w=demo("灣鱷");
  recruit(w);
  assert.equal(request(w,1),"");
  wait(w,()=>w.vet!.progress===1);
  // Simulate a dispatch that took the entire 600-tick approach budget.
  const v=w.vet!;
  w.time=700;
  v.started=100;
  tick(w);
  assert.equal(v.progress,2);
  const copy=load(w);
  run(copy,38);run(w,38);
  assert.deepEqual(w,copy);
  assert.equal(v.checks,1);
});

test("候診提前可存讀，出診中調序不改目標，完成後依序消單", () => {
  let w = park();
  for (const id of [1,2]) assert.equal(request(w,id), "");
  const before = structuredClone(w);
  assert.equal(visitQueue(w).get(1), "候選 1");
  assert.deepEqual(w,before);
  assert.ok(prioritizeVisit(w,99));
  assert.equal(prioritizeVisit(w,2), "");
  assert.ok(prioritizeVisit(w,2));
  w = load(w);
  const v = w.vet!;
  assert.deepEqual(v.orders,[2,1]);
  assert.equal(visitQueue(w).get(2),"候選 1");
  wait(w,()=>v.target !== undefined);
  assert.equal(v.target,2);
  assert.equal(prioritizeVisit(w,1),"");
  assert.ok(prioritizeVisit(w,2));
  assert.equal(v.target,2);
  assert.equal(visitQueue(w).get(2),"已出診");
  wait(w,()=>v.checks===2);
  assert.deepEqual(v.history.map(r=>r.id),[2,1]);
  assert.deepEqual(v.orders,[]);
  assert.equal(v.stock,2);
  assert.ok(prioritizeVisit(w,1));
  load(w);
});
test("區外候診說明和急診派工一致，切回全園恢復", () => {
  const w = park(), v=w.vet!;
  for(const id of [1,2]) assert.equal(request(w,id),"");
  v.zone="西區";
  assert.match(visitQueue(w).get(2)!,/區外/);
  v.zone="全園";
  w.animals[1].health=38;
  assert.equal(visitQueue(w).get(2),"候選 1");
  wait(w,()=>!!v.target);
  assert.equal(v.target,2);
  wait(w,()=>v.treatments===1);
  assert.equal(v.stock,1);
  assert.deepEqual(v.orders,[1]);
});
