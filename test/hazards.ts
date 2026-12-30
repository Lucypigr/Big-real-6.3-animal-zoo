import { bookInjuries, recruit } from "../src/vet.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, edit, tick, type World } from "../src/world.ts";
import { borrow, openLedger } from "../src/finance.ts";
import {
  network,
  recharge,
  upgrade,
  maintenance,
  lifespan,
} from "../src/utilities.ts";
import {
  toggleDisasters,
  protect,
  drill,
  weatherHold,
  hazardText,
} from "../src/hazards.ts";
import { enableClimate } from "../src/climate.ts";
import { decode } from "../src/archive.ts";
function advance(w: World, n: number) {
  while (n-- > 0) tick(w);
}
function reload(world: World) {
  return decode(JSON.stringify({ world, date: "2026-12-30" })).world;
}
function park() {
  const w = demo();
  openLedger(w);
  upgrade(w, 0);
  w.utilities!.wear = 9100;
  drill(w);
  return w;
}
test("演練先預警，積水影響評價，老化管網跳脫，重載後維修與退水", () => {
  const w = park();
  assert.match(drill(w), /解除/);
  advance(w, 99);
  assert.ok(!weatherHold(w));
  assert.ok(network(w)!.power);
  advance(w, 51);
  assert.ok(weatherHold(w));
  assert.ok(w.hazards!.current!.cells.length);
  assert.equal(network(w)!.power, 0);
  assert.equal(w.utilities!.wear, lifespan);
  assert.ok(w.guests.some((g) => g.visit?.discomfort));
  const r = reload(w);
  for (const a of [r, w]) {
    assert.equal(maintenance(a), "");
    assert.ok(network(a)!.power);
    advance(a, 150);
  }
  assert.deepEqual(w, r);
  assert.ok(!weatherHold(w));
  assert.ok(w.hazards!.last!.disrupted);
  assert.match(hazardText(w), /已解除/);
});
test("部署只收一次費用，備援照常耗電，搶險不能取代電網維修", () => {
  const w = park();
  const money = w.cash;
  protect(w);
  protect(w);
  assert.equal(w.cash, money - 45);
  advance(w, 300);
  assert.equal(w.hazards!.prevented, 1);
  assert.equal(w.finance!.totals.disaster, 45);
  reload(w);
  const b = park();
  recharge(b);
  advance(b, 155);
  assert.ok(network(b)!.power);
  assert.equal(b.utilities!.backup, 294);
  protect(b);
  assert.equal(b.hazards!.current!.cells.length, 0);
  assert.equal(b.utilities!.wear, lifespan);
  assert.equal(b.finance!.totals.disaster, 90);
  reload(b);
});
test("預算不足仍能自然退水，存檔拒絕偽造事件與越界格", () => {
  const w = demo();
  assert.equal(reload(w).hazards, undefined);
  drill(w);
  w.spent += w.cash - 1;
  w.cash = 1;
  assert.match(protect(w), /不足/);
  advance(w, 120);
  const r = reload(w);
  r.hazards!.current!.cells = [225];
  assert.throws(() => reload(r));
  r.hazards!.current!.cells = [];
  r.hazards!.current!.start = 500;
  assert.throws(() => reload(r));
  advance(w, 180);
  assert.equal(w.hazards?.current, undefined);
  assert.equal(w.hazards?.completed, 1);
});
test("自動預警依區域發動，關閉四季保留當前事件，冷熱應變改變動物需求", () => {
  for (const [region, kind] of [
    [4, "熱浪"],
    [5, "寒流"],
  ] as const) {
    const w = demo();
    assert.match(toggleDisasters(w), /四季/);
    w.climate = { version: 1, region, seed: 3 };
    toggleDisasters(w);
    for (let j = 0; j < 7200 && w.hazards?.current?.kind !== kind; j++) tick(w);
    assert.equal(w.hazards?.current?.kind, kind);
    enableClimate(w);
    assert.equal(w.hazards?.enabled, false);
    const b = reload(w);
    protect(b);
    for (const a of [w, b]) {
      advance(a, 99);
      a.animals[0].hunger = 40;
      a.animals[0].thirst = 40;
      tick(a);
    }
    const field = region === 4 ? "thirst" : "hunger";
    assert.ok(w.animals[0][field] > b.animals[0][field]);
    advance(w, 200);
    reload(w);
  }
});

function forecast(region: 4 | 5) {
  const w = demo("赤狐");
  w.time = (region === 4 ? 3 : 9) * 600 - 1;
  assert.equal(borrow(w, 3600), "");
  w.open = false;
  w.climate = { version: 1, region, seed: 3 };
  toggleDisasters(w);
  const kind = region === 4 ? "熱浪" : "寒流";
  while (w.time < 7200 && w.hazards?.current?.kind !== kind) tick(w);
  assert.equal(w.hazards?.current?.kind, kind);
  assert.equal(recruit(w), "");
  w.vet!.auto = false;
  advance(w, 99);
  w.animals[0][region === 4 ? "thirst" : "hunger"] = 80;
  return w;
}
test("冷熱受傷依實際傷害記錄，溫控預防、事後批次預約及回診病歷", () => {
  for (const region of [4, 5] as const) {
    const w = forecast(region),
      safe = reload(w);
    const money = w.cash;
    protect(safe);
    assert.equal(safe.cash, money - 45);
    tick(safe);
    assert.equal(safe.animals[0].weatherInjury, undefined);
    tick(w);
    const beforeDeployment = w.cash;
    const a = w.animals[0];
    const hit = a.weatherInjury!;
    assert.equal(hit.need, 80);
    assert.equal(hit.at, w.time);
    protect(w);
    assert.equal(w.cash, beforeDeployment - 90);
    a.hunger = a.thirst = 20;
    const r = reload(w);
    assert.equal(bookInjuries(r, "weatherInjury").added, 1);
    assert.equal(bookInjuries(r, "weatherInjury").existing, 1);
    for (let i = 0; i < 900 && !r.vet!.treatments; i++) tick(r);
    assert.equal(r.vet!.stock, 1);
    assert.equal(r.animals[0].weatherInjury, undefined);
    const record = reload(r).vet!.history.at(-1)!;
    assert.equal(record.finding, region === 4 ? "熱浪脫水" : "寒流失養");
    assert.deepEqual(record.weatherInjury, hit);
    r.vet!.history.at(-1)!.weatherInjury!.need = 75;
    assert.throws(() => reload(r));
  }
});
test("急救接手保留災害病歷，拒絕未來、錯格與虛構傷害", () => {
  const w = forecast(4);
  tick(w);
  for (const patch of [
    { at: w.time + 20 },
    { cell: -1 },
    { kind: "風暴" },
    { need: 101 },
    { start: w.time - 1 },
  ]) {
    const bad = structuredClone(w);
    Object.assign(bad.animals[0].weatherInjury!, patch);
    assert.throws(() => reload(bad));
  }
  assert.equal(edit(w, w.animals[0].p, "治療"), "");
  assert.equal(w.animals[0].weatherInjury, undefined);
  assert.equal(reload(w).vet!.history.at(-1)?.outcome, "手動接手");
});
