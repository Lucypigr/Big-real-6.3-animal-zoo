import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, edit, type World } from "../src/world.ts";
import { begin, related, founderBalance } from "../src/family.ts";
import { pattern } from "../src/pigment.ts";
import { finalWindow, quietRemaining, toggleLife, lifespan, windowTicks } from "../src/lifetime.ts";
import { decode } from "../src/archive.ts";
import { found } from "../src/federation.ts";
import { prepare } from "../src/relocate.ts";
import { request, recruit, vetHolds } from "../src/vet.ts";
import { openWard } from "../src/ward.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function family() {
  const w = demo("赤狐");
  w.open = false;
  assert.equal(begin(w, 1, 2), "");
  for (let i = 0; i < 1500 && w.animals.length < 3; i++) tick(w);
  assert.equal(w.animals.length, 3);
  return reload(w);
}
test("舊園預設維持原規則，開啟後不推算未知年齡，關閉後取消病危倒數", () => {
  const w = demo();
  w.open = false;
  w.time = lifespan(w.animals[0]) + 1;
  delete w.animals[0].adultSince;
  tick(w);
  assert.equal(w.life, undefined);
  toggleLife(w);
  assert.equal(lifespan(w.animals[0]), Infinity);
  w.animals[0].health = 0;
  tick(w);
  assert.equal(w.life?.critical[1], w.time);
  toggleLife(w);
  w.time += windowTicks;
  tick(w);
  assert.equal(reload(w).animals.length, 2);
});
test("親代離世後子代保留毛色、血緣、有效創始數及日誌，拒絕覆用編號與竄改時間", () => {
  const w = family();
  const child = w.animals[2];
  const coat = pattern(w, child);
  toggleLife(w);
  w.time = Math.max(...w.animals.slice(0, 2).map(lifespan)) - 1;
  tick(w);
  const r = reload(w);
  assert.deepEqual(
    r.animals.map((a) => a.id),
    [3],
  );
  assert.equal(r.life!.records.length, 2);
  assert.equal(pattern(r, r.animals[0]), coat);
  assert.equal(founderBalance(r, "赤狐").effective, 2);
  assert.ok(related(r, r.animals[0], r.life!.records[0].animal));
  assert.ok(r.life!.records[0].animal.journal?.length);
  for (const mutate of [
    (q: World) => (q.life!.records[0].animal.id = 3),
    (q: World) => (q.life!.records[0].at = 1),
    (q: World) => (q.life!.records[0].animal.sex = "雄" as const),
  ]) {
    const bad = structuredClone(r);
    mutate(bad);
    assert.throws(() => reload(bad));
  }
});
test("病危中途重載，最後一秒治療後重新計時，未救治才離世", () => {
  let w = demo();
  w.open = false;
  toggleLife(w);
  w.animals[0].health = 0;
  for (let i = 0; i < windowTicks; i++) tick(w);
  w = reload(w);
  assert.equal(w.animals.length, 2);
  assert.equal(edit(w, w.animals[0].p, "治療"), "");
  tick(w);
  assert.equal(w.life!.critical[1], undefined);
  w.animals[0].health = 0;
  for (let i = 0; i <= windowTicks; i++) tick(w);
  assert.equal(reload(w).life!.records[0].reason, "病危");
  assert.equal(w.animals.length, 1);
});
test("全區休養中離世釋放名額與獸醫目標，留存先前診察", () => {
  const w = demo();
  w.open = false;
  recruit(w);
  assert.equal(openWard(w, 1), "");
  toggleLife(w);
  for (let i = 0; i < 1200 && !w.vet?.checks; i++) tick(w);
  assert.ok(w.vet!.checks >= 1);
  w.time = Math.max(...w.animals.map(lifespan));
  tick(w);
  assert.equal(w.animals.length, 0);
  assert.equal(w.vet!.ward, undefined);
  assert.ok(reload(w).vet!.history.length);
});
test("跨園護照對應到接收園的紀念紀錄，舊園不得再次遷出", () => {
  const w = demo("赤狐");
  w.open = false;
  w.time = lifespan(w.animals[0]) - windowTicks;
  assert.equal(found(w, 0), "");
  const to = prepare(w, 1, 1).world!;
  toggleLife(to);
  for (let i = 0; i < windowTicks; i++) tick(to);
  assert.equal(reload(to).life!.records[0].animal.passport?.number, 1);
  const record = to.life!.records[0];
  record.animal.passport!.number++;
  assert.throws(() => reload(to));
});

