import assert from "node:assert/strict";
import { test } from "node:test";
import { decode } from "../src/archive.ts";
import { expand } from "../src/blueprint.ts";
import { forecast } from "../src/forecast.ts";
import {
  borrow,
  dayTicks,
  emergency,
  installment,
  openLedger,
  repay,
  statement,
  terms,
} from "../src/finance.ts";
import { edit, fresh, hire, tick, upkeep, type World } from "../src/world.ts";

function run(w: World, count: number) {
  for (let i = 0; i < count; i++) tick(w);
}
function load(w: World) {
  return decode(JSON.stringify({ world: w, date: "2026-12-29" })).world;
}
function twoStages() {
  let w = fresh();
  assert.equal(expand(expand(w, 0).world!, 1).world, undefined);
  assert.equal(borrow(w, 600), "");
  for (const i of [0, 1]) w = expand(w, i).world!;
  return w;
}
test("舊檔沒有帳本仍可逐欄重播，啟用時不倒填先前支出", () => {
  const w = fresh();
  assert.equal(edit(w, 22, "步道"), "");
  run(w, dayTicks + 37);
  assert.ok(!Object.hasOwn(w, "finance"));
  assert.deepEqual(load(w), w);
  const opening = w.cash;
  openLedger(w);
  assert.equal(statement(w)?.opening, opening);
  assert.equal(statement(w)?.net, 0);
  run(w, dayTicks);
  assert.equal(statement(w, false, 1)?.delta("maintenance"), upkeep(w) * 6);
  assert.deepEqual(load(w), w);
});
test("各方案六期，還本不列支出，恰到期存讀不重扣", () => {
  for (const amount of terms) {
    let w = fresh();
    assert.equal(borrow(w, amount), "");
    const same = structuredClone(w);
    assert.ok(borrow(w, amount));
    assert.deepEqual(w, same);
    let remaining = amount;
    for (let n = 0; n < 6; n++) {
      run(w, dayTicks - 1);
      assert.equal(w.finance!.loan!.balance, remaining);
      const before = w.cash;
      tick(w);
      assert.equal(before - w.cash, amount / 6 + remaining / 50 + upkeep(w));
      remaining -= amount / 6;
      assert.equal(w.finance!.loan?.balance ?? 0, remaining);
      const after = load(w);
      assert.deepEqual(after, w);
      w = after;
    }
    assert.ok(!w.finance?.loan);
    assert.equal(w.finance?.totals.interest, (amount * 7) / 100);
    assert.equal(w.spent, 36 + (amount * 7) / 100);
    assert.equal(statement(w, true)?.net, -w.spent);
    assert.equal(w.cash, 6000 - w.spent);
    assert.ok(repay(w));
  }
});
test("主動還本可以提前結清，不收取未來各期利息", () => {
  const w = fresh();
  for (const invalid of [-1, 0, 1, 100000, NaN]) assert.ok(borrow(w, invalid));
  assert.ok(!w.finance);
  borrow(w, 1800);
  assert.ok(emergency(w));
  assert.deepEqual(installment(w.finance!.loan!), {
    principal: 300,
    interest: 36,
    total: 336,
  });
  assert.equal(repay(w), "");
  assert.equal(w.finance!.loan!.due, dayTicks * 2);
  assert.equal(repay(w, true), "");
  assert.equal(w.cash, 5934);
  assert.equal(w.finance!.totals.interest, 66);
  assert.equal(statement(w)?.delta("repayments"), 1800);
  assert.equal(statement(w)?.net, -66);
  assert.deepEqual(load(w), w);
});
test("實際借款建兩期後缺款順延，周轉僅一次，恢復營運自動扣款", () => {
  let w = twoStages();
  assert.equal(w.cash, 380);
  run(w, dayTicks);
  assert.equal(w.cash, -64);
  const prior = structuredClone(w);
  assert.ok(repay(w));
  assert.deepEqual(w, prior);
  assert.equal(emergency(w), "");
  assert.equal(w.cash, 536);
  w = load(w);
  assert.equal(w.finance!.loan!.balance, 1200);
  assert.ok(emergency(w));
  tick(w);
  assert.equal(w.finance!.loan!.balance, 1100);
  assert.equal(w.cash, 412);
  assert.equal(statement(w)?.opening, 536);
  assert.equal(statement(w, false, 1)?.closing, 536);
  assert.equal(statement(w, false, 1)?.delta("draws"), 1200);
  w.open = true;
  hire(w, true);
  w.pricing.fee = 35;
  run(w, 11 * dayTicks);
  assert.ok(!w.finance!.loan);
  const month = statement(w, true)!;
  assert.equal(month.opening, 6000);
  assert.equal(month.closing, w.cash);
  assert.equal(month.delta("wages"), 20 * 66);
  assert.equal(month.delta("interest"), 156);
  assert.equal(month.unclassified, 0);
  assert.equal(
    month.sites.reduce((n, s) => n + s.sales, 0),
    w.sales,
  );
  assert.ok(month.sites.some((s) => s.supplies > 0));
  assert.equal(
    month.sites.reduce((n, s) => n + s.supplies, 0),
    w.keeper!.delivered * 35,
  );
  assert.deepEqual(load(w), w);
});
test("試算會包含實際扣款和本金，不變更正式存檔", () => {
  const w = twoStages();
  const snapshot = structuredClone(w);
  for (const row of forecast(w)) {
    const live = structuredClone(w);
    live.open = true;
    live.pricing.fee = row.fee;
    run(live, 600);
    assert.equal(live.cash - w.cash, row.net);
    assert.equal(row.repayments, row.fee === 55 ? 0 : 100);
    if (row.fee === 55) assert.equal(row.admissions, 0);
    assert.equal(
      row.net,
      row.sales + row.tickets - row.spent - row.repayments!,
    );
  }
  assert.deepEqual(w, snapshot);
});
test("跨月保留近三十帳日和十二月，整月邊界開帳後可重載", () => {
  const w = fresh();
  run(w, 30 * dayTicks);
  openLedger(w);
  assert.deepEqual(load(w), w);
  run(w, 30 * dayTicks * 12 + 1);
  assert.equal(w.finance!.days.length, 30);
  assert.equal(w.finance!.months.length, 12);
  assert.equal(statement(w, true, 1)?.delta("maintenance"), 180);
  assert.equal(statement(w, true, 1)?.period, 13);
  assert.equal(statement(w, true)?.period, 14);
  assert.deepEqual(load(w), w);
});
test("攔截偽造本金、錯期、倒退帳本及無效地格", () => {
  const w = fresh();
  borrow(w, 600);
  run(w, 1201);
  assert.deepEqual(load(w), w);
  for (const change of [
    (x: World) => (x.finance!.loan!.balance += 100),
    (x: World) => (x.finance!.loan!.due = -1),
    (x: World) => (x.finance!.totals.interest = -5),
    (x: World) => x.finance!.days[1].tick--,
    (x: World) => (x.finance!.days[1].spent = 1e9),
    (x: World) => (x.finance!.totals.cups[225] = 1),
    (x: World) => x.cash++,
    (x: World) => (x.finance!.months = []),
    (x: World) => (x.finance!.totals.draws += 600),
  ]) {
    const bad = structuredClone(w);
    change(bad);
    assert.throws(() => load(bad));
  }
});
