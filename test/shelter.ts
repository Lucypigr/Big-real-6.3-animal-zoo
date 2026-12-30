import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, edit, gate, fresh, tick, type World } from "../src/world.ts";
import { alarm, startWatch } from "../src/safety.ts";
import {
  buildShelter,
  capacity,
  dismissShelter,
  escapePath,
  setRadius,
  sheltered,
  toggleShelter,
} from "../src/shelter.ts";
import { statement } from "../src/finance.ts";
import { decode } from "../src/archive.ts";
import { enableDrainage } from "../src/drainage.ts";
import { drill } from "../src/hazards.ts";
import { cruisePark } from "../src/riverPark.ts";
import { buildCable } from "../src/cable.ts";
import { boatPlan, dispatchBoat } from "../src/boat.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function step(w: World, n: number) {
  for (let i = 0; i < n; i++) tick(w);
}
function setup(...points: number[]) {
  const w = demo();
  assert.equal(startWatch(w), "");
  for (const p of points) assert.equal(buildShelter(w, p), "");
  step(w, 400);
  assert.equal(alarm(w), "");
  return w;
}
test("選址、半徑、建拆成本與交通互斥，舊檔不變", () => {
  const w = demo();
  assert.ok(buildShelter(w, 37));
  assert.equal(startWatch(w), "");
  assert.deepEqual(load(w), w);
  const before = w.cash;
  for (const p of [-1, 7, 20, 50, 52, 303]) assert.ok(buildShelter(w, p));
  assert.equal(w.cash, before);
  assert.equal(buildShelter(w, 37, 2), "");
  assert.ok(buildShelter(w, 37));
  assert.ok(edit(w, 37, "拆除"));
  assert.ok(buildCable(w, 37, 55));
  assert.equal(escapePath(w, 50, 37), undefined);
  assert.equal(escapePath(w, 36, 37), undefined);
  assert.equal(setRadius(w, 37, 5), "");
  assert.deepEqual(escapePath(w, 50, 37), [51, 52, 37]);
  assert.ok(setRadius(w, 37, 8));
  assert.equal(load(w).cash, before - 140);
  assert.equal(dismissShelter(w, 37), "");
  assert.equal(w.cash, before - 150);
  assert.equal(statement(w).closing, w.cash);
  load(w);
  const poor = demo();
  startWatch(poor);
  poor.cash = 139;
  assert.ok(buildShelter(poor, 37));
  assert.equal(poor.cash, 139);
});
test("兩區同時清場、預留限額、隔離中存讀、返回需全員離園", () => {
  const w = setup(37, 51),
    count = w.guests.length;
  assert.ok(count > capacity * 2);
  for (const p of [37, 51])
    assert.equal(w.guests.filter((g) => g.refuge === p).length, capacity);
  assert.ok(w.guests.some((g) => g.goal === gate));
  assert.ok(dismissShelter(w, 51));
  assert.ok(setRadius(w, 37, 2));
  let safe = false,
    leaving = false;
  const copy = load(w);
  for (let n = 0; n < 700; n++) {
    tick(w);
    tick(copy);
    if (n % 25 === 0) assert.deepEqual(load(w), w);
    const e = w.watch!.incident;
    if (e?.stage === "隔離") {
      safe = true;
      assert.ok(toggleShelter(w, 37));
      assert.equal(w.guests.length, 8);
      assert.ok(w.guests.every((g) => sheltered(w, g)));
    }
    if (e?.stage === "返回" && w.guests.length) {
      leaving = true;
      assert.ok(
        w.guests.every((g) => g.refuge === undefined && g.goal === gate),
      );
    }
  }
  assert.ok(safe && leaving);
  assert.equal(w.guests.length, 0);
  assert.deepEqual(copy, w);
  assert.equal(w.watch!.report!.count, count);
  assert.equal(w.shelters!.sheltered, 8);
  assert.equal(w.watch?.incident, undefined);
  assert.equal(w.open, false);
  const tickets = w.tickets;
  w.open = true;
  step(w, 100);
  assert.ok(w.tickets > tickets);
});
test("停用改道延續目前步進，積水轉移，無餘位回入口", () => {
  for (const reason of ["停用", "積水"]) {
    const w = setup(37, 51, 53);
    step(w, 3);
    const h = w.shelters!,
      old = w.guests.filter((g) => g.refuge === 51),
      progress = old.map((g) => [g.p, g.t, g.path[0]]);
    assert.ok(old.length);
    if (reason === "停用") {
      assert.equal(toggleShelter(w, 51), "");
      for (const [i, g] of old.entries())
        if (progress[i][1])
          assert.deepEqual([g.p, g.t, g.path[0]], progress[i]);
    } else {
      assert.equal(enableDrainage(w), "");
      w.drainage!.depth[51] = 15;
      w.drainage!.rain = 15;
      tick(w);
    }
    assert.ok(old.every((g) => g.refuge !== 51));
    assert.ok(old.some((g) => g.refuge === 53));
    assert.equal(h.diverted, old.length);
    assert.equal(toggleShelter(w, 53), "");
    assert.ok(old.every((g) => !g.refuge && g.goal === gate));
    const next = load(w);
    step(next, 700);
    assert.equal(next.watch?.incident, undefined);
  }
});
test("拒絕超額、偽造目的地、失效道路和閉鎖區存檔", () => {
  const w = setup(37, 51);
  for (const mutate of [
    (v: World) => (v.shelters!.sites[37].open = false),
    (v: World) => (v.shelters!.sites[37].radius = 9),
    (v: World) => (v.shelters!.sites[50] = v.shelters!.sites[37]),
    (v: World) => (v.guests[0].goal = gate),
    (v: World) => (v.guests[0].refuge = 51),
    (v: World) => (v.shelters!.sheltered = 100),
  ]) {
    const b = structuredClone(w);
    mutate(b);
    assert.throws(() => load(b));
  }
});
test("觀光船先返港再前往避難處，未收中止航次票款", () => {
  const source = demo();
  for (const p of [21, 20, 19]) edit(source, p, "池塘");
  const w = boatPlan(source, 22, 21, 19).world!;
  assert.equal(startWatch(w), "");
  assert.equal(buildShelter(w, 37), "");
  assert.equal(dispatchBoat(w), "");
  for (let n = 0; n < 250 && w.boat!.line!.elapsed !== 28; n++) tick(w);
  const l = w.boat!.line!,
    g = w.guests.find((v) => v.id === l.riders[0])!;
  assert.ok(g);
  assert.equal(alarm(w), "");
  assert.equal(l.mode, "召回");
  assert.equal(g.refuge, 37);
  assert.ok(!sheltered(w, g));
  load(w);
  while (l.riders.length) {
    tick(w);
    assert.equal(g.p, 22);
  }
  assert.equal(w.boat!.income, 0);
  step(w, 30);
  assert.ok(sheltered(w, g));
  load(w);
  step(w, 700);
  assert.equal(w.guests.length, 0);
});
test("水岸園區團客遇雙重警報，實際降雨造成避難轉送，重載後結案", () => {
  const park = cruisePark(fresh());
  assert.ok(park.world, park.error);
  let w = park.world;
  w.open = true;
  w.parties = true;
  assert.equal(startWatch(w), "");
  for (const p of [50, 54]) assert.equal(buildShelter(w, p), "");
  assert.equal(enableDrainage(w), "");
  step(w, 425);
  assert.equal(alarm(w), "");
  drill(w);
  const total = w.guests.length;
  assert.ok(total > capacity * 2);
  for (let n = 0; n < 900 && w.watch?.incident; n++) {
    tick(w);
    if (n % 17 === 0) w = load(w);
  }
  assert.ok(w.shelters!.diverted > 0);
  assert.equal(w.watch!.report!.count, total);
  assert.equal(w.guests.length, 0);
  assert.equal(statement(w).closing, w.cash);
});