import { triage, expedite } from "../src/triage.ts";
function twoPatients(name: Parameters<typeof demo>[0] = "赤狐") {
  const w = demo(name);
  w.open = false;
  assert.equal(recruit(w), "");
  w.vet!.auto = false;
  toggleLife(w);
  w.animals[1].health = 0;
  tick(w);
  w.animals[0].health = 0;
  tick(w);
  return w;
}
for (const name of ["赤狐","黑鳶","小鎖龍","灣鱷","虹鱒","黃鱸","波紋鰩"] as const)
  test(name + "急診副本不改園況，存讀後兩隻到場治療時間與試算一致", () => {
    const w = twoPatients(name);
    const snapshot = structuredClone(w);
    const result = triage(w);
    assert.deepEqual(w, snapshot);
    assert.deepEqual(result.front, [2,1]);
    assert.ok(result.changed);
    assert.deepEqual(result.rows.map(r=>r.original), ["119.9 秒離世","120.0 秒離世"]);
    expedite(w);
    assert.equal(triage(w).changed, false);
    const replay = reload(w);
    for (let i=0;i<windowTicks && replay.vet!.treatments<2;i++) tick(replay);
    assert.equal(replay.vet!.stock, 0);
    assert.equal(replay.vet!.treatments, 2);
    assert.deepEqual(replay.life!.records, []);
    for (const row of result.rows) {
      const visit = replay.vet!.history.find(r=>r.id === row.id)!;
      assert.equal(visit.outcome, "已治療");
      assert.equal(row.priority, ((visit.at-w.time)/10).toFixed(1)+" 秒治療");
    }
    assert.deepEqual(reload(replay),replay);
  });
test("急診保留在途診察、不重複預約，人工治療解除指定待辦", () => {
  const w = twoPatients();
  const v = w.vet!;
  v.orders.push(1);
  for(let i=0;i<100 && !v.target;i++) tick(w);
  assert.equal(v.target,1);
  const started=v.started;
  const {reasons,front}=expedite(w);
  assert.equal(reasons[1],"已出診");
  assert.deepEqual(front,[2]);
  assert.deepEqual(v.orders,[2,1]);
  assert.equal(v.started,started);
  assert.equal(edit(w,w.animals[1].p,"治療"),"");
  assert.deepEqual(v.orders,[1]);
  assert.deepEqual(reload(w),w);
});
test("停班時排序仍無法救治，復班試算更新，不假設免費聘用",()=>{
  const w=twoPatients();
  w.vet!.duty=false;
  const r=triage(w);
  assert.ok(r.rows.every(row=>row.priority===row.original));
  w.vet!.duty=true;
  assert.ok(triage(w).rows.every(row=>row.priority.endsWith("治療")));
  delete w.vet;
  const missing=triage(w);
  assert.equal(missing.changed,false);
  assert.ok(missing.rows.every(row=>row.reason==="需聘獸醫"));
});
test("病危剩一個步進，排序不會延長期限，仍可暫停時手動救治", () => {
  const w = twoPatients();
  for(let i=0;i<windowTicks-2;i++) tick(w);
  const snapshot = reload(w);
  const first = triage(w).rows[0];
  assert.equal(first.seconds, 0.1);
  assert.equal(first.original,"0.1 秒離世");
  assert.equal(first.priority,first.original);
  assert.deepEqual(w,snapshot);
  assert.equal(edit(w,w.animals[1].p,"治療"),"");
  tick(w);
  assert.equal(w.life!.records.length,0);
  assert.equal(w.animals[1].health,100);
});

