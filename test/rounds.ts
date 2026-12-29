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
