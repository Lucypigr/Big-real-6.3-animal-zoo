import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, hire, edit, tick, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { breaker, upgrade, supplied } from "../src/utilities.ts";
import { startWatch, alarm } from "../src/safety.ts";
import { outingReport } from "../src/outing.ts";
import { openLedger, statement } from "../src/finance.ts";
function load(world: World) {
  return decode(JSON.stringify({ world, date: "2026-12-30" })).world;
}
function enter() {
  const w = demo();
  openLedger(w);
  w.parties = true;
  assert.equal(edit(w, 21, "驛站"), "");
  return w;
}
function until(w: World, f: () => boolean, n = 1500) {
  for (let i = 0; i < n && !f(); i++) tick(w);
  assert.ok(f(), w.time + " " + outingReport(w));
}
test("團體同時購票，行走有獨立預算、同伴等候、驛站補給及結算", () => {
  const w = enter();
  hire(w, true);
  until(w, () => w.guests.some((g) => g.outing?.kind === "家庭"));
  const members = w.guests.filter((g) => g.outing?.kind === "家庭");
  assert.equal(members.length, 2);
  assert.equal(members[0].outing!.party, members[1].outing!.party);
  assert.notEqual(members[0].path, members[1].path);
  let waited = false;
  for (let i = 0; i < 2700; i++) {
    tick(w);
    waited ||= w.guests.some((g) => !!g.outing?.regroup && g.outing.waited > 0);
    assert.ok(w.land[21].queue.length <= 4);
    if (i % 50 === 0) load(w);
  }
  assert.ok(waited);
  assert.ok(w.land[21].rested! > 10);
  assert.ok(w.reviews.some((v) => v.rested));
  assert.ok(w.finance!.totals.deliveries[21] >= 35);
  assert.equal(statement(w)?.closing, w.cash);
  delete w.parties;
  w.open = false;
  until(w, () => !w.guests.length);
  assert.equal(load(w).land[21].queue.length, 0);
});
test("使用中暫停拆除、斷電不吞庫存，復電後可完成服務", () => {
  const w = enter();
  upgrade(w, 0);
  upgrade(w, 1);
  assert.ok(supplied(w, 21));
  const c = w.land[21];
  until(w, () => c.service > 5);
  assert.ok(edit(w, 21, "拆除"));
  assert.equal(breaker(w), "");
  until(w, () => !supplied(w, 21));
  const stock = c.stock;
  for (let i = 0; i < 90; i++) tick(w);
  assert.equal(c.stock, stock);
  assert.equal(c.queue.length, 0);
  assert.equal(c.service, 0);
  breaker(w);
  until(w, () => c.stock < stock);
  assert.deepEqual(load(w), w);
});
test("疏散途中不再回驛站，排隊和預約均釋放", () => {
  const w = enter();
  assert.equal(startWatch(w), "");
  until(w, () => w.land[21].queue.length > 0);
  assert.equal(alarm(w), "");
  assert.ok(w.watch?.incident);
  assert.ok(!load(w).guests.some((g) => g.outing?.regroup || g.outing?.rest));
  const stock = w.land[21].stock;
  until(w, () => !w.guests.length);
  assert.equal(w.land[21].stock, stock);
  until(w, () => !w.watch?.incident);
  assert.equal(edit(w, 21, "拆除"), "");
  assert.equal(load(w).land[21].rested, undefined);
});
test("拒絕損壞團客、虛假服務與不存在的目的地", () => {
  const w = enter();
  until(w, () => w.land[21].service > 4);
  for (const mutate of [
    (v: World) => (v.guests[0].outing!.comfort = 105),
    (v: World) => (v.land[21].service = 33),
    (v: World) => v.land[21].queue.push(999),
    (v: World) => (v.guests.find((g) => g.outing?.rest)!.goal = 7),
  ]) {
    const copy = structuredClone(w);
    mutate(copy);
    assert.throws(() => load(copy));
  }
});

import { newPark } from "../src/regions.ts";
test("沙盒分組、氣候與安全門閂開關獨立，保留手動演練", () => {
  const park = newPark("沙盒", 0, 5, 54, ["四季開局", "開放團客", "安全門閂"]);
  assert.equal(load(park).climate?.region, 5);
  assert.equal(park.parties, true);
  const w = enter();
  w.expedition = newPark("沙盒", 0, 0, 497, ["安全門閂"]).expedition;
  assert.equal(startWatch(w), "");
  assert.ok(alarm(w, false));
  assert.equal(alarm(w), "");
  assert.ok(load(w).watch!.incident!.drill);
});
