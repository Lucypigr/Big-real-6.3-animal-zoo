import test from "node:test";
import assert from "node:assert/strict";
import { demo, edit, tick, type World } from "../src/world.ts";
import { startWatch, alarm, dispatch } from "../src/safety.ts";
import { layouts, removeSluice, joins } from "../src/sluice.ts";
import { decode } from "../src/archive.ts";
import { BuildHistory } from "../src/plots.ts";
function lake() {
  const b = demo("錦鯉");
  startWatch(b);
  return b;
}
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
test("水閘試算不改原園，整站撤銷、重做與拆站", () => {
  const b = lake(),
    snapshot = structuredClone(b);
  const [{ world: w, cost, site }] = layouts(b);
  assert.deepEqual(b, snapshot);
  assert.equal(cost, 155);
  assert.equal(w.cash, b.cash - cost);
  assert.deepEqual(load(b), b);
  const h = new BuildHistory();
  h.record(b, JSON.stringify(b), w);
  const undo = h.step(w, "undo")!;
  assert.deepEqual(undo, b);
  assert.deepEqual(h.step(undo, "redo"), w);
  assert.ok(!joins(w, site.inside, site.outside));
  assert.equal(layouts(w).length, 0);
  for (const p of [83, 84, 85, 69]) assert.ok(edit(w, p, "拆除"));
  assert.ok(edit(w, 100, "池塘"));
  const back = removeSluice(w).world!;
  assert.equal(back.cash, w.cash - 20);
  assert.equal(back.land[site.post].type, "步道");
  assert.ok(!back.watch!.sluice);
  assert.deepEqual(load(back), back);
  b.cash = 10;
  const poor = structuredClone(b);
  assert.equal(layouts(b).length, 0);
  assert.deepEqual(b, poor);
});
test("保全巡查與越閘時鎖站；拒絕異常跨閘存檔", () => {
  const w = layouts(lake())[0].world;
  run(w, 200);
  assert.equal(w.watch!.officer.job, 84);
  assert.ok(removeSluice(w).error);
  run(w, 200);
  w.watch!.auto = false;
  assert.equal(alarm(w), "");
  assert.equal(dispatch(w), "");
  run(w, 160);
  assert.ok(removeSluice(w).error);
  assert.equal(w.animals[0].p, 84);
  assert.deepEqual(load(w), w);
  for (const mutate of [
    (v: World) => (v.watch!.sluice!.post = 85),
    (v: World) => (v.watch!.incident!.id = 2),
    (v: World) => (v.animals[0].path = [69]),
    (v: World) => (v.animals[0].timer = 99),
    (v: World) => delete v.watch!.sluice,
  ]) {
    const v = structuredClone(w);
    mutate(v);
    assert.throws(() => load(v));
  }
  const r = load(w);
  run(r, 400);
  run(w, 400);
  assert.deepEqual(w, r);
  assert.equal(w.watch!.report!.cost, 110);
});
test("停巡失修後觸發事故，手動未派遣由後備救援接手", () => {
  const w = layouts(lake())[0].world,
    s = w.watch!;
  s.auto = s.patrol = false;
  s.risk = 99;
  run(w, 100);
  assert.equal(s.incident!.drill, false);
  assert.equal(s.incident!.responding, false);
  run(w, 300);
  assert.equal(s.incident!.responding, true);
  assert.deepEqual(load(w), w);
  run(w, 800);
  assert.equal(s.accidents, 1);
  assert.equal(s.drills, 0);
  assert.equal(w.open, false);
  assert.deepEqual(load(w), w);
});
