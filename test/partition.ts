import { test } from "node:test";
import assert from "node:assert/strict";
import { boundaryPark, partition } from "../src/partition.ts";
import { fresh, edit, tick, type World } from "../src/world.ts";
import { felids } from "../src/felids.ts";
import { assess } from "../src/welfare.ts";
import { decode } from "../src/archive.ts";
import { firstThreat, divert, setMixing } from "../src/mixing.ts";
import { effort } from "../src/flight.ts";
import { observe } from "../src/observation.ts";
import { BuildHistory } from "../src/plots.ts";
function reload(world: World) {
  return decode(JSON.stringify({ world, date: "2026-12-30" })).world;
}
function run(w: World, n: number) {
  for (let i = 0; i < n; i++) tick(w);
}
const park = () => boundaryPark(fresh(), "獵豹").world!;
test("雙區演練同一套建造入口覆蓋五種大貓與史前異齒龍，預警期間可隔離", () => {
  for (const s of [...felids, "異齒龍"] as const) {
    const source = fresh(),
      plan = boundaryPark(source, s),
      w = plan.world!;
    assert.equal(w.cash + plan.cost!, source.cash);
    assert.equal(source.animals.length, 0);
    assert.deepEqual(firstThreat(w), { hunter: 1, target: 2 });
    run(w, 28);
    assert.equal(w.mixing!.alerts.length, 1);
    if (s !== "異齒龍") assert.equal(w.animals[0].action, "伏低觀察");
    const restored = reload(w);
    run(w, 11);
    run(restored, 11);
    assert.deepEqual(w, restored);
    assert.equal(w.animals[0].action, "追逐");
    assert.equal(observe(w.time, w.animals[1], w.animals).action, "逃避");
    const before = structuredClone(w),
      q = partition(w);
    assert.deepEqual(w, before);
    assert.deepEqual(q.cells, [112]);
    const next = q.world!;
    assert.equal(next.cash, w.cash - 45);
    assert.equal(next.mixing!.mode, "分隔");
    assert.equal(firstThreat(next), undefined);
    assert.match(edit(next, 112, "拆除"), /隔離/);
    const clean = reload(next);
    run(clean, 1300);
    assert.ok(
      clean.animals.every(
        (b) => b.health === 100 && b.journal?.some((e) => e.kind === "進食"),
      ),
    );
    assert.equal(clean.mixing!.injuries, 0);
    assert.equal(clean.mixing!.alerts.length, 0);
  }
});
test("獵豹短距離加速消耗體力，緊急分流後完成當前步再離開追逐", () => {
  const w = park();
  run(w, 29);
  const a = w.animals[0],
    e = a.energy;
  tick(w);
  assert.equal(effort(a), 1.86);
  assert.ok(e - a.energy > 0.39);
  assert.equal(divert(w), "");
  const r = reload(w);
  run(r, 30);
  assert.notEqual(r.animals[0].action, "追逐");
  assert.equal(effort(r.animals[0]), 1);
  assert.equal(r.mixing!.rescues, 1);
});
test("三格缺口整批計費，資金不足不動原園，復原及重做保留警報", () => {
  const w = park();
  for (const p of [97, 127]) assert.equal(edit(w, p, "拆除"), "");
  run(w, 10);
  const poor = structuredClone(w);
  poor.cash = 134;
  const snapshot = structuredClone(poor);
  assert.match(partition(poor).error, /135/);
  assert.deepEqual(poor, snapshot);
  const q = partition(w);
  assert.deepEqual(q.cells, [97, 112, 127]);
  const next = q.world!;
  assert.equal(next.spent, w.spent + 135);
  const history = new BuildHistory();
  history.record(w, JSON.stringify(w), next);
  const undo = history.step(next, "undo")!;
  assert.deepEqual(undo, w);
  assert.deepEqual(history.step(undo, "redo"), next);
  assert.deepEqual(reload(next), next);
});
test("單側缺水、缺食臺或配送中斷不建，修復後可施工", () => {
  for (const [p, t] of [
    [124, "池塘"],
    [85, "食臺"],
    [70, "工作門"],
  ] as const) {
    const w = park();
    assert.equal(edit(w, p, "拆除"), "");
    if (p === 70) assert.equal(edit(w, p, "圍欄"), "");
    assert.match(partition(w).error, /補給/);
    assert.equal(edit(w, p, t), "");
    assert.ok(partition(w).world);
  }
});
test("跨格中不封住目的地，已建園無法二次套用", () => {
  const w = park();
  assert.ok(boundaryPark(w, "雪豹").error);
  run(w, 42);
  const a = w.animals[0];
  assert.ok(a.t > 0);
  assert.equal(a.path[0], 112);
  const q = partition(w);
  assert.ok(!q.cells?.includes(112));
  if (q.world) assert.deepEqual(reload(q.world), q.world);
});
test("草食混養不把小型角龍當獵食者", () => {
  const w = fresh();
  assert.equal(setMixing(w, "草食共棲"), "");
  assert.equal(edit(w, 110, "梅花鹿"), "");
  assert.equal(edit(w, 114, "原角龍"), "");
  const [a] = w.animals;
  assert.ok(!assess(w, a).issues.some((s) => s.includes("獵食者")));
});
