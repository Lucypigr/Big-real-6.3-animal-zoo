import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, toolCost } from "../src/world.ts";
import { begin } from "../src/family.ts";
import { decode } from "../src/archive.ts";
import { projectRearing, trialTrays, trayDraft } from "../src/rearing.ts";
import { growth } from "../src/growth.ts";

test("預測不改現況，拒絕無效配對和空間不足", () => {
  const w = demo("細吻魚龍"),
    before = structuredClone(w);
  assert.match(projectRearing(w, 1, 2).error, /擴充 5 格/);
  assert.match(projectRearing(w, 1, 1).error, /雌雄/);
  assert.match(projectRearing(w, 1, -1).error, /找不到/);
  assert.deepEqual(w, before);
});
test("試算能辨識有存糧仍無法及時取食，實際施工、讀檔與成年財務符合預測", () => {
  const w = demo("南非劍羚"),
    snapshot = structuredClone(w);
  const base = projectRearing(w, 2, 1);
  assert.ok(base.warning && base.warning.hunger > 90 && base.warning.stock > 0);
  assert.ok(base.minHealth < 50);
  const plan = trialTrays(w, 1, 2);
  assert.deepEqual(w, snapshot);
  assert.ok(plan);
  assert.equal(plan.health, 100);
  assert.equal(trayDraft(w, 1, 7), undefined);
  const build = trayDraft(w, 1, plan.tile)!;
  assert.equal(build.cash, w.cash - toolCost("食臺"));
  assert.equal(trayDraft(build, 1, plan.tile), undefined);
  assert.equal(begin(build, 2, 1), "");
  assert.match(projectRearing(build, 1, 2).error, /已有/);
  const real = decode(
    JSON.stringify({ world: build, date: "2026-12-30" }),
  ).world;
  let lowest = real.cash;
  while (
    real.time < 20000 &&
    (!real.animals[2] || growth(real.animals[2], real.time).remaining)
  ) {
    tick(real);
    lowest = Math.min(lowest, real.cash);
    assert.ok(real.animals.every((a) => a.health === 100));
  }
  assert.equal(growth(real.animals[2], real.time).stage, "成年");
  assert.equal(real.cash, plan.cash);
  assert.equal(lowest, plan.lowest);
  assert.deepEqual(w, snapshot);
});

import { BuildHistory } from "../src/plots.ts";
import { familySpace } from "../src/family.ts";
import { supply } from "../src/world.ts";

test("食臺移設拒絕使用中、預約配送、費用不足和無效地點，不先拆舊臺", () => {
  const w = demo("甲龍");
  const reject = () => {
    const before = structuredClone(w);
    assert.equal(trayDraft(w, 1, 157, 124), undefined);
    assert.deepEqual(w, before);
  };
  assert.equal(trayDraft(w, 1, 157, 7), undefined);
  assert.equal(trayDraft(w, 1, 96, 124), undefined);
  const cash = w.cash;
  w.cash = 99;
  reject();
  w.cash = cash;
  w.animals[0].path = [124];
  reject();
  w.animals[0].path = [];
  w.land[124].stock = 1;
  assert.equal(supply(w, 124), "");
  reject();
});

