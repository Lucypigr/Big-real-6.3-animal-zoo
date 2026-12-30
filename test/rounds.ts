import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  demo,
  hire,
  tick,
  links,
  gate,
  type World,
} from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { openLedger } from "../src/finance.ts";
import { expand, coalForest } from "../src/blueprint.ts";
import { scheduleChecks } from "../src/rounds.ts";
import {
  recruit,
  toggleRelief,
  toggleCircuit,
  provision,
  shift,
  checkStatus,
  request,
  exposure,
  stopChecks,
  vetTick,
} from "../src/vet.ts";
import { toggleLife, lifespan } from "../src/lifetime.ts";
import { found } from "../src/federation.ts";
import { prepare } from "../src/relocate.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function until(w: World, done: () => boolean, max = 3000) {
  while (max-- > 0 && !done()) tick(w);
  assert.ok(done(), JSON.stringify(w.vet));
}
function park() {
  const w = expand(fresh(), 0, false, coalForest).world!;
  hire(w, true);
  w.open = true;
  openLedger(w);
  recruit(w);
  w.vet!.auto = false;
  return w;
}
test("舊檔無排程，成組巡檢使用實際路網，中途讀檔無重複治療，首診完成後再排", () => {
  const w = park(),
    a = w.animals[0],
    v = w.vet!;
  assert.equal(load(w).vet!.rounds, undefined);
  a.health = 52;
  scheduleChecks(w, [1, 2], 3);
  scheduleChecks(w, [1], 1);
  const steps: number[] = [];
  until(w, () => {
    const p = v.staff.p;
    if (p !== gate && steps.at(-1) !== p) steps.push(p);
    return v.progress === 10;
  });
  assert.equal(v.scheduled, true);
  assert.deepEqual(steps, [22, 37, 36]);
  assert.equal(v.target, 1);
  assert.ok(links(w, v.staff.p).includes(a.p));
  assert.equal(a.health, 52);
  assert.equal(v.rounds![1].checks, 0);
  const r = load(w);
  for (const p of [w, r]) {
    until(p, () => p.vet!.checks === 1);
    assert.equal(p.vet!.stock, 1);
    assert.equal(p.vet!.rounds![1].due, p.time + 600);
    assert.equal(p.animals[0].health, 100);
    assert.equal(p.finance!.totals.vet, 120 + 16 * Math.floor(p.time / 100));
  }
  assert.deepEqual(r, w);
  assert.match(scheduleChecks(w, [1], 1), /保留/);
  scheduleChecks(w, [1], 7);
  assert.equal(v.rounds![1].due, w.time + 4200);
  const damaged = load(w);
  damaged.vet!.rounds![1].due++;
  assert.throws(() => load(damaged));
});
test("一般預約優先於健檢，停止排程不取消單次預約，停巡返站與值班續跑", () => {
  const w = park(),
    v = w.vet!;
  scheduleChecks(w, [1, 2], 3);
  assert.equal(request(w, 2), "");
  until(w, () => !!v.target);
  assert.equal(v.target, 2);
  stopChecks(w, 2);
  assert.deepEqual(v.orders, [2]);
  assert.equal(v.target, 2);
  until(w, () => v.target === 1 && v.staff.p !== gate);
  stopChecks(w, 1);
  assert.equal(v.target, undefined);
  assert.equal(v.rounds, undefined);
  until(w, () => v.staff.p === gate && !v.staff.t);
  scheduleChecks(w, [1], 1);
  shift(w);
  assert.match(checkStatus(w, w.animals[0]), /待上班/);
  for (let i = 0; i < 100; i++) tick(w);
  assert.equal(v.target, undefined);
  shift(w);
  v.zone = "東區";
  assert.match(checkStatus(w, w.animals[0]), /工作區/);
  v.zone = "全園";
  until(w, () => v.rounds![1].checks === 1);
  assert.deepEqual(load(w), w);
});
test("先用完兩份藥，第三次等待補貨；四診後等保養，逾期只補一診", () => {
  const w = park(),
    v = w.vet!,
    a = w.animals[0];
  scheduleChecks(w, [1], 1);
  const row = v.rounds![1];
  for (let i = 0; i < 5; i++) {
    if (i) until(w, () => w.time === row.due);
    a.health = 63;
    a.hunger = 30;
    a.thirst = 30;
    if (i === 2 || i === 4) {
      const due = row.due;
      for (let j = 0; j < 620; j++) tick(w);
      assert.equal(row.checks, i);
      assert.equal(row.due, due);
      assert.equal(v.target, undefined);
      assert.match(checkStatus(w, a), i === 2 ? /補藥/ : /保養/);
      assert.equal(provision(w, i === 2 ? "補藥" : "保養"), "");
    }
    until(w, () => row.checks === i + 1);
    assert.equal(row.due, w.time + 600);
  }
  assert.equal(v.checks, 5);
  assert.equal(v.treatments, 5);
  assert.equal(v.packs, 1);
  assert.equal(v.repairs, 1);
  assert.deepEqual(load(w), w);
});
test("樹架與地面沒有相鄰接觸；攀爬期間手動預約及調度均等待落地", () => {
  const w = park(),
    a = w.animals[0],
    b = { ...a, id: 99, p: links(w, a.p)[0] };
  assert.equal(exposure(w, a, [b]), b);
  b.climb = { site: b.p, elapsed: 1 };
  assert.equal(exposure(w, a, [b]), undefined);
  delete b.climb;
  a.climb = { site: a.p, elapsed: 1 };
  assert.equal(exposure(w, a, [b]), undefined);
  scheduleChecks(w, [a.id], 1);
  assert.match(request(w, a.id), /落地/);
  assert.match(checkStatus(w, a), /落地/);
  w.time = 10;
  vetTick(w, new Map());
  assert.equal(w.vet!.target, undefined);
  delete a.climb;
  w.time = 20;
  vetTick(w, new Map());
  assert.equal(w.vet!.target, a.id);
});
test("遷園和生命終點移出當地巡檢名冊，不將舊編號的排程套給新個體", () => {
  const w = demo("赤狐");
  recruit(w);
  found(w, 0);
  scheduleChecks(w, [1, 2], 3);
  const offer = prepare(w, 1, 1);
  assert.equal(offer.error, "");
  const r = load(offer.world!);
  assert.equal(r.peers![0].vet!.rounds![1], undefined);
  assert.equal(r.vet!.rounds, undefined);
  const old = demo("赤狐");
  recruit(old);
  scheduleChecks(old, [1, 2], 1);
  toggleLife(old);
  old.time = Math.max(...old.animals.map(lifespan)) - 1;
  tick(old);
  assert.equal(old.animals.length, 0);
  assert.equal(load(old).vet!.rounds, undefined);
});
test("單出口防止病患與返站獸醫互等：從門前退到乾地，病患讓出工作門", () => {
  const w = park(),
    v = w.vet!,
    a = w.animals[0];
  a.p = 35;
  a.path = [];
  a.action = "受困";
  a.timer = 0;
  a.t = 0;
  v.staff.p = 50;
  const next = load(w);
  tick(next);
  const s = next.vet!.staff;
  assert.equal(s.p, 50);
  assert.ok(s.t > 0 && links(next, s.p).includes(s.path[0]));
  assert.notEqual(s.path[0], 35);
  until(next, () => s.p === gate && !s.t);
  assert.notEqual(next.animals[0].p, 35);
  assert.deepEqual(load(next), next);
});

