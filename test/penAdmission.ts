import { test } from "node:test";
import assert from "node:assert/strict";
import {
  demo,
  edit,
  tick,
  atEdge,
  deliveryPath,
  gate,
  supplySites,
} from "../src/world.ts";
import { assess } from "../src/welfare.ts";
import { admission } from "../src/admission.ts";
import { compareIntake, metrics } from "../src/intakeStudy.ts";
import { openLedger } from "../src/finance.ts";
import { decode } from "../src/archive.ts";

test("外欄先封閉、拆建分帳，三側存讀後保留食臺和兩天模擬結果", () => {
  const w = demo("普氏野馬");
  openLedger(w);
  const before = structuredClone(w);
  const comparison = compareIntake(w, "普氏野馬", 81, "一對", undefined, true);
  assert.equal(comparison.options.length, 3);
  assert.match(comparison.issues![0], /北側/);
  for (const row of comparison.options) {
    const plan = admission(w, "普氏野馬", 81, "一對", row.side);
    assert.ok(plan.next);
    const live = decode(
      JSON.stringify({ world: plan.next, date: "2026-12-30" }),
    ).world;
    assert.equal(live.finance!.totals.construction, 110);
    assert.equal(live.finance!.totals.animals, 1300);
    assert.equal(live.cash, 70);
    assert.deepEqual(plan.places, [81, 80]);
    const report = assess(live, live.animals[0]);
    assert.equal(report.space, 28);
    assert.equal(report.reserved, 28);
    assert.ok(![...report.info.cells].some(atEdge));
    for (const p of supplySites(w))
      if (deliveryPath(w, gate, p)) assert.ok(deliveryPath(live, gate, p));
    let low = 100;
    for (let i = 0; i < row.duration; i++) {
      tick(live);
      for (const a of live.animals) low = Math.min(low, a.health);
    }
    assert.equal(live.cash, row.cash);
    assert.equal(metrics(row).low, low);
  }
  assert.deepEqual(w, before);
});
test("外欄缺地與預算不足時不扣款也不引進", () => {
  const w = demo("普氏野馬");
  w.cash = 1409;
  const before = structuredClone(w);
  assert.match(admission(w, "普氏野馬", 81, "一對", 2).issue!, /尚缺 \$1$/);
  assert.deepEqual(w, before);
  w.cash = 1480;
  assert.ok(admission(w, "普氏野馬", 81, "一對", 2).next);
  w.cash += 315;
  for (let p = 184; p <= 190; p++) assert.ok(!edit(w, p, "圍欄"));
  const blocked = structuredClone(w);
  assert.match(admission(w, "普氏野馬", 81, "一對", 2).issue!, /沒有可外移/);
  assert.deepEqual(w, blocked);
});