import { entryTicks, relocateShelter } from "../src/shelter.ts";
function roadsideShelters() {
  const w = demo();
  startWatch(w);
  assert.equal(buildShelter(w, 37, 10, 38), "");
  assert.equal(buildShelter(w, 51, 10, 36), "");
  step(w, 400);
  assert.equal(alarm(w), "");
  return w;
}
test("獨立避難處兩區收容、進出門檻中途存讀與結案釋地", () => {
  const w = roadsideShelters(),
    visitors = w.guests.length;
  assert.ok(visitors > 8);
  let entering = false,
    returning = false,
    full = false;
  for (let i = 0; i < 700 && w.watch!.incident; i++) {
    tick(w);
    const e = w.watch!.incident;
    const crossing = w.guests.find(
      (g) => g.entryStep && g.entryStep < entryTicks,
    );
    if (crossing) {
      assert.equal(sheltered(w, crossing), false);
      if (e?.stage === "返回") returning = true;
      else {
        assert.equal(e?.stage, "清場");
        entering = true;
      }
      if (crossing.entryStep === 5) {
        const copy = load(w);
        const next = structuredClone(w);
        tick(copy);
        tick(next);
        assert.deepEqual(copy, next);
      }
    }
    if (e?.stage === "隔離") {
      assert.equal(w.guests.length, 8);
      assert.ok(
        w.guests.every((g) => g.entryStep === entryTicks && sheltered(w, g)),
      );
      full = true;
    }
    if (i % 20 === 0) load(w);
  }
  assert.ok(entering && returning && full);
  assert.equal(w.watch!.report!.count, visitors);
  assert.equal(w.shelters!.sheltered, 8);
  assert.equal(w.guests.length, 0);
  assert.equal(dismissShelter(w, 37), "");
  assert.equal(load(w).land[38].wingOf, undefined);
});
test("舊棚遷移、入所中途改道、施工保護及損壞進度拒讀", () => {
  const base = demo();
  startWatch(base);
  buildShelter(base, 37);
  const w = load(base),
    cash = w.cash;
  assert.ok(relocateShelter(w, 37, 52));
  assert.equal(relocateShelter(w, 37, 38), "");
  assert.equal(w.cash, cash);
  assert.ok(edit(w, 38, "步道"));
  assert.ok(buildShelter(w, 51, 5, 38));
  const bad = load(w);
  delete bad.land[38].wingOf;
  assert.throws(() => load(bad));
  step(w, 400);
  alarm(w);
  for (let i = 0; i < 180 && !w.guests.some((g) => g.entryStep === 6); i++)
    tick(w);
  const mid = w.guests.find((g) => g.entryStep === 6)!;
  assert.ok(mid);
  const corrupt = load(w);
  corrupt.guests.find((g) => g.id === mid.id)!.entryStep = 20;
  assert.throws(() => load(corrupt));
  assert.equal(toggleShelter(w, 37), "");
  assert.equal(mid.goal, gate);
  const copy = load(w);
  step(copy, 6);
  const g = copy.guests.find((g) => g.id === mid.id)!;
  assert.equal(g.p, 37);
  assert.equal(g.entryStep, undefined);
  step(copy, 700);
  assert.equal(copy.watch!.incident, undefined);
});
