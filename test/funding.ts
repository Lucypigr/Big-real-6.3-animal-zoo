import assert from "node:assert/strict";
import { test } from "node:test";
import { demo, tick, fresh, type World } from "../src/world.ts";
import { box, sign, settlement, departure } from "../src/funding.ts";
import { forecast } from "../src/forecast.ts";
import { statement } from "../src/finance.ts";
import {
  establish,
  exhibit,
  commission,
  reserve,
  nextTask,
} from "../src/institute.ts";
import { decode } from "../src/archive.ts";
import { stars } from "../src/reviews.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
test("未參加不開帳，現金或條件不足不扣款", () => {
  for (const w of [fresh(), demo()]) {
    const old = structuredClone(w);
    assert.ok(sign(w, "科普調查"));
    assert.ok(sign(w, "救護安置"));
    assert.ok(box(w, 0));
    assert.deepEqual(w, old);
    assert.deepEqual(reload(w), old);
  }
  const w = demo();
  w.cash = 40;
  assert.ok(sign(w, "園務評鑑"));
  assert.ok(box(w, 3));
  assert.equal(w.funding, undefined);
  assert.equal(w.cash, 40);
});
test("出口捐款與園務評鑑，預測、存讀、跨日結算與對帳", () => {
  const w = demo(),
    opening = w.cash;
  assert.equal(box(w, 3), "");
  assert.equal(sign(w, "園務評鑑"), "");
  assert.ok(sign(w, "園務評鑑"));
  assert.equal(w.cash, opening - 100);
  const before = w.cash,
    row = forecast(w).find((r) => r.fee === 25)!;
  run(w, 599);
  const again = reload(w);
  assert.equal(w.funding!.management, 0);
  tick(w);
  tick(again);
  assert.deepEqual(w, again);
  assert.match(settlement(w)!, /190/);
  assert.equal(w.funding!.management, 190);
  assert.equal(row.awards, 190);
  assert.equal(w.cash - before, row.net);
  const donors = w.reviews.filter((v) => v.donation === 3);
  assert.ok(donors.length > 0 && donors.every((v) => v.views && stars(v) >= 4));
  assert.equal(row.donations, donors.length * 3);
  const closed = w.cash;
  tick(w);
  assert.equal(w.funding!.management, 190);
  assert.equal(settlement(w), undefined);
  const day = statement(w, false, 1)!;
  assert.equal(day.opening, opening);
  assert.equal(day.closing, closed);
  assert.equal(day.unclassified, 0);
  assert.equal(day.delta("outreach"), 100);
  assert.equal(day.delta("donations"), row.donations);
  assert.equal(day.delta("management"), 190);
  assert.deepEqual(reload(w), w);
});
test("離園統計排除先前入園者，捐款不得超額或重複扣，疏散不募款", () => {
  const w = demo();
  run(w, 130);
  assert.equal(box(w, 3), "");
  assert.equal(sign(w, "園務評鑑"), "");
  const guest = structuredClone(w.guests.find((g) => g.visit)!);
  Object.assign(guest.visit!, { favorite: true, views: 1, tea: true });
  guest.budget = 2;
  departure(w, guest);
  assert.equal(guest.budget, 2);
  guest.budget = 4;
  guest.visit!.evacuated = true;
  departure(w, guest);
  assert.equal(guest.budget, 4);
  delete guest.visit!.evacuated;
  departure(w, guest);
  departure(w, guest);
  assert.equal(guest.budget, 1);
  assert.equal(w.funding!.donations, 3);
  assert.equal(w.funding!.current!.count, 0);
});
test("科普調查耗材與研究資助，教育募款要求五星學習，暫停後不再收取", () => {
  const w = demo();
  assert.equal(establish(w), "");
  assert.ok(sign(w, "科普調查"));
  assert.equal(exhibit(w, "灣鱷"), "");
  const stock = w.institute!.materials;
  assert.equal(box(w, 8), "");
  assert.equal(sign(w, "科普調查"), "");
  assert.equal(w.institute!.materials, stock - 2);
  run(w, 600);
  assert.equal(statement(w)!.delta("grants"), 245);
  assert.equal(w.funding!.management, 0);
  const n = w.funding!.major;
  assert.ok(n > 0);
  assert.equal(
    n,
    w.reviews.filter((v) => v.learned && stars(v) === 5 && v.donation === 8)
      .length,
  );
  assert.equal(box(w, 0), "");
  run(w, 300);
  assert.equal(w.funding!.donations, n * 8);
  assert.deepEqual(reload(w), w);
});
test("救護安置需新案件，不能結轉既有成果", () => {
  const w = demo("赤狐");
  assert.equal(establish(w), "");
  assert.equal(sign(w, "救護安置"), "");
  for (let i = 0; i < 4; i++) {
    const task = nextTask(w, "赤狐");
    if (!task) break;
    assert.equal(commission(w, "赤狐", task), "");
    run(w, w.institute!.current!.due! - w.time);
  }
  assert.equal(reserve(w, "放歸"), "");
  assert.deepEqual(reload(w), w);
  run(w, 600 - w.time);
  assert.equal(w.funding!.management, 300);
  assert.equal(sign(w, "救護安置"), "");
  run(w, 600);
  assert.equal(w.funding!.management, 300);
  assert.equal(w.funding!.history[1].count, 0);
  assert.deepEqual(reload(w), w);
});
test("閉園錯失不退款，重開重接，十件輪替仍保存累計", () => {
  const w = demo("赤狐");
  assert.equal(sign(w, "園務評鑑"), "");
  w.open = false;
  run(w, 600);
  assert.equal(w.funding!.management, 0);
  assert.equal(w.funding!.outreach, 45);
  assert.match(settlement(w)!, /未達標/);
  w.open = true;
  assert.equal(sign(w, "園務評鑑"), "");
  run(w, 600);
  assert.equal(w.funding!.management, 190);
  for (let i = 0; i < 9; i++) {
    assert.equal(sign(w, "園務評鑑"), "");
    run(w, 600);
  }
  assert.equal(w.funding!.history.length, 10);
  assert.equal(w.funding!.history[0].start, 600);
  assert.equal(w.funding!.totals.園務評鑑.submitted, 11);
  assert.deepEqual(reload(w), w);
});
test("拒絕竄改進度、結算、離園捐款、單據與金流", () => {
  const w = demo();
  box(w, 3);
  sign(w, "園務評鑑");
  run(w, 245);
  function invalid(edit: (w: World) => void) {
    const copy = structuredClone(w);
    edit(copy);
    assert.throws(() => reload(copy));
  }
  invalid((w) => (w.funding!.current!.count = 100));
  invalid((w) => (w.funding!.current!.good = 30));
  invalid((w) => (w.guests[0].visit!.donation = 3));
  run(w, 355);
  invalid((w) => (w.funding!.history[0].good = 0));
  invalid((w) => w.funding!.outreach++);
  invalid((w) => (w.reviews[0].donation = 8));
  invalid((w) => {
    w.funding!.grants = 245;
    w.cash += 245;
  });
  invalid((w) => (w.funding!.totals.園務評鑑.paid = 0));
});
test("客流足夠也不能以低健康狀態通過評鑑", () => {
  const w = demo();
  assert.equal(sign(w, "園務評鑑"), "");
  w.animals[0].health = 70;
  run(w, 600);
  const a = w.funding!.history[0];
  assert.ok(a.count >= 8 && a.good < 45);
  assert.equal(w.funding!.management, 0);
  assert.match(settlement(w)!, /未達標/);
  assert.deepEqual(reload(w), w);
});
