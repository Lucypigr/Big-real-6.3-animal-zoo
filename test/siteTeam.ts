import test from "node:test";
import assert from "node:assert/strict";
import { demo, edit, tick, type World } from "../src/world.ts";
import { upgradeInn, revertInn } from "../src/inn.ts";
import { toggleClerk } from "../src/gift.ts";
import {
  setShift,
  toggleReserve,
  enrollField,
  reservePay,
  paidSince,
  rates,
  siteWages,
  trainingStatus,
} from "../src/shifts.ts";
import { decode } from "../src/archive.ts";
import { forecast } from "../src/forecast.ts";

const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
for (const role of ["房務員", "售貨員"] as const) {
  const inn = role === "房務員";
  function park(count: number) {
    const w = demo();
    w.parties = true;
    for (const p of (inn ? [21, 23] : [36, 38]).slice(0, count)) {
      assert.equal(edit(w, p, inn ? "驛站" : "禮品店"), "");
      assert.equal(inn ? upgradeInn(w, p) : toggleClerk(w, p), "");
    }
    assert.equal(setShift(w, role, "晚班"), "");
    return w;
  }
  test(role + "兩店分班累計工時，零頭獨立保留，預測和帳本不重複發薪", () => {
    let w = park(2);
    const control = structuredClone(w);
    run(control, 100);
    const paid = control.finance!.totals.wages;
    assert.equal(toggleReserve(w, role), "");
    run(w, 35);
    setShift(w, role, "全天");
    run(w, 35);
    assert.equal(siteWages(w, role), 0);
    w = reload(w);
    run(w, 15);
    assert.equal(paidSince(w, role), rates[role]);
    setShift(w, role, "晚班");
    run(w, 15);
    assert.equal(reservePay(w, role), rates[role]);
    assert.equal(w.finance!.totals.wages - paid, 90 + rates[role] * 2);
    const before = w.cash,
      projected = forecast(w)[0];
    run(w, 600);
    assert.equal(w.cash - before, projected.net);
    const e = w.shifts![role]!;
    assert.equal(e.reserve!.siteTicks, e.reserve!.worked * 2);
    assert.equal(siteWages(w, role), paidSince(w, role) + reservePay(w, role));
    assert.deepEqual(reload(w), w);
    e.reserve!.siteTicks!++;
    assert.throws(() => reload(w));
  });
  test(role + "接班途中暫停替班，已接服務留守至結帳，重載不重收", () => {
    const w = park(1);
    toggleReserve(w, role);
    enrollField(w, role, true);
    run(w, 301);
    assert.ok(w.shifts![role]!.closing);
    toggleReserve(w, role);
    const s = reload(w);
    const end = inn ? 640 : 340;
    for (const state of [s, w]) {
      run(state, end - 301);
      const b = state.shifts![role]!.reserve!;
      assert.ok(b.active);
      assert.equal(b.completed, inn ? 2 : 4);
      assert.match(trainingStatus(b), /結訓/);
      assert.equal(
        inn ? state.inns!.income : state.retail!.income,
        inn ? 36 : 60,
      );
      tick(state);
      assert.ok(!b.active);
      assert.equal(b.worked, end);
      assert.deepEqual(reload(state), state);
    }
    assert.deepEqual(s, w);
  });
  test(role + "餘額不足不招募，門店停業停止計薪，撤店保留歷史", () => {
    const w = park(1);
    const cash = w.cash;
    w.cash = 89;
    assert.match(toggleReserve(w, role), /不足/);
    w.cash = cash;
    toggleReserve(w, role);
    run(w, 100);
    if (inn) {
      w.inns!.sites[21].open = false;
      assert.equal(revertInn(w, 21), "");
    } else {
      toggleClerk(w, 36);
      assert.equal(edit(w, 36, "拆除"), "");
    }
    run(w, 110);
    assert.equal(w.shifts![role]!.reserve!.worked, 100);
    assert.equal(reservePay(w, role), rates[role]);
    assert.deepEqual(reload(w), w);
  });
}
