import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { forecast } from "../src/forecast.ts";
import { statement } from "../src/finance.ts";
import { invite, endDay } from "../src/openDay.ts";
import { promote, results, stopAds, running } from "../src/marketing.ts";
import { startWatch, alarm } from "../src/safety.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
test("舊園無新增欄位，缺錢、未開園、無展區、開放日衝突不扣款", () => {
  const w = demo();
  assert.deepEqual(reload(w), w);
  assert.ok(!Object.hasOwn(w, "campaign"));
  for (const variant of [{ cash: 74 }, { open: false }, { animals: [] }]) {
    const bad = { ...structuredClone(w), ...variant };
    const before = structuredClone(bad);
    assert.ok(promote(bad, "灣鱷", 0));
    assert.deepEqual(bad, before);
  }
  assert.equal(invite(w, 12), "");
  assert.ok(promote(w, "灣鱷", 10));
  endDay(w);
  const cash = w.cash;
  assert.equal(promote(w, "灣鱷", 10), "");
  assert.ok(promote(w, "灣鱷", 0));
  assert.ok(invite(w, 12));
  assert.equal(w.cash, cash - 75);
  assert.deepEqual(reload(w), w);
});
test("同團實際購票與獨立預算，停發不追溯；遊客返程後再開放", () => {
  const w = demo();
  w.parties = true;
  assert.equal(promote(w, "灣鱷", 10), "");
  run(w, 13);
  const c = w.campaign!;
  assert.equal(c.waves[0].size, 2);
  assert.equal(w.guests.length, 2);
  for (const g of w.guests) {
    assert.equal(g.budget, 55);
    assert.equal(g.interest, c.species);
    assert.ok(g.path.length);
  }
  assert.equal(w.tickets, 30);
  assert.equal(stopAds(w), "");
  assert.ok(promote(w, "灣鱷", 0));
  assert.deepEqual(reload(w), w);
  w.open = false;
  run(w, 1000);
  assert.equal(c.left, 2);
  assert.equal(c.seen, w.reviews.filter((r) => r.favorite).length);
  assert.equal(c.waves.length, 1);
  w.open = true;
  assert.equal(promote(w, "灣鱷", 0), "");
  assert.equal(w.campaign!.cost, 150);
  assert.deepEqual(reload(w), w);
});
test("超價勸退與折扣恢復，閉園不偷收費；現場席位、評價、跨日帳本與重播", () => {
  const w = demo();
  w.pricing.fee = 55;
  assert.equal(promote(w, "灣鱷", 0), "");
  run(w, 13);
  assert.equal(results(w.campaign!).denied, 1);
  assert.equal(w.guests.length, 0);
  assert.equal(w.tickets, 0);
  w.open = false;
  run(w, 52);
  assert.equal(results(w.campaign!).closed, 1);
  assert.equal(stopAds(w), "");
  w.open = true;
  w.pricing.fee = 35;
  assert.equal(promote(w, "灣鱷", 10), "");
  run(w, 150);
  const copy = reload(w);
  run(copy, 1000);
  run(w, 1000);
  assert.deepEqual(w, copy);
  const c = w.campaign!;
  assert.equal(c.waves.length, 10);
  assert.equal(running(w), false);
  assert.ok(c.left > 0 && c.seen > 0 && c.stars >= c.left);
  assert.equal(results(c).sales, c.left * 25);
  assert.ok(results(c).unavailable > 0);
  assert.equal(w.time, 1215);
  assert.equal(statement(w, false, 2)!.delta("marketing"), 150);
  assert.equal(statement(w, false, 1)!.delta("marketing"), 0);
  assert.equal(statement(w)!.delta("marketing"), 0);
  assert.equal(statement(w, true)!.delta("marketing"), 150);
  assert.deepEqual(reload(w), w);
});
test("票價預測保留折扣且人數與逐客入園一致", () => {
  const w = demo();
  promote(w, "灣鱷", 10);
  run(w, 17);
  const old = structuredClone(w);
  for (const row of forecast(w)) {
    const test = structuredClone(w);
    test.pricing.fee = row.fee;
    let count = 0;
    for (let i = 0; i < 600; i++) {
      tick(test);
      count += test.guests.filter((g) => g.visit?.entered === test.time).length;
    }
    assert.equal(row.admissions, count);
    assert.equal(row.net, test.cash - w.cash);
    assert.equal(row.tickets, test.tickets - w.tickets);
  }
  assert.deepEqual(w, old);
});
test("警報時受邀遊客疏散也計入評價，竄改邀請或票款拒載", () => {
  const w = demo();
  startWatch(w);
  promote(w, "灣鱷", 10);
  run(w, 13);
  for (const patch of [
    { first: 400000 },
    { size: 2 },
    { fee: 35 },
    { status: "休園" },
  ]) {
    const copy = structuredClone(w);
    Object.assign(copy.campaign!.waves[0], patch);
    assert.throws(() => reload(copy));
  }
  const deleted = structuredClone(w);
  deleted.campaign!.waves = [];
  assert.throws(() => reload(deleted));
  assert.equal(alarm(w), "");
  run(w, 52);
  assert.equal(w.campaign!.left, 1);
  assert.equal(w.campaign!.stars, 1);
  assert.deepEqual(reload(w), w);
});
