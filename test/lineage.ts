import { foxCare } from "../src/foxCare.ts";
import { mammalCare, hasMeal, nurse } from "../src/nursing.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, x, type World } from "../src/world.ts";
import { found, visit } from "../src/federation.ts";
import { begin, founderBalance, related } from "../src/family.ts";
import { recruit } from "../src/vet.ts";
import { closeWard } from "../src/ward.ts";
import { toggleLife, lastJournal, lifespan } from "../src/lifetime.ts";
import { prepare, relocate, kin } from "../src/relocate.ts";
import { decode } from "../src/archive.ts";
import { pattern } from "../src/pigment.ts";
import { borrow } from "../src/finance.ts";

const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function source(count = 2, ill = false) {
  const w = demo("赤狐");
  w.open = false;
  assert.equal(begin(w, 1, 2), "");
  while (w.animals.length === 2 && w.time < 1200) tick(w);
  assert.equal(w.animals.length, 3);
  toggleLife(w);
  if (ill) {
    w.animals[1].health = 0;
    for (let i = 0; i <= 1200; i++) tick(w);
  } else {
    w.time = lifespan(w.animals[count === 1 ? 1 : 0]) - 1;
    tick(w);
  }
  assert.equal(w.life!.records.length, count);
  assert.equal(borrow(w, 1800), "");
  assert.equal(recruit(w), "");
  assert.equal(found(w, 0), "");
  return reload(w);
}
function inspect(w: World) {
  const q = w.vet!.ward!;
  for (let i = 0; i < 3000 && q.stable < q.duration; i++) tick(w);
  assert.equal(closeWard(w), "");
  return reload(w);
}
for (const n of [1, 2])
  test("家系遷園及返園只計活體、保留 " + n + " 筆離世與日誌，排除親緣", () => {
    const w = source(n),
      before = structuredClone(w);
    const coat = pattern(w, w.animals.at(-1)!);
    const move = prepare(w, 1, 3);
    assert.deepEqual(w, before);
    assert.equal(move.error, "");
    assert.equal(move.memorialCount, n);
    assert.equal(move.care, 50 + 15 * (3 - n));
    assert.equal(move.fare, 100 + 40 * (3 - n));
    const target = reload(move.world!);
    assert.equal(target.life!.started, undefined);
    assert.equal(target.life!.records.length, n);
    assert.equal(target.peers![0].life!.records.length, 0);
    assert.equal(target.vet!.ward!.ids.length, 3 - n);
    assert.equal(kin(target, 3).length, 3 - n);
    assert.equal(
      founderBalance(target, "赤狐").effective,
      founderBalance(w, "赤狐").effective,
    );
    assert.equal(pattern(target, target.animals.at(-1)!), coat);
    const next = inspect(target);
    const back = relocate(next, 0, 3);
    assert.equal(back.error, "");
    const home = reload(back.world!);
    assert.equal(home.life!.records.length, n);
    assert.equal(home.animals.at(-1)!.id, 6);
    assert.equal(pattern(home, home.animals.at(-1)!), coat);
    assert.ok(
      related(home, home.animals.at(-1)!, home.life!.records[0].animal),
    );
    for (const r of home.life!.records) {
      const prior = w.life!.records.find((m) => m.animal.id === r.origin!.id)!;
      assert.equal(r.origin!.at, prior.at);
      assert.deepEqual(lastJournal(home, r), prior.animal.journal);
    }
    assert.equal(reload(visit(home, 1)!).life!.records.length, 0);
  });
test("病危紀錄跨園保留診斷時鐘，拒絕時間錯置、復生、重複和失聯", () => {
  const w = source(1, true);
  const move = prepare(w, 1, 3);
  assert.equal(move.error, "");
  const park = reload(move.world!);
  const m = park.life!.records[0];
  assert.equal(m.origin!.reason, "病危");
  assert.equal(m.origin!.at - m.origin!.criticalSince!, 1200);
  for (const mutate of [
    (q: World) => q.life!.records[0].origin!.at++,
    (q: World) => q.life!.records[0].origin!.id++,
    (q: World) => q.life!.records.push(q.life!.records[0]),
    (q: World) => q.peers![0].district!.departures!.splice(1, 1),
    (q: World) => {
      const a = q.life!.records.pop()!.animal;
      a.action = "適應";
      q.animals.push(a);
    },
    (q: World) => delete q.life!.records[0].origin,
  ]) {
    const q = structuredClone(park);
    mutate(q);
    assert.throws(() => reload(q));
  }
});