import { seniorRounds, comfortRemaining } from "../src/rounds.ts";
import { seniorAt } from "../src/growth.ts";
import { energyCost } from "../src/family.ts";
function elders() {
  const w = demo("赤狐");
  w.time = seniorAt(w.animals[0]);
  w.animals[1].adultSince = w.time;
  recruit(w);
  w.vet!.auto = false;
  return w;
}
test("高齡照護需實際完成，保留原年齡，停巡與逾期還原耗能", () => {
  const w = elders(),
    a = w.animals[0],
    v = w.vet!;
  assert.match(seniorRounds(w, [1, 2]), /確認高齡/);
  assert.equal(v.rounds, undefined);
  assert.match(seniorRounds(w, [1]), /已安排/);
  until(w, () => v.progress === 15);
  const mid = load(w);
  assert.equal(comfortRemaining(w, 1), 0);
  for (const s of [w, mid]) until(s, () => s.vet!.checks === 1);
  assert.deepEqual(mid, w);
  assert.equal(comfortRemaining(w, 1), 600);
  assert.equal(a.journal!.filter((e) => e.kind === "高齡照護").length, 1);
  const plain = load(w);
  stopChecks(plain, 1);
  assert.equal(energyCost(plain.animals[0], plain.time, plain), 1.15);
  assert.equal(energyCost(a, w.time, w), 1.05);
  for (let i = 0; i < 300 && plain.animals[0].energy === a.energy; i++) {
    tick(w);
    tick(plain);
  }
  assert.ok(a.energy > plain.animals[0].energy);
  assert.equal(seniorAt(plain.animals[0]), seniorAt(a));
  shift(w);
  until(w, () => !comfortRemaining(w, 1));
  assert.equal(energyCost(a, w.time, w), 1.15);
  assert.deepEqual(load(w), w);
});
test("一般日巡不追溯加成，高齡轉三日巡即停止，異常年齡拒載", () => {
  const w = elders(),
    v = w.vet!;
  scheduleChecks(w, [1], 1);
  until(w, () => v.checks === 1);
  seniorRounds(w, [1]);
  assert.equal(comfortRemaining(w, 1), 0);
  until(w, () => v.checks === 2);
  assert.equal(comfortRemaining(w, 1), 600);
  const damaged = load(w);
  damaged.vet!.rounds![1].comfortSince = 0;
  assert.throws(() => load(damaged));
  scheduleChecks(w, [1], 3);
  assert.equal(comfortRemaining(w, 1), 0);
  assert.deepEqual(load(w), w);
});
test("缺藥不完成照護，備藥後可復診，離世時保留足跡並清除派工", () => {
  const w = elders(),
    a = w.animals[0],
    v = w.vet!;
  a.action = "休息";
  a.timer = 3000;
  for (let i = 1; i <= 2; i++) {
    a.health = 50;
    assert.equal(request(w, 1), "");
    until(w, () => v.checks === i && v.staff.p === gate && !v.staff.t);
  }
  assert.equal(v.stock, 0);
  a.health = 50;
  seniorRounds(w, [1]);
  v.zone = "東區";
  toggleRelief(v);
  for (let n = 0; n < 200; n++) tick(w);
  assert.equal(v.checks, 2);
  assert.deepEqual(load(w), w);
  assert.equal(comfortRemaining(w, 1), 0);
  assert.equal(provision(w, "補藥"), "");
  until(w, () => v.checks === 3);
  assert.equal(v.treatments, 3);
  assert.equal(comfortRemaining(w, 1), 600);
  toggleLife(w);
  w.time = lifespan(a) - 1;
  tick(w);
  assert.equal(v.rounds, undefined);
  assert.ok(
    w.life!.records[0].animal.journal!.some((e) => e.kind === "高齡照護"),
  );
  assert.deepEqual(load(w), w);
});
test("跨區只接逾期巡檢，關閉不撤回出診，讀檔維持區界", () => {
  const w = elders(),
    v = w.vet!;
  for (const a of w.animals) {
    a.action = "休息";
    a.timer = 2800;
    a.hunger = a.thirst = 5;
  }
  v.zone = "東區";
  v.auto = true;
  w.animals[1].health = 45;
  seniorRounds(w, [1]);
  assert.match(request(w, 2), /超出/);
  for (let i = 0; i < 110; i++) tick(w);
  assert.equal(v.target, undefined);
  assert.equal(checkStatus(w, w.animals[0]), "超出工作區");
  toggleRelief(v);
  const invalid = load(w);
  Object.assign(invalid.vet!, { relief: "true" });
  assert.throws(() => load(invalid));
  until(w, () => v.progress === 10);
  assert.equal(v.target, 1);
  assert.equal(v.scheduled, true);
  const copy = load(w);
  for (const p of [w, copy]) {
    toggleRelief(p.vet!);
    until(p, () => p.vet!.checks === 1);
    assert.equal(comfortRemaining(p, 1), 600);
    assert.equal(p.vet!.stock, 2);
    assert.equal(p.vet!.zone, "東區");
    assert.equal(p.vet!.relief, undefined);
  }
  assert.deepEqual(copy, w);
});
test("跨區等待滿 100 刻，既有預約與巡檢同診，不重複扣藥", () => {
  const w = elders(),
    v = w.vet!,
    a = w.animals[0];
  a.action = "休息";
  a.timer = 2000;
  a.health = 60;
  assert.equal(request(w, 1), "");
  seniorRounds(w, [1]);
  v.zone = "東區";
  toggleRelief(v);
  for (let n = 0; n < 99; n++) tick(w);
  assert.equal(v.target, undefined);
  assert.match(checkStatus(w, a), /1 秒後跨區/);
  tick(w);
  assert.equal(v.target, 1);
  const next = load(w);
  until(next, () => next.vet!.checks === 1);
  assert.deepEqual(next.vet!.orders, []);
  assert.equal(next.vet!.stock, 1);
  assert.equal(next.vet!.rounds![1].checks, 1);
  assert.equal(comfortRemaining(next, 1), 600);
  assert.deepEqual(load(next), next);
});
test("東西區同時候診，危急優先，同等健康先處理區內單次預約", () => {
  for (const urgent of [false, true]) {
    const w = park(),
      v = w.vet!;
    for (const a of w.animals) {
      a.action = "休息";
      a.timer = 1500;
      a.hunger = a.thirst = 3;
    }
    v.zone = "東區";
    scheduleChecks(w, [1], 3);
    for (let i = 0; i < 100; i++) tick(w);
    if (urgent) w.animals[0].health = 35;
    assert.equal(request(w, 2), "");
    toggleRelief(v);
    until(w, () => v.target !== undefined);
    assert.equal(v.target, urgent ? 1 : 2);
    until(w, () => v.checks === 2);
    assert.deepEqual(
      v.history.map((r) => r.id),
      urgent ? [1, 2] : [2, 1],
    );
    assert.equal(v.stock, urgent ? 1 : 2);
    assert.equal(v.rounds![1].checks, 1);
    assert.deepEqual(v.orders, []);
    assert.deepEqual(load(w), w);
  }
});

