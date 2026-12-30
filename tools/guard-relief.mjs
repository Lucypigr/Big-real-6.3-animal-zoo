import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { evidence, version } from "./evidence.mjs";
import { demo, gate, tick, catalog } from "../src/world.ts";
import { startWatch } from "../src/safety.ts";
import { layouts } from "../src/sluice.ts";
import {
  paidSince,
  reservePay,
  setShift,
  toggleReserve,
} from "../src/shifts.ts";
import { decode } from "../src/archive.ts";
const rows = [];
for (const species of ["灣鱷", "赤狐", "黑鳶", "黑白海豚", "普通魚龍"]) {
  let source = demo(species);
  assert.equal(startWatch(source), "");
  if (catalog[species].domain === "水生") source = layouts(source)[0].world;
  source.watch.patrol = false;
  for (const shift of ["早班", "晚班"]) {
    let w = structuredClone(source);
    assert.equal(setShift(w, "保全", shift), "");
    assert.equal(toggleReserve(w, "保全"), "");
    const first = w.finance.totals.safety;
    const stages = {};
    let owner;
    while (!w.watch.report && w.time < 9000) {
      tick(w);
      const e = w.shifts.保全,
        b = e.reserve;
      assert.ok(e.worked + b.worked <= w.time);
      const alarm = w.watch.incident;
      if (!alarm) continue;
      assert.equal(alarm.drill, false);
      owner ??= b.active;
      assert.equal(b.active, owner);
      assert.equal(b.completed, 0);
      if (!stages[alarm.stage]) {
        stages[alarm.stage] = w.time;
        const copy = decode(
          JSON.stringify({ world: w, date: "2026-12-30" }),
        ).world;
        assert.deepEqual(copy, w);
        w = copy;
      }
    }
    const s = w.watch,
      b = w.shifts.保全.reserve;
    assert.equal(s.accidents, 1, species);
    assert.deepEqual(Object.keys(stages), [
      "清場",
      "越界",
      "隔離",
      "引導",
      "檢修",
      "返回",
    ]);
    assert.equal(s.officer.p, gate);
    assert.equal(s.report.responder, owner ? "替班" : "正班");
    assert.equal(b.completed, Number(owner));
    const primary = paidSince(w, "保全"),
      relief = reservePay(w, "保全");
    assert.equal(
      w.finance.totals.safety - first,
      primary + relief + s.report.cost,
    );
    assert.equal(w.open, false);
    const tickets = w.tickets;
    w.open = true;
    for (let i = 0; i < 500 && w.tickets === tickets; i++) tick(w);
    assert.ok(w.tickets > tickets);
    rows.push({
      species,
      shift,
      stages,
      primary,
      relief,
      ...s.report,
      nextTicket: w.time,
    });
    console.log(
      species,
      shift,
      s.report.responder,
      s.report.at,
      s.report.count,
    );
  }
}
assert.ok(
  rows.some((r) => r.responder === "替班") &&
    rows.some((r) => r.responder === "正班"),
);
writeFileSync(
  evidence("guard-relief"),
  JSON.stringify({ version, rows }, null, 2) + "\n",
);