test("三座滿額園區移設、撤銷、重做，親子全程健康且成年結餘與預測一致", () => {
  for (const species of ["甲龍", "釘狀龍", "祖魯龍"] as const) {
    const w = demo(species);
    const history = new BuildHistory();
    const snapshot = structuredClone(w);
    const space = familySpace(w, w.animals[0]);
    assert.equal(space.space, space.demand);
    const plan = trialTrays(w, 1, 2);
    assert.ok(plan && plan.from !== undefined, species);
    assert.deepEqual(w, snapshot);
    const draft = trayDraft(w, 1, plan.tile, plan.from)!;
    assert.equal(draft.cash, w.cash - 100);
    assert.equal(draft.land[plan.from].type, "草地");
    assert.equal(draft.land[plan.from].stock, 0);
    assert.equal(draft.land[plan.tile].stock, 10);
    assert.equal(familySpace(draft, draft.animals[0]).space, space.space);
    history.record(w, JSON.stringify(w), draft);
    const undo = history.step(draft, "undo")!;
    assert.equal(JSON.stringify(undo), JSON.stringify(w));
    const next = history.step(undo, "redo")!;
    assert.equal(JSON.stringify(next), JSON.stringify(draft));
    assert.equal(begin(next, 1, 2), "");
    const real = decode(
      JSON.stringify({ world: next, date: "2026-12-30" }),
    ).world;
    let lowest = real.cash,
      delivered = 0,
      meals = 0;
    while (
      real.time < 30000 &&
      (!real.animals[2] || growth(real.animals[2], real.time).remaining)
    ) {
      const stock = real.land[plan.tile].stock;
      tick(real);
      if (real.land[plan.tile].stock > stock) delivered++;
      if (real.land[plan.tile].stock < stock) meals++;
      lowest = Math.min(lowest, real.cash);
      assert.ok(
        real.animals.every((a) => a.health === 100),
        species,
      );
    }
    assert.equal(growth(real.animals[2], real.time).stage, "成年");
    assert.equal(real.cash, plan.cash);
    assert.ok(lowest >= 0);
    assert.equal(lowest, plan.lowest);
    console.log(
      species,
      plan.from,
      plan.tile,
      meals,
      delivered,
      real.time,
      lowest,
      real.cash,
    );
    assert.ok(meals > 0, species);
    assert.ok(delivered > 0, species);
  }
});

import { trialWater, waterDraft } from "../src/rearing.ts";
import { accessRules, edit } from "../src/world.ts";

test("新增飲水岸不合併池塘、不佔用設施或預支工程款", () => {
  const w = demo("黑鳶");
  assert.equal(waterDraft(w, 1, 96), undefined);
  assert.equal(waterDraft(w, 1, 111), undefined);
  assert.equal(waterDraft(w, 1, 7), undefined);
  assert.equal(waterDraft(demo("甲龍"), 1, 140), undefined);
  w.cash = 79;
  const before = structuredClone(w);
  assert.equal(trialWater(w, 1, 2), undefined);
  assert.equal(waterDraft(w, 1, 140), undefined);
  assert.deepEqual(w, before);
});

test("黑鳶飲水試算保持原狀，施工撤銷、重做、重載後真實抵岸並養至成年", () => {
  const w = demo("黑鳶"),
    before = structuredClone(w);
  const risk = projectRearing(w, 1, 2);
  assert.ok(risk.warning && risk.warning.thirst > 90);
  const plan = trialWater(w, 2, 1);
  assert.deepEqual(w, before);
  assert.ok(plan && plan.health === 100 && plan.lowest >= 0);
  const d = waterDraft(w, 1, plan.tile)!;
  assert.equal(d.cash, w.cash - toolCost("池塘"));
  assert.equal(waterDraft(d, 1, plan.tile), undefined);
  const h = new BuildHistory();
  h.record(w, JSON.stringify(w), d);
  const undo = h.step(d, "undo")!;
  assert.equal(JSON.stringify(undo), JSON.stringify(before));
  const next = h.step(undo, "redo")!;
  assert.equal(begin(next, 2, 1), "");
  const real = decode(
    JSON.stringify({ world: next, date: "2026-12-30" }),
  ).world;
  let visits = 0,
    low = real.cash;
  while (
    real.time < 10000 &&
    (!real.animals[2] || growth(real.animals[2], real.time).remaining)
  ) {
    tick(real);
    low = Math.min(low, real.cash);
    for (const a of real.animals) {
      assert.equal(a.health, 100);
      if (
        a.action === "飲水" &&
        a.timer === 30 &&
        accessRules(real, a).bank(a.p) === plan.tile
      ) {
        assert.equal(a.thirst, 0);
        visits++;
      }
    }
  }
  assert.ok(visits > 0);
  assert.equal(growth(real.animals[2], real.time).stage, "成年");
  assert.equal(real.cash, plan.cash);
  assert.equal(low, plan.lowest);
});

