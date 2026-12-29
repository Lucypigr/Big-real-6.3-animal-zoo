import assert from "node:assert/strict";
import { demo, tick } from "../src/world.ts";
import {
  recruit,
  recruitPartner,
  inspectFence,
  dispatch,
} from "../src/personnel.ts";
import { decode } from "../src/archive.ts";
const source = demo();
recruit(source);
source.personnel.shift = "停班";
for (const p of [65, 69]) assert.equal(inspectFence(source, p), "");
while (source.time < 100) tick(source);
for (const p of [65, 69]) assert.equal(dispatch(source, p), "");
const report = [];
for (const workers of [1, 2]) {
  const w = structuredClone(source);
  if (workers === 2) assert.equal(recruitPartner(w), "");
  const a = w.personnel;
  a.shift = "全天";
  const finishes = [];
  for (let i = 0; i < 600; i++) {
    tick(w);
    for (const p of [65, 69]) {
      if (!a.wear[p] && !finishes.some((f) => f.p === p))
        finishes.push({ p, elapsed: w.time - source.time });
    }
  }
  assert.equal(finishes.length, 2);
  assert.deepEqual(
    decode(JSON.stringify({ world: w, date: "2026-12-30" })).world,
    w,
  );
  report.push({
    workers,
    finishes,
    initial: source.cash,
    remaining: w.cash,
    hire: workers === 2 ? 90 : 0,
    wages: a.paid + (a.partner?.paid ?? 0),
    partsUsed: 3 - a.stock,
    sales: w.sales - source.sales,
  });
}
assert.ok(report[1].finishes[1].elapsed < report[0].finishes[1].elapsed);
console.log(JSON.stringify(report, null, 2));