test("危重黑鳶落地等候最後一步，讀檔後仍須到場診察才用藥", () => {
  const w = twoPatients("黑鳶");
  expedite(w);
  for (let i = 0; i < windowTicks; i++) {
    tick(w);
    const v = w.vet!;
    const bird = w.animals.find(a => a.id === v.target);
    if (!bird || v.progress || !vetHolds(w, bird)) continue;
    assert.equal(bird.t, 0);
    assert.ok(!bird.passage && v.staff.t > 0);
    assert.equal(v.stock, 2);
    assert.equal(vetHolds(w, { ...bird, t: 0.2 }), false);
    assert.equal(vetHolds(w, { ...bird, health: 100 }), false);
    const copy = reload(w);
    for (let j = 0; j < 100 && !copy.vet!.treatments; j++) tick(copy);
    assert.equal(copy.vet!.stock, 1);
    assert.equal(copy.vet!.history.at(-1)?.id, bird.id);
    return;
  }
  assert.fail("未觀察到危重個體落地等候");
});

function finalSeason() {
  const w = demo("赤狐");
  w.open = false;
  w.time = lifespan(w.animals[0]) - windowTicks;
  toggleLife(w);
  w.life!.quiet = true;
  assert.equal(recruit(w), "");
  w.vet!.auto = false;
  assert.equal(request(w, 1), "");
  return w;
}
test("安寧訪視需到場，讀檔後提早休息，離世時保留訪視而不改期限", () => {
  const w = finalSeason();
  const a = w.animals[0],
    end = lifespan(a);
  assert.ok(finalWindow(w, a));
  while (!w.vet!.progress && w.time < end - 1) tick(w);
  assert.ok(w.vet!.progress);
  assert.equal(quietRemaining(w, a), 0);
  const live = reload(w);
  const patient = live.animals[0];
  while (!patient.farewellAt && live.time < end - 1) tick(live);
  assert.equal(live.vet!.stock, 2);
  assert.equal(quietRemaining(live, patient), 600);
  const saved = reload(live);
  const earlier = structuredClone(saved);
  earlier.animals[0].farewellAt!++;
  assert.throws(() => reload(earlier));
  for (const park of [saved, live]) {
    const first = park.animals[0];
    first.hunger = first.thirst = 10;
    first.energy = 35;
    first.path = [];
    first.timer = 0;
  }
  delete saved.life!.quiet;
  tick(live);
  tick(saved);
  assert.equal(patient.action, "休息");
  assert.notEqual(saved.animals[0].action, "休息");
  assert.equal(quietRemaining(saved, saved.animals[0]), 0);
  while (live.time < end - 1) tick(live);
  assert.equal(quietRemaining(live, patient), 0);
  assert.equal(live.animals.length, 2);
  tick(live);
  const record = reload(live).life!.records.find((r) => r.animal.id === 1)!;
  assert.equal(record.at, end);
  assert.equal(record.reason, "高齡");
  assert.equal(record.animal.farewellAt, patient.farewellAt);
});
test("病危期限不代替衰老，缺藥或未開啟時不發安寧效益", () => {
  const young = demo("赤狐");
  toggleLife(young);
  young.life!.quiet = true;
  young.animals[0].health = 0;
  tick(young);
  assert.equal(finalWindow(young, young.animals[0]), false);
  toggleLife(young);
  assert.equal(young.life!.quiet, undefined);
  for (const missing of [true, false]) {
    const w = finalSeason();
    const a = w.animals[0];
    if (missing) {
      a.health = 60;
      w.vet!.stock = 0;
    } else delete w.life!.quiet;
    for (let i = 0; i < 500 && !w.vet!.history.length; i++) tick(w);
    assert.equal(w.vet!.history[0]?.outcome, missing ? "缺藥" : "正常");
    assert.equal(a.farewellAt, undefined);
    assert.equal(quietRemaining(w, a), 0);
  }
});