import { compatible, recognitionTicks } from "../src/encounters.ts";
import { cancel, courtshipTicks } from "../src/family.ts";
for(const species of ["哈斯特鷹","矛頜翼龍","普氏野馬","印度花鹿","恐爪龍","洞熊"] as const){
  test(species+" 遲配對能在試算內會合，接觸中讀檔保留認親時間，取消不繁育",()=>{
    let w=demo(species);
    while(w.time<300) tick(w);
    const prediction=projectRearing(w,1,2);
    assert.equal(prediction.outcome,"已模擬至成年");
    assert.equal(begin(w,1,2),"");
    let streak=0,reloaded=false;
    while(w.time<6300 && !w.animals[0].brood?.laid){
      tick(w);
      const [a,b]=w.animals;
      streak=compatible(w,a,b)?streak+1:0;
      if(streak===recognitionTicks-1 && !reloaded){
        const snapshot=JSON.stringify({world:w,date:"2026-12-30"});
        const stopped=decode(snapshot).world;
        assert.ok(cancel(stopped,1));
        tick(stopped);
        assert.ok(!stopped.animals[0].brood);
        w=decode(snapshot).world;
        assert.equal(courtshipTicks(w,w.animals[0]),recognitionTicks-1);
        reloaded=true;
      }
    }
    assert.ok(reloaded);
    assert.equal(w.animals[0].brood?.laid,w.time);
    assert.ok(streak>=recognitionTicks);
    while(!w.animals[2] && w.time<6300) tick(w);
    assert.equal(w.time-300,prediction.born);
    assert.deepEqual([w.animals[2].parents?.dam,w.animals[2].parents?.sire],[1,2]);
  });
}

test("同一步進食先扣健康再清空飢餓，成年試算能追溯原因與比較新食臺",()=>{
  const w=demo("哈斯特鷹");
  while(w.time<300)tick(w);
  const before=structuredClone(w), result=projectRearing(w,1,2);
  assert.equal(result.warning?.action,"進食");
  assert.ok(result.warning && result.warning.hunger>90 && result.warning.stock>0);
  assert.equal(result.maxHunger,result.warning.hunger);
  const plan=trialTrays(w,1,2);
  const checked:number[]=[];
  assert.deepEqual(trialTrays(w,1,2,n=>checked.push(n)),plan);
  assert.deepEqual(checked,[1,2,3,4]);
  assert.deepEqual(w,before);
  assert.ok(plan && plan.health===100 && plan.lowest>=0);
  const actual=trayDraft(w,1,plan.tile,plan.from)!;
  assert.equal(begin(actual,1,2),"");
  while(actual.time<18000 && (!actual.animals[2]||growth(actual.animals[2],actual.time).remaining)){
    tick(actual);
    for(const a of actual.animals)assert.equal(a.health,100);
  }
  assert.equal(growth(actual.animals[2],actual.time).stage,"成年");
  assert.equal(actual.cash,plan.cash);
});

test("增設食臺跳過中途透支的位置，即使該方案期末有盈餘", () => {
  const w = demo("白腹海鵰");
  while (w.time < 600) tick(w);
  const original = projectRearing(trayDraft(w, 1, 156)!, 1, 2);
  assert.ok(
    original.lowest! < 0 && original.cash! < 0 && original.minHealth === 100,
  );
  assert.equal(trialTrays(w, 1, 2)?.tile, 157);
  // Isolate the temporary deficit with a synthetic opening cash reserve.
  w.cash += 220;
  const unsafe = projectRearing(trayDraft(w, 1, 156)!, 1, 2);
  assert.ok(unsafe.lowest! < 0 && unsafe.cash! > 0 && unsafe.minHealth === 100);
  const safe = trialTrays(w, 1, 2);
  assert.ok(safe && safe.health === 100 && safe.lowest >= 0);
  assert.notEqual(safe.tile, 156);
});

import { readFileSync } from "node:fs";
import { flightSegment } from "../src/flight.ts";
import { inFlight, planarContact } from "../src/encounters.ts";

test("舊版飛越接觸讀檔保留歷史，雙方解除即時互動，單邊偽造仍拒載", () => {
  const raw = readFileSync(
    new URL("./fixtures/flyby-f2ad74b.json", import.meta.url),
    "utf8",
  );
  const original = JSON.parse(raw);
  const [a, b] = original.world.animals;
  assert.ok(planarContact(original.world, a, b));
  assert.ok(inFlight(original.world, b));
  assert.ok(!compatible(original.world, a, b));
  assert.ok(a.memory && b.memory);
  const restored = decode(raw);
  delete a.contact;
  assert.throws(() => decode(JSON.stringify(original)));
  delete b.contact;
  assert.deepEqual(restored.world, original.world);
  assert.deepEqual(decode(JSON.stringify(restored)).world, restored.world);
});

