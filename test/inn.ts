import { test } from "node:test";
import assert from "node:assert/strict";
import {
  demo,
  edit,
  tick,
  gate,
  hire,
  supply,
  type World,
} from "../src/world.ts";
import {
  upgradeInn,
  revertInn,
  repairRoom,
  issue,
  priceRoom,
  residents,
  validInns,
} from "../src/inn.ts";
import { network, upgrade, breaker } from "../src/utilities.ts";
import { alarm, startWatch } from "../src/safety.ts";
import { setShift, paidSince } from "../src/shifts.ts";
import { statement } from "../src/finance.ts";
import { forecast } from "../src/forecast.ts";
import { decode } from "../src/archive.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, t: number) {
  while (t-- > 0) {
    tick(w);
    assert.ok(validInns(w), "t=" + w.time);
  }
}
function park() {
  const w = demo();
  w.parties = true;
  assert.equal(edit(w, 21, "驛站"), "");
  assert.equal(upgradeInn(w, 21), "");
  return w;
}
test("舊檔不冒出住房，改建需一般驛站、成本、入口及可用用地", () => {
  const w = demo();
  assert.deepEqual(reload(w), w);
  assert.ok(!w.inns);
  assert.ok(upgradeInn(w, gate));
  assert.equal(edit(w, 21, "驛站"), "");
  const bad = structuredClone(w);
  bad.cash = 239;
  assert.ok(upgradeInn(bad, 21));
  assert.ok(!bad.inns);
  const cash = w.cash;
  assert.equal(upgradeInn(w, 21), "");
  assert.equal(w.cash, cash - 240);
  assert.ok(edit(w, 21, "拆除"));
  assert.ok(revertInn(w, 21));
  run(w, 500);
  assert.equal(residents(w, 21).length, 0);
  assert.equal(w.inns!.income, 0);
  assert.deepEqual(reload(w), w);
});
test("兩床分開預訂、到店扣寢具、調價不改已訂房錢，跨日退房才收款", () => {
  const w = park();
  run(w, 290);
  const room = residents(w, 21);
  assert.equal(room.length, 2);
  assert.ok(room.every((g) => g.path.length > 0));
  assert.equal(w.land[21].stock, 10);
  assert.equal(priceRoom(w, 21, 28), "");
  run(w, 100);
  assert.equal(w.land[21].stock, 8);
  assert.equal(w.inns!.income, 0);
  assert.ok(room.every((g) => g.p === 21 && g.outing!.room!.arrived));
  const budgets = room.map((g) => g.budget);
  const copy = reload(w);
  run(w, 249);
  assert.equal(w.inns!.income, 0);
  run(w, 1);
  run(copy, 250);
  assert.deepEqual(copy, w);
  assert.equal(w.inns!.income, 36);
  for (const [i, g] of room.entries()) {
    assert.equal(g.budget, budgets[i] - 18);
    assert.equal(g.outing!.fatigue, 0);
    assert.equal(g.outing!.comfort, 100);
    assert.equal(g.visit!.lodged, 18);
    assert.equal(g.goal, gate);
  }
  assert.equal(statement(w, false, 1)!.delta("rooms"), 0);
  assert.equal(statement(w)!.delta("rooms"), 36);
  assert.equal(statement(w, true)!.closing, w.cash);
  const before = structuredClone(w);
  const f = forecast(w)[0];
  assert.deepEqual(w, before);
  run(copy, 600);
  assert.equal(f.net, copy.cash - w.cash);
  w.inns!.sites[21].open = false;
  assert.equal(revertInn(w, 21), "");
  assert.equal(w.inns!.retired, 36);
  assert.deepEqual(reload(w), w);
});
test("高價降低入住率；房務員收班等退房，停薪不再接單", () => {
  const w = park(),
    lux = park();
  priceRoom(lux, 21, 28);
  run(lux, 390);
  assert.equal(residents(lux, 21).length, 0);
  setShift(w, "房務員", "全天");
  run(w, 390);
  assert.ok(w.shifts!.房務員!.closing);
  assert.equal(residents(w, 21).length, 2);
  setShift(w, "房務員", "停班");
  run(w, 350);
  assert.equal(w.inns!.income, 36);
  assert.equal(w.inns!.hours, 640);
  assert.equal(paidSince(w, "房務員"), 24);
  assert.equal(issue(w, 21), "未值班");
  run(w, 500);
  assert.equal(w.inns!.hours, 640);
  assert.equal(w.inns!.income, 36);
  assert.deepEqual(reload(w), w);
  run(lux, 850);
  assert.equal(lux.inns!.income, 28);
});
test("停電中斷不收款、不退已耗寢具；恢復水電可重新接客", () => {
  const w = park();
  run(w, 390);
  assert.equal(upgrade(w, 0), "");
  assert.equal(upgrade(w, 1), "");
  const site = network(w)!.byCell.get(21)!;
  assert.equal(site.water, 5);
  assert.equal(site.power, 3);
  breaker(w);
  run(w, 1);
  assert.equal(w.inns!.income, 0);
  assert.equal(w.inns!.sites[21].lost, 2);
  assert.equal(w.land[21].stock, 8);
  assert.deepEqual(reload(w), w);
  run(w, 19);
  breaker(w);
  run(w, 940);
  assert.ok(w.inns!.income > 0);
  assert.deepEqual(reload(w), w);
});
test("住宿中警報疏散房客，清除床位與預約，整段不收費", () => {
  const w = park();
  run(w, 390);
  const beds = residents(w, 21);
  startWatch(w);
  assert.equal(alarm(w), "");
  assert.equal(w.inns!.sites[21].lost, 2);
  for (const g of beds) {
    assert.equal(g.goal, gate);
    assert.ok(g.path.length);
    assert.ok(g.visit!.evacuated);
    assert.ok(!g.outing!.room);
  }
  assert.deepEqual(reload(w), w);
  run(w, 800);
  assert.equal(w.inns!.income, 0);
});
test("八次住宿耗損停業，維修與補給送達後恢復", () => {
  const w = park();
  run(w, 3200);
  assert.equal(issue(w, 21), "待整修");
  assert.equal(w.inns!.sites[21].wear, 8);
  const cash = w.cash;
  assert.equal(repairRoom(w, 21), "");
  assert.equal(cash - w.cash, 36);
  assert.equal(issue(w, 21), "");
  const revenue = w.inns!.income;
  run(w, 1300);
  assert.ok(w.inns!.income > revenue);
  assert.deepEqual(reload(w), w);
  const a = park();
  hire(a, false);
  run(a, 390);
  assert.equal(a.land[21].stock, 8);
  hire(a, true);
  assert.equal(supply(a, 21), "");
  run(a, 160);
  assert.equal(a.land[21].stock, 18);
  assert.deepEqual(reload(a), a);
});
test("重複床位、竄改價格、收入與入住時間拒載", () => {
  const w = park();
  run(w, 390);
  for (const overwrite of [{ bed: 1 }, { rate: 1 }, { arrived: 850 }]) {
    const bad = structuredClone(w);
    Object.assign(residents(bad, 21)[0].outing!.room!, overwrite);
    assert.throws(() => reload(bad));
  }
  const bad = structuredClone(w);
  bad.inns!.income += 18;
  bad.cash += 18;
  assert.throws(() => reload(bad));
});
