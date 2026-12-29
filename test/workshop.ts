import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { demo, edit, fresh, tick, toolCost, type World } from "../src/world.ts";
import {
  align,
  bill,
  decodeHouse,
  planHouse,
  rotateHouse,
  sample,
  type House,
} from "../src/workshop.ts";
import { trace, turn, quote, decodeDrawing } from "../src/plots.ts";
import { openLedger, statement } from "../src/finance.ts";
import { upgrade, breaker, supplied } from "../src/utilities.ts";
import { counterPose } from "../src/attention.ts";

function load(w: World) {
  return decode(JSON.stringify({ world: w, date: "2026-12-29" })).world;
}
function lane() {
  const w = fresh();
  assert.equal(edit(w, 22, "步道"), "");
  return w;
}
function commit(w: World, p: number, h = sample, remove = false) {
  const result = planHouse(w, p, h, remove);
  assert.ok(result.world, result.error);
  return load(result.world);
}

test("preview is atomic; disconnected site, slope, rear obstruction and over-budget edits fail", () => {
  const w = lane(),
    old = structuredClone(w);
  assert.ok(planHouse(w, 67, sample).error);
  assert.ok(planHouse(w, 22, sample).error);
  const q = planHouse(w, 37, sample);
  assert.equal(q.cost, 280 + bill(sample).cost);
  assert.deepEqual(w, old);
  const built = q.world!;
  for (const t of ["步道", "茶屋", "觀景臺", "驛站"] as const)
    assert.ok(edit(built, 52, t));
  assert.ok(edit(built, 22, "拆除"));
  assert.equal(edit(built, 38, "步道"), "");
  assert.ok(planHouse(built, 37, rotateHouse(sample)).error);
  assert.deepEqual(load(built), built);
  w.cash = q.cost! - 1;
  assert.ok(planHouse(w, 37, sample).error);
  assert.equal(w.land[37].type, "草地");
  w.cash = 6000;
  edit(w, 37, "升高");
  edit(w, 37, "升高");
  assert.ok(planHouse(w, 37, sample).error);
});

test("rotation, snapping, materials, salvage, ledger and repeat removal", () => {
  const w = lane();
  openLedger(w);
  const design = align(w, 23, sample);
  assert.equal(design.turn, 1);
  const built = commit(w, 23, design);
  const remodel: House = {
    ...design,
    左牆: "敞開",
    門廊: "側推門",
    柱組: "束柱",
    飾面: "赤陶",
  };
  const d = bill(remodel, design);
  const renovated = commit(built, 23, remodel);
  assert.equal(renovated.cash, built.cash - d.cost + d.refund);
  assert.equal(renovated.land[23].stock, built.land[23].stock);
  assert.ok(planHouse(renovated, 23, remodel).error);
  const end = commit(renovated, 23, remodel, true);
  assert.equal(end.land[23].house, undefined);
  assert.equal(end.salvage, d.refund + bill(undefined, remodel).refund);
  assert.equal(
    end.cash,
    renovated.cash - toolCost("拆除") + bill(undefined, remodel).refund,
  );
  assert.ok(planHouse(end, 23, remodel, true).error);
  const s = statement(end)!;
  assert.equal(s.delta("salvage"), end.salvage);
  assert.equal(s.delta("construction"), end.spent - w.spent);
  assert.equal(s.closing, end.cash);
  assert.ok(end.cash < w.cash);
});

test("exchange has no inventory, prices, code or unknown variants", () => {
  const raw = JSON.stringify(sample);
  assert.deepEqual(decodeHouse(raw), sample);
  for (const h of [
    { ...sample, version: 2 },
    { ...sample, turn: 4 },
    { ...sample, 左牆: "constructor" },
    { ...sample, cost: 0 },
    { ...sample, stock: 30 },
    null,
    [],
  ])
    assert.throws(() => decodeHouse(JSON.stringify(h)));
  assert.throws(() => decodeHouse(raw + " ".repeat(2048)));
  const w = commit(lane(), 37);
  for (const mutate of [
    (a: World) => (a.land[37].type = "步道"),
    (a: World) => (a.land[37].house!.turn = 2),
    (a: World) => (a.salvage = -1),
    (a: World) => (a.land[37].house!.turn = 5),
  ]) {
    const copy = structuredClone(w);
    mutate(copy);
    assert.throws(() => load(copy));
  }
});

test("rectangular blueprint rotates geometry and includes the actual kit quote", () => {
  const w = commit(lane(), 37);
  const source = trace(w, 22, 37, "小茶館", "園長");
  const d = decodeDrawing(JSON.stringify(source));
  const rotated = turn(d);
  const second = fresh();
  const q = quote(second, rotated, 22);
  assert.equal(q.cost, w.spent);
  assert.deepEqual(q.world?.land[23].house, rotateHouse(sample));
  assert.equal(load(q.world!).cash, w.cash);
  assert.deepEqual(turn(turn(turn(rotated))), source);
  const shop = d.plots.find((p) => p.house)!;
  shop.type = "步道";
  assert.throws(() => decodeDrawing(JSON.stringify(d)));
});

test("active tea customers block alteration, then consume inventory and pay, keeper restocks", () => {
  const w = commit(demo(), 50),
    cell = w.land[50];
  let queued = false;
  for (let i = 0; i < 800; i++) {
    tick(w);
    if (!queued && cell.queue.length) {
      queued = true;
      assert.ok(planHouse(w, 50, { ...sample, 飾面: "原木" }).error);
      assert.ok(planHouse(w, 50, sample, true).error);
      load(w);
    }
  }
  assert.ok(queued && cell.cups! > 10);
  assert.equal(w.sales, cell.cups! * 12);
  assert.ok(w.keeper!.delivered > 0);
  assert.equal(load(w).sales, w.sales);
});

test("counter orientation is respected by real visitor approach, queue and handoff", () => {
  const w = demo();
  assert.equal(edit(w, 49, "拆除"), "");
  const a = commit(w, 50, { ...sample, turn: 3 });
  const c = a.land[50];
  for (let i = 0; i < 800 && c.service < 12; i++) tick(a);
  assert.ok(c.queue.length);
  const g = a.guests.find((g) => g.id === c.queue[0])!;
  assert.equal(counterPose(a, g, 0, 0).yaw, (3 * Math.PI) / 2);
  load(a);
});

test("utilities preview warns, missing supply blocks sales, reclosing breaker restores trade", () => {
  const w = demo();
  assert.equal(upgrade(w, 0), "");
  assert.equal(breaker(w), "");
  const q = planHouse(w, 50, sample),
    a = q.world!;
  assert.ok(q.issue);
  assert.equal(supplied(a, 50), false);
  for (let i = 0; i < 200; i++) tick(a);
  assert.equal(a.sales, 0);
  assert.equal(breaker(a), "");
  assert.equal(supplied(a, 50), true);
  for (let i = 0; i < 400; i++) tick(a);
  assert.ok(load(a).sales > 0);
});

test("keeper arrives around a closed back wall and may unload at an open bay", async () => {
  const { deliveryPath } = await import("../src/world.ts");
  const enclosed = commit(lane(), 37);
  assert.ok(deliveryPath(enclosed, 52, 37)!.length > 0);
  const open = commit(enclosed, 37, { ...sample, 後牆: "敞開" });
  assert.deepEqual(deliveryPath(open, 52, 37), []);
});
