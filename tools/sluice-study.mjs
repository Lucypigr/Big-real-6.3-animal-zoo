import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { evidence } from "./evidence.mjs";
import { borrow } from "../src/finance.ts";
import { demo, catalog, tick } from "../src/world.ts";
import { alarm, startWatch, dispatch } from "../src/safety.ts";
import { layouts, removeSluice } from "../src/sluice.ts";
import { decode } from "../src/archive.ts";
import { isAirBreather } from "../src/ichthyosaurs.ts";
const rows = [];
for (const name of Object.keys(catalog).filter(
  (s) => catalog[s].domain === "水生",
)) {
  const base = demo(name);
  startWatch(base);
  const credit = base.cash < 155 ? 600 : 0;
  if (credit) borrow(base, credit);
  const [plan] = layouts(base);
  assert.ok(plan, name);
  let w = plan.world;
  for (let i = 0; i < 400; i++) tick(w);
  assert.ok(w.watch.rounds);
  const visitors = w.guests.length;
  assert.ok(visitors);
  const automatic = rows.length % 2 === 0;
  w.watch.auto = automatic;
  assert.equal(alarm(w), "");
  if (!automatic) assert.equal(dispatch(w), "");
  const stages = {},
    crossings = [];
  let breaths = 0,
    reloads = 0,
    post = false;
  for (let i = 0; i < 1200 && w.watch.incident; i++) {
    const e = w.watch.incident,
      a = w.animals.find((a) => a.id === e.id);
    stages[e.stage] ??= w.time;
    if (e.stage !== "清場") assert.equal(w.guests.length, 0);
    assert.notEqual(w.land[w.watch.officer.p].type, "池塘");
    if (w.watch.officer.p === e.post) post = true;
    if (a.action === "浮升換氣" && a.lastAir === w.time) breaths++;
    const through = a.p === e.door && !a.t;
    if (through) crossings.push(w.time);
    if (i % 17 === 0 || through || a.lastAir === w.time) {
      const copy = decode(
        JSON.stringify({ world: w, date: "2026-12-30" }),
      ).world;
      assert.deepEqual(w, copy);
      w = copy;
      reloads++;
    }
    tick(w);
  }
  assert.deepEqual(Object.keys(stages), [
    "清場",
    "越界",
    "隔離",
    "引導",
    "檢修",
    "返回",
  ]);
  assert.equal(crossings.length, 2);
  assert.ok(post);
  assert.equal(w.watch.report.cost, 110);
  assert.equal(w.watch.report.count, visitors);
  assert.equal(w.open, false);
  assert.ok(!w.watch.incident);
  assert.equal(breaths > 0, isAirBreather(name));
  const cash = w.cash,
    original = structuredClone(w),
    demolition = removeSluice(w);
  if (cash < 20) {
    assert.equal(demolition.error, "資金不足");
    assert.equal(demolition.world, undefined);
  } else assert.equal(demolition.world.cash, cash - 20);
  assert.deepEqual(w, original);
  const tickets = w.tickets;
  w.open = true;
  for (let i = 0; i < 250; i++) tick(w);
  assert.ok(w.tickets > tickets, name);
  rows.push({
    cash,
    demolition: demolition.error || "可拆除",
    name,
    credit,
    build: plan.cost,
    site: plan.site,
    automatic,
    visitors,
    stages,
    crossings,
    reloads,
    air: isAirBreather(name),
    breaths,
    report: w.watch.report,
    tickets: w.tickets - tickets,
  });
}
writeFileSync(evidence("sluice"), JSON.stringify(rows, null, 2) + "\n");
console.log("PASS", rows.length);
