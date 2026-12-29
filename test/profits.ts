import assert from "node:assert/strict";
import { test } from "node:test";
import { demo, edit, tick, fresh, type World } from "../src/world.ts";
import {
  statement,
  borrow,
  repay,
  openLedger,
  dayTicks,
} from "../src/finance.ts";
import {
  latest,
  portfolio,
  reconcileMonth,
  report,
  periods,
} from "../src/profits.ts";
import { decode } from "../src/archive.ts";
import { found, remit, visit } from "../src/federation.ts";
import { newPark } from "../src/regions.ts";
import { upgradeInn, repairRoom } from "../src/inn.ts";
import { toggleClerk } from "../src/gift.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
function market() {
  const w = demo();
  openLedger(w);
  assert.equal(edit(w, 36, "禮品店"), "");
  assert.equal(toggleClerk(w, 36), "");
  run(w, 600);
  assert.ok(w.retail!.income > 0);
  return w;
}
test("兩園同月對齊，調撥不灌水、未開帳不補零、讀檔切園不洗掉舊資料", () => {
  const w = fresh();
  assert.equal(found(w, 3), "");
  assert.equal(portfolio(w, 1).count, 1);
  assert.equal(portfolio(w, 1).rows[1].reason, "未開帳");
  const peer = w.peers![0];
  assert.equal(remit(w, peer, "資金"), "");
  assert.equal(borrow(w, 600), "");
  const opening = structuredClone(w);
  const r = portfolio(w, 1);
  assert.equal(r.transfers, 0);
  assert.equal(r.income, 0);
  assert.equal(r.net, -1200);
  assert.equal(r.change, -600);
  assert.equal(r.rows[1].data?.r.net, 0);
  assert.equal(r.rows[1].data?.r.change, 500);
  assert.equal(r.rows[0].data?.r.change, -1100);
  assert.deepEqual(opening, w);
  assert.equal(repay(w, true), "");
  const after = visit(reload(w), 1)!;
  assert.equal(portfolio(after, 1).net, -1212);
  assert.equal(portfolio(after, 1).change, -1212);
  run(after, dayTicks + 1);
  assert.equal(latest(after, false), 2);
  assert.equal(portfolio(after, 2, false).rows[0].reason, "尚未到期");
  assert.equal(portfolio(after, 2, false).count, 1);
  assert.deepEqual(reload(after), after);
});
test("日帳合計吻合整月，跨月調撥分開顯示，僅完整月份計月差", () => {
  const w = fresh();
  found(w, 3);
  openLedger(w.peers![0]);
  run(w, 30 * dayTicks);
  assert.equal(reconcileMonth(w, 1)!.days.length, 30);
  assert.equal(reconcileMonth(w, 1)!.matches, true);
  run(w, 1);
  assert.equal(reconcileMonth(w, 1)!.complete, false);
  assert.equal(report(w, 2)!.comparison, undefined);
  assert.equal(remit(w, w.peers![0], "資金"), "");
  assert.equal(portfolio(w, 1).transfers, 500);
  assert.equal(portfolio(w, 2).transfers, -500);
  assert.equal(portfolio(w, 1).net, -1380);
  run(w, 30 * dayTicks - 1);
  assert.equal(report(w, 2)!.comparison, 1200);
  assert.equal(report(w, 2)!.r.net, -180);
  assert.equal(report(w, 2)!.r.change, -680);
  assert.equal(reconcileMonth(w, 2)!.matches, true);
  assert.equal(portfolio(w, 1, false).rows[0].reason, "已超出保留期");
  assert.deepEqual(periods(w), [1, 2]);
  assert.deepEqual(reload(w), w);
});
test("茶飲、禮品、住宿及各格直接成本只列一次，定期維護與整修分開", () => {
  const w = market();
  const sale = report(w, 1)!,
    d = sale.r.delta;
  const gift = sale.r.register.rows.find((r) => r.p === 36)!;
  assert.equal(gift.gifts, w.retail!.income);
  assert.equal(gift.hiring, 55);
  assert.equal(gift.balance, gift.gifts - 55 - gift.supplies);
  assert.equal(sale.unlocated, 0);
  assert.equal(sale.sales, w.tickets + w.sales + w.retail!.income);
  assert.equal(
    sale.costs.reduce((n, r) => n + r[1], 0),
    sale.operating,
  );
  assert.equal(sale.r.closing, w.cash);
  assert.equal(
    sale.r.register.rows.reduce((n, r) => n + r.sales, 0),
    w.sales,
  );
  assert.equal(d("maintenance"), sale.r.register.upkeep);
  assert.equal(sale.r.net, sale.margin - sale.investment);
  const a = demo();
  a.parties = true;
  edit(a, 21, "驛站");
  upgradeInn(a, 21);
  run(a, 650);
  assert.equal(repairRoom(a, 21), "");
  const site = report(a, 1)!.r.register.rows.find((r) => r.p === 21)!;
  assert.equal(site.rooms, 36);
  assert.equal(site.hiring, 60);
  assert.equal(site.repairs, 36);
  assert.equal(
    report(a, 1)!.r.delta("maintenance") - report(a, 1)!.r.register.upkeep,
    36,
  );
  assert.equal(
    statement(a, false, 1)!.register.rows.find((r) => r.p === 21)!.rooms,
    0,
  );
  assert.deepEqual(reload(a), a);
});
test("無帳舊園與有合計無逐店資料的舊帳均不補造歷史，下一筆重新開始歸店", () => {
  const blank = fresh();
  run(blank, dayTicks + 40);
  assert.equal(latest(blank), undefined);
  assert.equal(portfolio(blank, 1).count, 0);
  openLedger(blank);
  assert.equal(report(blank, 1)!.r.delta("spent"), 0);
  assert.equal(portfolio(blank, 1, false).rows[0].reason, "開帳前");
  const old = JSON.parse(
    JSON.stringify(market(), (key, v) => (key === "register" ? undefined : v)),
  );
  const w = reload(old);
  assert.deepEqual(w, old);
  const opening = w.retail!.income;
  assert.equal(report(w, 1)!.unlocated, opening);
  run(w, 600);
  assert.equal(report(w, 1)!.unlocated, opening);
  assert.equal(report(w, 1)!.r.register.partial, true);
  assert.deepEqual(reload(w), w);
});
test("沙盒補貼和週轉款只進現金流，不變成營業額", () => {
  const w = newPark("沙盒", 0, 0, 3, ["無限資金"]);
  run(w, 200);
  const row = report(w, 1)!;
  assert.equal(row.r.income, 0);
  assert.equal(row.r.net, -w.spent);
  assert.equal(row.r.change, row.sandbox - w.spent);
  assert.equal(row.r.closing, w.cash);
  assert.deepEqual(reload(w), w);
});
test("拒絕同刻日月開帳不同、錯置地格、倒退明細和重複歸店", () => {
  const w = market();
  run(w, 1);
  assert.deepEqual(reload(w), w);
  for (const change of [
    (f: NonNullable<World["finance"]>) => f.months[0].spent--,
    (f: NonNullable<World["finance"]>) => (f.register!.gifts[225] = 15),
    (f: NonNullable<World["finance"]>) => (f.register!.rooms[36] = 18),
    (f: NonNullable<World["finance"]>) => (f.register!.gifts[36] += 15),
    (f: NonNullable<World["finance"]>) => f.register!.upkeep--,
    (f: NonNullable<World["finance"]>) => (f.days[1].register!.start = 999),
  ]) {
    const bad = JSON.parse(JSON.stringify(w));
    change(bad.finance);
    assert.throws(() => reload(bad));
  }
});
