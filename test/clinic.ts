import { expandPark } from "../src/expansion.ts";
import { trace } from "../src/plots.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  demo,
  tick,
  edit,
  supply,
  hire,
  gate,
  type World,
} from "../src/world.ts";
import { decode } from "../src/archive.ts";
import {
  clinicPlan,
  pharmacyPlan, reservePack,
  removeClinic,
  serviceClinic,
  requestPack,
  blocked,
  recallPack,
} from "../src/clinic.ts";
import { recruit, provision, request, shift } from "../src/vet.ts";
import { amenityPlan } from "../src/amenities.ts";
import { upgradeInn } from "../src/inn.ts";
import { upgrade, breaker } from "../src/utilities.ts";
import { borrow, statement } from "../src/finance.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-31" })).world;
function until(w: World, f: () => boolean, n = 1800) {
  while (!f() && n-- > 0) tick(w);
  assert.ok(f(), JSON.stringify(w.vet));
}
function setup() {
  const w = demo("赤狐");
  recruit(w);
  const q = clinicPlan(w, 21);
  assert.ok(q.world, q.error);
  q.world.vet!.auto = false;
  return load(q.world);
}
const home = (w: World) =>
  w.vet!.staff.p === gate &&
  w.vet!.staff.t === 0 &&
  w.vet!.target === undefined;
test("可預覽新建或改裝，舊園保留入口補藥；不得重複使用、強拆或複製既有服務", () => {
  const w = demo();
  assert.ok(clinicPlan(w, 21).error);
  recruit(w);
  assert.equal(load(w).vet!.clinic, undefined);
  const cash = w.cash;
  assert.equal(provision(w, "補藥"), "");
  assert.equal(w.cash, cash - 60);
  const prior = structuredClone(w);
  assert.equal(clinicPlan(w, 21).cost, 410);
  assert.deepEqual(w, prior);
  assert.equal(edit(w, 21, "驛站"), "");
  const q = clinicPlan(w, 21);
  assert.equal(q.cost, 170);
  const s = load(q.world!);
  assert.equal(s.land[21].stock, 10);
  assert.ok(upgradeInn(s, 21));
  assert.ok(amenityPlan(s, 21, "公廁").error);
  assert.ok(clinicPlan(s, 23).error);
  assert.match(edit(s, 21, "拆除"), /診療站/);
  assert.equal(removeClinic(s), "");
  assert.equal(load(s).vet!.clinic, undefined);
  assert.ok(amenityPlan(s, 21, "公廁").world);
});
test("領藥須實際行走，到站前不扣費，重載與直接出診僅入帳一次", () => {
  const w = setup(),
    v = w.vet!,
    a = w.animals[0];
  w.open = false;
  const cash = w.cash;
  assert.equal(requestPack(w), "");
  assert.ok(requestPack(w));
  assert.ok(provision(w, "補藥"));
  a.health = 52;
  assert.equal(request(w, a.id), "");
  tick(w);
  assert.equal(v.staff.path[0], 22);
  until(w, () => v.clinic!.trip?.work === 29);
  assert.equal(v.staff.p, 22);
  assert.equal(v.stock, 2);
  assert.equal(w.cash, cash);
  assert.equal(w.land[21].stock, 10);
  const r = load(w);
  for (const p of [w, r]) {
    tick(p);
    assert.equal(p.vet!.stock, 5);
    assert.equal(p.cash, cash - 30);
    assert.equal(p.vet!.target, a.id);
    assert.equal(p.vet!.staff.p, 22);
    assert.equal(p.land[21].stock, 7);
    assert.equal(p.finance!.totals.vet, 30);
    until(p, () => p.vet!.treatments === 1);
    assert.equal(p.vet!.stock, 4);
    assert.equal(statement(p)!.closing, p.cash);
  }
  assert.deepEqual(w, r);
  assert.deepEqual(load(w), w);
});
test("停電、缺款、取消與排休不吞藥材；修復後派補給員沿路補貨", () => {
  const w = setup();
  assert.equal(upgrade(w, 0), "");
  assert.equal(upgrade(w, 1), "");
  const v = w.vet!;
  assert.equal(requestPack(w), "");
  until(w, () => v.clinic!.trip?.work === 12);
  breaker(w);
  tick(w);
  assert.equal(v.clinic!.trip, undefined);
  assert.equal(w.land[21].stock, 10);
  assert.equal(v.stock, 2);
  assert.match(blocked(w), /水電/);
  breaker(w);
  until(w, () => home(w));
  assert.deepEqual(load(w), w);
  const cash = w.cash;
  w.cash = 15;
  assert.match(requestPack(w), /30/);
  w.cash = cash;
  assert.equal(requestPack(w), "");
  recallPack(w);
  assert.equal(v.clinic!.trip, undefined);
  requestPack(w);
  tick(w);
  shift(w);
  assert.equal(v.clinic!.trip, undefined);
  assert.deepEqual(load(w), w);
  until(w, () => home(w));
  shift(w);
  assert.equal(requestPack(w), "");
  until(w, () => v.stock === 5);
  assert.equal(w.land[21].stock, 7);
  assert.equal(supply(w, 21), "");
  until(w, () => w.land[21].stock === 17);
  assert.equal(w.finance!.totals.deliveries[21], 35);
  assert.deepEqual(load(w), w);
});
test("三批真實用藥與自動補給，站內設備停機，保養與補貨後恢復", () => {
  const w = setup(),
    v = w.vet!,
    c = v.clinic!,
    a = w.animals[0];
  borrow(w, 3600);
  hire(w, false);
  w.open = true;
  c.auto = true;
  a.action = "休息";
  a.timer = 6500;
  for (let k = 1; k <= 7; k++) {
    a.health = 50;
    a.hunger = 15;
    a.thirst = 15;
    assert.equal(request(w, a.id), "");
    until(w, () => v.treatments === k);
    until(w, () => home(w));
    if (v.wear === 4) assert.equal(provision(w, "保養"), "");
    if (k === 1 || k === 4 || k === 7) {
      until(w, () => c.loads === (k + 2) / 3);
      until(w, () => home(w));
    }
  }
  assert.equal(v.stock, 4);
  assert.equal(w.land[21].stock, 1);
  assert.equal(c.loads, 3);
  assert.match(blocked(w), /保養/);
  const cash = w.cash;
  assert.equal(serviceClinic(w), "");
  assert.equal(w.cash, cash - 25);
  assert.ok(serviceClinic(w));
  assert.match(blocked(w), /補給/);
  hire(w, true);
  assert.equal(supply(w, 21), "");
  until(w, () => w.land[21].stock === 11);
  assert.deepEqual(load(w), w);
  const r = load(w);
  r.vet!.clinic!.loads++;
  assert.throws(() => load(r));
});