import { setShift } from "../src/shifts.ts";
test("連續巡檢在鄰格完成後接續，轉診存檔不重複計費，停巡可返站", () => {
  const w = demo();
  recruit(w);
  const v = w.vet!;
  toggleCircuit(v);
  v.auto = false;
  scheduleChecks(w, [1, 2], 3);
  until(w, () => v.checks === 1);
  assert.notEqual(v.staff.p, gate);
  assert.equal(v.target, 2);
  assert.equal(v.scheduled, true);
  assert.equal(v.progress, 0);
  assert.equal(v.energy, 75);
  const saved = load(w);
  const cancel = load(w);
  stopChecks(cancel, 2);
  until(cancel, () => cancel.vet!.staff.p === gate);
  assert.equal(cancel.vet!.checks, 1);
  for (const park of [w, saved]) {
    until(park, () => park.vet!.checks === 2);
    assert.deepEqual(
      park.vet!.history.map((r) => r.id),
      [1, 2],
    );
    assert.equal(park.vet!.wear, 2);
    assert.equal(park.vet!.energy, 50);
  }
  assert.deepEqual(saved, w);
  const bad = load(w);
  Object.assign(bad.vet!, { circuit: 1 });
  assert.throws(() => load(bad));
});
test("連續巡檢不在早班收班返程時再接單", () => {
  const w = demo();
  w.time = 200;
  recruit(w);
  const v = w.vet!;
  toggleCircuit(v);
  v.auto = false;
  assert.equal(setShift(w, "獸醫", "早班"), "");
  scheduleChecks(w, [1, 2], 3);
  until(w, () => v.checks === 1);
  assert.equal(w.shifts!.獸醫!.closing, true);
  assert.equal(v.target, undefined);
  assert.equal(v.status.startsWith("診察完成"), true);
  assert.deepEqual(load(w), w);
});