test("哈斯特鷹最後一格步行接近，連飛跨格、巡遊和坡地仍保留飛行", () => {
  let w = demo("哈斯特鷹");
  while (w.time < 300) tick(w);
  w = trayDraft(w, 1, 142)!;
  assert.equal(begin(w, 1, 2), "");
  while (w.time < 2004) tick(w);
  const [a, b] = w.animals;
  assert.equal(a.brood?.laid, w.time);
  assert.equal(a.action, "社交");
  assert.equal(a.path.length, 1);
  assert.ok(a.t > 0 && !flightSegment(w, a) && compatible(w, a, b));
  assert.equal(a.memory?.at, w.time);
  const pass = { ...a, t: 0, passage: { length: 2, crossed: 1 } };
  assert.ok(inFlight(w, pass) && !compatible(w, pass, b));
  assert.ok(!compatible(w, { ...a, action: "巡遊" }, b));
  assert.ok(inFlight(w, { ...a, path: [...a.path, a.p] }));
  w.land[a.path[0]].h++;
  assert.ok(inFlight(w, a));
});

test("哈斯特鷹自然落地相遇後完成一次互動，途中讀檔仍只記一次", () => {
  const w = demo("哈斯特鷹");
  while (w.time < 6000 && !w.animals[0].contact) tick(w);
  const [a, b] = w.animals;
  assert.equal(a.contact?.since, w.time);
  assert.ok(!a.path.length && !b.path.length);
  assert.ok(a.timer >= recognitionTicks && b.timer >= recognitionTicks);
  const next = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
  for (let i = 0; i < recognitionTicks; i++) {
    tick(next);
    for (const actor of next.animals) assert.ok(!inFlight(next, actor));
  }
  for (const actor of next.animals) {
    assert.equal(actor.memory?.at, w.time + recognitionTicks - 1);
    assert.equal(actor.memory?.count, 1);
    assert.equal(actor.journal?.filter((e) => e.kind === "互動").length, 1);
  }
});

for (const species of ["長毛象", "基龍", "南非劍羚"] as const) {
  test(species + " 食臺前交會時保留覓食通道，雙親健康至幼體出生", () => {
    const w = demo(species);
    while (w.time < 450) tick(w);
    assert.equal(begin(w, 1, 2), "");
    const [dam, sire] = w.animals;
    while (dam.brood && w.time < 7650) {
      tick(w);
      assert.equal(Math.min(dam.health, sire.health), 100);
      assert.notEqual(dam.p, sire.p);
    }
    assert.equal(w.animals[2]?.parents?.dam, dam.id);
    assert.equal(w.animals[2]?.parents?.sire, sire.id);
  });
}

test("半水棲幼體缺水，增建分離池後重載至成年，施工可復原", () => {
  const w=demo("澳洲淡水鱷");
  assert.equal(edit(w,83,"拆除"),"");
  const before=structuredClone(w);
  const base=projectRearing(w,1,2);
  assert.equal(base.firstLoss,920);
  assert.ok(base.warning!.thirst>90);
  const plan=trialWater(w,1,2)!;
  assert.equal(plan.tile,125);
  assert.equal(plan.health,100);
  assert.equal(waterDraft(w,1,96),undefined);
  const draft=waterDraft(w,1,plan.tile)!;
  assert.deepEqual(w,before);
  assert.equal(w.cash-draft.cash,toolCost("池塘"));
  assert.equal(waterDraft(draft,1,plan.tile),undefined);
  const h=new BuildHistory();
  h.record(w,JSON.stringify(w),draft);
  const undo=h.step(draft,"undo")!;
  assert.deepEqual(undo,before);
  const next=h.step(undo,"redo")!;
  assert.equal(begin(next,1,2),"");
  const real=decode(JSON.stringify({world:next,date:"2026-12-30"})).world;
  let low=real.cash;
  while(real.time<15000 && (!real.animals[2]||growth(real.animals[2],real.time).remaining)){
    tick(real);
    low=Math.min(low,real.cash);
    assert.ok(real.animals.every(a=>a.health===100));
  }
  assert.ok(real.time<15000);
  assert.equal(real.cash,plan.cash);
  assert.equal(low,plan.lowest);
  w.cash=toolCost("池塘")-1;
  assert.equal(waterDraft(w,1,plan.tile),undefined);
});