import { fitBench } from "../src/clinic.ts";
import { recruit as mechanic } from "../src/personnel.ts";
test("維護員在職的藥房耗損、還原驛站與重新改裝都能讀檔", () => {
  const w = setup();
  assert.equal(mechanic(w), "");
  assert.equal(requestPack(w), "");
  until(w, () => w.vet!.clinic!.loads === 1);
  assert.equal(w.personnel!.wear[21], 1);
  assert.deepEqual(load(w), w);
  until(w, () => home(w));
  assert.equal(removeClinic(w), "");
  assert.deepEqual(load(w), w);
  const next = clinicPlan(w, 21).world!;
  assert.deepEqual(load(next), next);
  assert.equal(removeClinic(next), "");
  next.land[21].priorClinicUses = 2;
  assert.throws(() => load(next));
});
function withBench() {
  const w = setup();
  borrow(w, 600);
  const before = w.cash;
  assert.equal(fitBench(w), "");
  assert.equal(w.cash, before - 130);
  assert.ok(fitBench(w));
  assert.match(requestPack(w, true), /無需/);
  const a = w.animals[0];
  a.action = "休息";
  a.timer = 3000;
  assert.equal(request(w, a.id), "");
  until(w, () => w.vet!.checks === 1 && home(w));
  return w;
}
test("整備台在最後一刻才扣耗材，讀檔不重扣或擠掉後續預約", () => {
  const w = withBench();
  assert.equal(mechanic(w), "");
  assert.equal(requestPack(w, true), "");
  assert.equal(request(w, w.animals[0].id), "");
  until(w, () => w.vet!.clinic!.trip?.work === 29);
  assert.equal(w.land[21].stock, 10);
  assert.equal(w.vet!.wear, 1);
  const old = w.finance!.totals.vet;
  const copy = load(w);
  for (const s of [w, copy]) {
    tick(s);
    assert.equal(s.vet!.wear, 0);
    assert.equal(s.vet!.repairs, 1);
    assert.equal(s.vet!.clinic!.bench!.uses, 1);
    assert.equal(s.vet!.target, s.animals[0].id);
    assert.equal(s.land[21].stock, 9);
    assert.equal(s.personnel!.wear[21], 1);
    assert.equal(
      s.finance!.totals.vet - old,
      15 + (s.time % 100 === 0 ? 16 : 0),
    );
    assert.deepEqual(load(s), s);
    until(s, () => s.vet!.checks === 2);
  }
  assert.deepEqual(copy, w);
  copy.vet!.clinic!.bench!.uses++;
  assert.throws(() => load(copy));
});
test("取消或斷電保留磨損與補給，恢復供電再派工", () => {
  const w = withBench();
  assert.equal(upgrade(w, 0), "");
  assert.equal(upgrade(w, 1), "");
  const c = w.vet!.clinic!;
  c.bench!.auto = true;
  assert.equal(requestPack(w, true), "");
  assert.ok(removeClinic(w));
  recallPack(w);
  assert.equal(c.bench!.auto, false);
  assert.equal(requestPack(w, true), "");
  until(w, () => c.trip?.work === 15);
  breaker(w);
  tick(w);
  assert.equal(c.trip, undefined);
  assert.equal(c.bench!.uses, 0);
  assert.equal(w.land[21].stock, 10);
  assert.equal(w.vet!.wear, 1);
  breaker(w);
  until(w, () => home(w));
  assert.equal(requestPack(w, true), "");
  until(w, () => c.bench!.uses === 1);
  assert.deepEqual(load(w), w);
});
test("自動整備在四診後出發，關閉前不可拆除", () => {
  const w = withBench(),
    v = w.vet!,
    c = v.clinic!;
  c.bench!.auto = true;
  for (let i = 2; i <= 4; i++) {
    assert.equal(request(w, w.animals[0].id), "");
    until(w, () => v.checks === i);
  }
  until(w, () => c.bench!.uses === 1);
  assert.equal(v.wear, 0);
  assert.equal(v.repairs, 1);
  assert.ok(removeClinic(w));
  assert.deepEqual(load(w), w);
});
test("備藥庫保留入口與地權，禁止帶貨拆庫、偽造庫存及重複建造", () => {
  const old = setup();
  assert.ok(pharmacyPlan(old, 22).error);
  const w = load(pharmacyPlan(old, 20).world!);
  assert.equal(w.cash, old.cash - 150);
  assert.equal(w.land[20].wingOf, 21);
  assert.ok(pharmacyPlan(w, 36).error);
  assert.match(edit(w, 20, "步道"), /備藥庫/);
  assert.ok(removeClinic(w));
  assert.equal(reservePack(w), "");
  assert.ok(pharmacyPlan(w).error);
  const bad = structuredClone(w);
  bad.vet!.clinic!.pharmacy!.reserve = 4;
  assert.throws(() => load(bad));
  delete bad.land[20].wingOf;
  bad.vet!.clinic!.pharmacy!.reserve = 3;
  assert.throws(() => load(bad));
  assert.equal(reservePack(w, true), "");
  const clean = load(pharmacyPlan(w).world!);
  assert.equal(clean.land[20].wingOf, undefined);
  assert.equal(clean.land[21].stock, 10);
  assert.equal(removeClinic(clean), "");
});
test("備藥庫斷供時拆封一批，取消、讀檔、再出發不重複結帳", () => {
  const w = pharmacyPlan(setup(), 20).world!;
  hire(w,false);
  w.open = false;
  for(let i=0;i<3;i++) assert.equal(reservePack(w), "");
  assert.ok(reservePack(w));
  assert.equal(requestPack(w), "");
  assert.ok(reservePack(w,true));
  until(w,()=>w.vet!.clinic!.trip?.work===29);
  const next=load(w);
  recallPack(w);
  assert.equal(w.vet!.clinic!.pharmacy!.reserve,9);
  const cash=next.cash;
  tick(next);
  assert.equal(next.cash,cash-30);
  assert.equal(next.land[21].stock,1);
  assert.equal(next.vet!.stock,5);
  assert.equal(load(next).vet!.clinic!.pharmacy!.reserve,6);
});
test("在途貨件保留十格，取回預留補給不得溢倉", () => {
  const w=pharmacyPlan(setup(),20).world!;
  assert.equal(reservePack(w),"");
  assert.equal(supply(w,21),"");
  assert.equal(reservePack(w,true),"");
  until(w,()=>w.land[21].stock===20);
  assert.equal(reservePack(w),"");
  assert.equal(reservePack(w),"");
  assert.equal(reservePack(w),"");
  assert.equal(w.land[21].stock,11);
  assert.ok(supply(w,21));
  assert.equal(load(w).land[21].stock,11);
});
test("45×45 診療站入口與庫房分離，補給先到時保留封存量", () => {
  const base = expandPark(expandPark(demo("赤狐")));
  recruit(base);
  const q = clinicPlan(base, 21);
  assert.ok(q.world, q.error);
  const w = load(pharmacyPlan(q.world,20).world!);
  assert.equal(w.land[21].front,22);
  assert.throws(()=>trace(w,20,20,"庫房","園長"), /備藥庫/);
  w.vet!.auto=false;
  w.open=false;
  for(let i=0;i<3;i++) assert.equal(reservePack(w), "");
  assert.equal(requestPack(w),"");
  until(w,()=>w.vet!.stock===5);
  assert.equal(w.land[21].stock,8);
  assert.equal(w.vet!.clinic!.pharmacy!.reserve,9);
  assert.equal(supply(w,21),"");
  assert.match(reservePack(w,true),/配送空間/);
  until(w,()=>w.land[21].stock===18);
  assert.equal(load(w).vet!.clinic!.pharmacy!.reserve,9);
});