test("母乳照護按實際母幼接觸轉移營養，不能重用餐食、借用父親或替代原本留魚", () => {
  assert.equal(mammalCare("灣鱷"), false);
  assert.equal(mammalCare("黑鳶"), false);
  assert.equal(mammalCare("異齒龍"), false);
  const w = demo("赤狐");
  assert.equal(begin(w, 1, 2), "");
  while (w.time < 2271) tick(w);
  const [dam,, child] = w.animals;
  assert.equal(child.contact?.peer, dam.id);
  assert.ok(hasMeal(dam));
  const opted = reload({ ...w, nursing: true });
  for (const issue of ["未進食", "母獸口渴", "母獸體弱", "幼體已飽"]) {
    const bad = structuredClone(opted);
    if (issue === "未進食") delete bad.animals[0].journal;
    if (issue === "母獸口渴") bad.animals[0].thirst = 43;
    if (issue === "母獸體弱") bad.animals[0].health = 80;
    if (issue === "幼體已飽") bad.animals[2].hunger = 5;
    tick(bad);
    assert.notEqual(bad.animals[2].journal?.at(-1)?.kind, "接受哺乳", issue);
  }
  tick(w);
  tick(opted);
  assert.equal(child.hunger - opted.animals[2].hunger, 15);
  assert.equal(opted.animals[0].hunger, dam.hunger + 15);
  assert.deepEqual(w.land, opted.land);
  const saved = reload(opted);
  assert.equal(hasMeal(saved.animals[0]), false);
  saved.animals[2].hunger = 25;
  nurse(saved,new Map(saved.animals.map(a=>[a.id,a])));
  assert.equal(saved.animals[2].hunger,25);
  delete opted.nursing;
  assert.deepEqual(reload(opted),opted);
  const falseParent=structuredClone(opted);
  falseParent.animals[2].journal!.at(-1)!.value=2;
  assert.throws(()=>reload(falseParent));
  assert.throws(()=>reload({...opted,nursing:1} as unknown as World));
});

for (const [species, at] of [["赤狐", 2272], ["北極狐", 2200]] as const)
  test(species+"母幼靠近、停留與退出不跨越鄰格，重載不重複結算",()=>{
    const w=demo(species);
    w.nursing=true;
    assert.equal(begin(w,1,2),"");
    while(w.time<at-9)tick(w);
    const [dam,,kit]=w.animals;
    const positions=[dam.p,kit.p];
    let replay:World|undefined;
    for(let t=-9;t<=28;t++){
      const mother=foxCare(w,dam,kit,w.time,0);
      const young=foxCare(w,kit,dam,w.time,0);
      assert.deepEqual([dam.p,kit.p],positions);
      if(t===28){
        assert.equal(mother,undefined);
        assert.equal(young,undefined);
        break;
      }
      assert.ok(mother&&young);
      const md=Math.hypot(mother.dx,mother.dz), yd=Math.hypot(young.dx,young.dz);
      assert.ok(md<1.5&&yd<1.5);
      if(t>=0&&t<=13)assert.ok(3-md-yd<.45&&3-md-yd>.24);
      if(t===-9||t===27)assert.ok(md+yd<.05);
      if(t===4)replay=reload(w);
      tick(w);
      if(replay)tick(replay);
    }
    assert.deepEqual(replay,w);
    assert.equal(kit.journal!.filter(e=>e.kind==="接受哺乳").length,1);
    assert.equal(dam.journal!.filter(e=>e.kind==="哺乳給").length,1);
  });

import { pairVisit, visitNote } from "../src/pairVisit.ts";
import { revoke } from "../src/vet.ts";
test("母幼同約先核對雙方通路，保留原預約，重載後實際完成兩次診察",()=>{
  const w=demo("赤狐");
  assert.equal(begin(w,1,2),"");
  while(w.time<4000&&!w.animals.some(a=>a.parents))tick(w);
  const child=w.animals.find(a=>a.parents)!;
  assert.match(pairVisit(w,child.id),/聘請獸醫/);
  assert.equal(recruit(w),"");
  const v=w.vet!;
  v.auto=false;
  const split=structuredClone(w);
  while(split.time<1500 && !(x(split.animals[2].p)<7&&x(split.animals[0].p)>=7))tick(split);
  split.vet!.zone="西區";
  assert.match(pairVisit(split,child.id),/^#1 超出工作區/);
  assert.deepEqual(split.vet!.orders,[]);
  split.vet!.zone="全園";
  assert.match(pairVisit(split,child.id),/新增 2/);
  v.zone="全園";

  assert.match(pairVisit(w,child.id),/新增 2/);
  assert.deepEqual(v.orders,[child.id,1]);
  revoke(w,1);
  assert.match(pairVisit(w,child.id),/新增 1/);
  assert.match(pairVisit(w,child.id),/皆已安排/);
  assert.deepEqual(v.orders,[child.id,1]);
  const copy=decode(JSON.stringify({world:w,date:"2026-12-30"})).world;
  for(let i=0;i<6000 && copy.vet!.history.length<2;i++){
    tick(copy);
    for(const id of [child.id,1]){
      if(!copy.vet!.history.some(r=>r.id===id))assert.ok(copy.vet!.orders.includes(id)||copy.vet!.target===id);
    }
  }
  for(const id of [child.id,1]){
    assert.equal(copy.vet!.history.filter(r=>r.id===id).length,1,JSON.stringify(copy.vet!));
    assert.match(visitNote(copy,id),/上次/);
  }
});
