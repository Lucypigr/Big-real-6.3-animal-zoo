import { catalog, fresh, tick } from "../src/world.ts";
import {
  canRelease,
  commission,
  establish,
  nextTask,
  reserve,
  supplies,
} from "../src/institute.ts";
import { respond } from "../src/monitor.ts";
import { rangeReport, intervene, enrollRange } from "../src/range.ts";
import { decode } from "../src/archive.ts";
import assert from "node:assert/strict";
const reload = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const rows = [];
function run(w, n) {
  for (let i = 0; i < n; i++) tick(w);
}
for (const species of Object.keys(catalog)) {
  const w = fresh();
  w.seed += rows.length;
  assert.equal(establish(w), "");
  const s = w.institute;
  const refill = () => {
    if (!s.materials) assert.equal(supplies(w), "");
  };
  while (s.current?.phase !== "可安置") {
    assert.ok(w.time < 6000, species);
    refill();
    assert.equal(commission(w, species, nextTask(w, species)), "");
    run(w, s.current.due - w.time);
  }
  refill();
  const mode = canRelease(species) ? "放歸" : "保護區";
  assert.equal(reserve(w, mode, true), "");
  while (s.monitor.live) {
    run(w, s.monitor.live.remaining);
    refill();
    assert.equal(respond(w, s.monitor.live.signal), "");
  }
  assert.equal(supplies(w), "");
  assert.equal(enrollRange(w), "");
  const base = reload(w),
    study = s.monitor.range;
  const initial = w.cash;
  for (let d = 0; d < 12; d++) {
    const r = rangeReport(study, w.time, s.seed);
    if (r.issue) assert.equal(intervene(w, r.issue), "");
    run(w, 600);
  }
  run(base, 7200);
  const a = rangeReport(study, w.time, s.seed);
  const b = rangeReport(base.institute.monitor.range, base.time, s.seed);
  assert.ok(a.success, species);
  assert.equal(s.points, 4);
  assert.equal(base.institute.points, 3 + Number(b.success));
  assert.equal(base.cash - w.cash, 120);
  assert.equal(initial - base.cash, 72);
  assert.equal(w.animals.length, 0);
  assert.deepEqual(reload(w), w);
  rows.push({
    species,
    mode,
    serial: study.serial,
    health: a.health,
    energy: a.energy,
    unaided: [b.health, b.energy, b.success],
  });
}
console.log(JSON.stringify(rows, null, 2));
