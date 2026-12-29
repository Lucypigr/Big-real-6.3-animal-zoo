import assert from "node:assert/strict";
import { test } from "node:test";
import { decode } from "../src/archive.ts";
import {
  brushCells,
  quoteBrush,
  shiftBrush,
  type Brush,
  type Stroke,
} from "../src/brush.ts";
import {
  edit,
  fresh,
  gate,
  hire,
  links,
  near,
  route,
  supply,
  tick,
  type World,
} from "../src/world.ts";
import { openLedger, statement } from "../src/finance.ts";
import { BuildHistory, trace, quote } from "../src/plots.ts";
import { network, upgrade } from "../src/utilities.ts";

const load = (w: World) =>
  decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
const stroke = (stroke: Stroke, a = 82, b = 114, level = 0): Brush => ({
  a,
  b,
  shape: "矩形",
  stroke,
  level,
});
function apply(w: World, b: Brush) {
  const before = structuredClone(w),
    plan = quoteBrush(w, b);
  assert.deepEqual(w, before);
  assert.ok(plan.world, [...plan.errors.values()].join(" "));
  assert.equal(w.cash - plan.world.cash, plan.price);
  assert.deepEqual(load(plan.world), plan.world);
  return plan.world;
}
test("two points define connected, bounded and direction-stable footprints", () => {
  assert.deepEqual(
    brushCells(82, 114, "矩形"),
    [82, 83, 84, 97, 98, 99, 112, 113, 114],
  );
  assert.deepEqual(brushCells(0, 1, "圓形"), [0, 1, 15]);
  assert.deepEqual(brushCells(224, 223, "圓形"), [209, 223, 224]);
  assert.equal(brushCells(112, 114, "圓形").length, 13);
  for (const b of [0, 224, 109, 212, 112, 119]) {
    const path = brushCells(112, b, "連線");
    assert.deepEqual([...path].reverse(), brushCells(b, 112, "連線"));
    assert.equal(new Set(path).size, path.length);
    for (let i = 1; i < path.length; i++)
      assert.ok(near(path[i - 1]).includes(path[i]));
  }
  assert.deepEqual(brushCells(-1, 112, "矩形"), []);
  assert.equal(shiftBrush(stroke("壓低", 13, 14), 1, 0), undefined);
  assert.deepEqual(shiftBrush(stroke("抬升"), 1, -1), stroke("抬升", 68, 100));
});

test("grading updates navigation and charges the exact number of height steps", () => {
  const w = fresh();
  openLedger(w);
  const raised = apply(w, stroke("抬升"));
  assert.equal(raised.spent, 90);
  assert.ok(links(raised, 82).includes(81));
  const plan = quoteBrush(raised, stroke("抬升"));
  assert.equal(plan.steep, 12);
  assert.ok(!links(plan.world!, 82).includes(81));
  assert.ok(links(raised, 82).includes(81));
  const hill = apply(plan.world!, stroke("壓低", 82, 83));
  const level = apply(hill, stroke("平整", 82, 114, 1));
  assert.equal(level.spent - hill.spent, 70);
  assert.ok(links(level, 82).includes(81));
  const statementNow = statement(level)!;
  assert.equal(statementNow.delta("construction"), 270);
  assert.equal(statementNow.closing, level.cash);
  assert.equal(quoteBrush(level, stroke("平整", 82, 114, 1)).world, undefined);
});

test("softening compares the original neighbours, not previously edited cells", () => {
  const w = apply(fresh(), stroke("平整", 98, 98, 3));
  const soft = apply(w, stroke("柔化"));
  assert.equal(soft.land[98].h, 2);
  for (const n of near(98)) assert.equal(soft.land[n].h, 1);
  assert.equal(soft.spent - w.spent, 50);
  assert.deepEqual(apply(w, stroke("柔化", 114, 82)), soft);
  assert.equal(quoteBrush(w, stroke("抬升")).world, undefined);
});

test("a single invalid, busy or protected site rejects the entire transaction", () => {
  const w = fresh();
  assert.ok(quoteBrush(w, stroke("抬升", gate, gate + 1)).errors.has(gate));
  edit(w, 114, "步道");
  const before = structuredClone(w);
  assert.equal(quoteBrush(w, stroke("植林")).world, undefined);
  assert.deepEqual(before, w);
  const occupied = fresh();
  assert.equal(edit(occupied, 114, "赤狐"), "");
  const saved = structuredClone(occupied);
  const busy = quoteBrush(occupied, stroke("蓄水"));
  assert.equal(busy.world, undefined);
  assert.ok(busy.errors.has(114));
  assert.deepEqual(occupied, saved);
  const poor = fresh();
  poor.cash = 719;
  assert.equal(quoteBrush(poor, stroke("蓄水")).world, undefined);
  assert.equal(poor.spent, 0);
});

test("shore and food access, keeper delivery and existing path connectivity survive blocked proposals", () => {
  const w = fresh();
  edit(w, 66, "赤狐");
  edit(w, 68, "食臺");
  edit(w, 81, "池塘");
  const blocked = quoteBrush(w, stroke("植林", 22, 217));
  assert.match([...blocked.errors.values()][0], /食臺/);
  assert.ok(route(w, 66, true, (p) => p === 68));
  const staff = fresh();
  edit(staff, 112, "食臺");
  hire(staff, true);
  supply(staff, 112);
  tick(staff);
  const prior = structuredClone(staff);
  const closed = quoteBrush(staff, stroke("植林", 90, 104));
  assert.match([...closed.errors.values()][0], /補給中斷/);
  assert.equal(closed.world, undefined);
  assert.deepEqual(staff, prior);
});

test("same-level lake brush preserves existing ponds, quotes new earthwork and identifies the real pump fault", () => {
  const w = fresh();
  upgrade(w, 0);
  const patch = apply(w, stroke("蓄水", 98, 98, -1));
  const line = quoteBrush(patch, stroke("蓄水", 82, 114, -1));
  assert.equal(line.price, 720);
  assert.equal(line.earth, 80);
  assert.equal(line.world!.land[98].h, -1);
  assert.equal(network(line.world!)?.byCell.get(98)?.cells.length, 9);
  assert.ok(line.warnings.length > 0);
  assert.ok(quoteBrush(patch, stroke("蓄水")).errors.has(98));
  load(line.world!);
});

test("planting, removal, one-step undo/redo and rectangular layout exchange", () => {
  const w = fresh();
  const grove = apply(w, stroke("疏植"));
  assert.equal(grove.spent, 275);
  const dense = apply(grove, stroke("植林"));
  assert.equal(dense.spent - grove.spent, 220);
  const blueprint = trace(dense, 82, 114, "林間", "園長");
  const copy = quote(fresh(), blueprint, 82);
  assert.deepEqual(copy.world, dense);
  const cleared = apply(dense, stroke("移樹"));
  assert.equal(cleared.spent - dense.spent, 90);
  const h = new BuildHistory();
  h.record(dense, JSON.stringify(dense), cleared);
  const undone = h.step(cleared, "undo")!;
  assert.deepEqual(undone, dense);
  const redone = h.step(undone, "redo")!;
  assert.deepEqual(redone, cleared);
  tick(redone);
  assert.equal(h.step(redone, "undo"), undefined);
});