import { buySupplement } from "../src/lifetime.ts";
test("巡檢減少耗能與高齡加餐獨立運作，暫停、讀檔與成年同伴不誤扣", () => {
  const w = elders();
  seniorRounds(w, [1]);
  until(w, () => w.vet!.checks === 1);
  const before = w.cash;
  assert.equal(buySupplement(w), "");
  assert.match(buySupplement(w), /先用完/);
  assert.equal(w.cash, before - 40);
  w.life!.supplement!.enabled = false;
  const v = load(w);
  for (const a of v.animals) {
    a.energy = 55;
    a.hunger = 65;
  }
  until(v, () => v.animals.some(a => a.action === "進食"));
  assert.equal(v.life!.supplement!.left, 5);
  v.life!.supplement!.enabled = true;
  const elder = v.animals[0];
  elder.hunger = 65;
  until(v, () => elder.journal?.at(-1)?.kind === "高齡加餐");
  assert.ok(comfortRemaining(v, 1) > 0);
  assert.equal(v.life!.supplement!.left, 4);
  assert.equal(v.life!.started, undefined);
  assert.deepEqual(load(v), v);
  for (const left of [-1, 0, 1.1, 6]) {
    v.life!.supplement!.left = left;
    assert.throws(() => load(v));
  }
});
test("高齡加餐不補超過 80 體力的個體，用完不自動續購", () => {
  const w = elders();
  assert.equal(buySupplement(w), "");
  const a = w.animals[0];
  a.energy = 100;
  a.hunger = 65;
  until(w, () => a.action === "進食");
  assert.equal(w.life!.supplement!.left, 5);
  for (let left = 4; left >= 0; left--) {
    until(w, () => a.action !== "進食");
    a.energy = 50;
    a.hunger = 65;
    until(w, () => a.action === "進食");
    assert.equal(w.life!.supplement?.left ?? 0, left);
    assert.deepEqual(load(w), w);
  }
  assert.equal(w.life!.supplement, undefined);
  assert.equal(buySupplement(w), "");
});
