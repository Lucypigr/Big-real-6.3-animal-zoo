import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { estimateRoad, type Road } from "../src/roads.ts";
import {
  gate,
  route,
  fresh,
  edit,
  links,
  tick,
  type World,
  supply,
  deliveryPath,
  hire,
} from "../src/world.ts";
import { BuildHistory } from "../src/plots.ts";
import { center, grade, step, terrain, soil } from "../src/terrain.ts";
import { openLedger } from "../src/finance.ts";
import { layLine, operate } from "../src/transport.ts";
const load = (w: World) =>
  decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
const path = (points: number[], change: Partial<Road> = {}): Road => ({
  points,
  mode: "沿線",
  width: 1,
  tool: "步道",
  ...change,
});
const pen = path([98, 162], { mode: "矩形", tool: "圍欄", door: 128 });
function build(w: World, b: Road) {
  const before = structuredClone(w),
    q = estimateRoad(w, b);
  assert.deepEqual(w, before);
  assert.ok(q.world, JSON.stringify([...q.errors]));
  assert.equal(q.world.cash, w.cash - q.price);
  assert.deepEqual(load(q.world), q.world);
  return q.world;
}
test("multi-waypoint crossing, width and repeated cells cost once and undo in one step", () => {
  const w = fresh();
  openLedger(w);
  const wide = path([gate, 127], { width: 3 });
  const a = build(w, wide);
  assert.equal(a.finance!.totals.construction, 26 * 20);
  const b = build(a, path([127, 131, 131, 127, 123]));
  assert.equal(b.spent - a.spent, 6 * 20);
  assert.ok(route(b, gate, false, (p) => p === 131));
  const h = new BuildHistory();
  h.record(w, JSON.stringify(w), a);
  h.record(a, JSON.stringify(a), b);
  const previous = h.step(b, "undo")!;
  assert.deepEqual(previous, a);
  const again = h.step(previous, "redo")!;
  assert.deepEqual(again, b);
  tick(again);
  assert.equal(h.step(again, "undo"), undefined);
});
test("isolated path, insufficient funds, invalid points and missing shoulders never write", () => {
  const w = fresh();
  w.cash = 130;
  const before = structuredClone(w);
  for (const b of [
    path([82, 127]),
    path([gate, 127]),
    path([gate, -1]),
    path([1, 1]),
    path([gate, 22], { mode: "矩形" }),
    path([gate, 8], { width: 3 }),
    path([1, 2], { door: 1 }),
  ]) {
    const r = estimateRoad(w, b);
    assert.ok(r.errors.size);
    assert.equal(r.world, undefined);
    assert.deepEqual(w, before);
  }
});
test("fixed bends, connected path around a tree, and live shuttle crossing remain distinct", () => {
  const w = fresh();
  edit(w, 52, "林木");
  const direct = estimateRoad(w, path([gate, 97]));
  assert.ok(direct.errors.has(52));
  assert.equal(direct.world, undefined);
  const a = build(w, path([gate, 97], { mode: "避障" }));
  assert.equal(a.land[52].type, "林木");
  assert.equal(route(a, gate, false, (p) => p === 97)!.length, 8);
  const left = build(w, path([gate, 95], { mode: "先橫" }));
  assert.equal(left.land[6].type, "步道");
  assert.ok(estimateRoad(w, path([gate, 95], { mode: "先直" })).errors.has(52));
  const b = build(fresh(), path([gate, 127]));
  assert.equal(layLine(b, 22, 127), "");
  assert.equal(operate(b), "");
  const c = build(b, path([95, 99]));
  assert.equal(c.spent - b.spent, 80);
  assert.deepEqual(c.transport, b.transport);
});
test("one-step road transfers feet over the shared paved slope, cliffs rejected", () => {
  const w = fresh();
  edit(w, 37, "升高");
  const b = path([gate, 82]);
  const a = build(w, b);
  assert.equal(estimateRoad(w, b).slopes, 2);
  assert.ok(grade(a.land, 22, 37));
  const mid = center(1) + 1.5;
  assert.equal(soil(a.land, 0, mid), step / 2);
  assert.ok(soil(a.land, 0, mid - 0.1) < soil(a.land, 0, mid + 0.1));
  const mesh = terrain(a.land).path;
  assert.equal(mesh.cells.length * 6, mesh.indices.length);
  assert.ok(mesh.positions.some((v, i) => i % 3 === 1 && v === step / 2));
  edit(w, 37, "升高");
  assert.equal(estimateRoad(w, b).world, undefined);
  assert.ok(!links(w, 22).includes(37));
});
test("fence prevents guest and animal shortcuts, gate restores staff delivery", () => {
  const w = build(fresh(), path([gate, 127]));
  assert.equal(edit(w, 145, "食臺"), "");
  assert.equal(estimateRoad(w, { ...pen, door: undefined }).world, undefined);
  assert.equal(estimateRoad(w, { ...pen, door: 98 }).world, undefined);
  const a = build(w, pen);
  assert.equal(a.land[128].type, "工作門");
  assert.equal(a.spent - w.spent, 16 * 45);
  assert.equal(
    route(a, 129, true, (p) => p === 97),
    null,
  );
  assert.equal(
    route(a, gate, false, (p) => p === 129),
    null,
  );
  assert.ok(deliveryPath(a, gate, 145)?.includes(128));
  hire(a, true);
  assert.equal(supply(a, 145), "");
  let passed = false;
  for (let i = 0; i < 570; i++) {
    tick(a);
    if (a.keeper?.p === 128) passed = true;
  }
  assert.ok(passed);
  assert.equal(a.land[145].stock, 20);
  load(a);
});
test("real guests walk to a deck over the new sloped road and leave via the entrance", () => {
  const w = fresh();
  assert.equal(edit(w, 52, "升高"), "");
  const a = build(build(w, path([gate, 127])), pen);
  assert.equal(edit(a, 142, "觀景臺"), "");
  assert.equal(edit(a, 145, "食臺"), "");
  assert.equal(edit(a, 129, "池塘"), "");
  assert.equal(edit(a, 144, "異齒龍"), "");
  a.open = true;
  const visited = new Set<number>();
  for (let i = 0; i < 520; i++) {
    if (i === 50) a.open = false;
    tick(a);
    for (const g of a.guests) visited.add(g.p);
  }
  for (const tile of [22, 37, 52, 67, 82, 97, 112, 127, 142])
    assert.ok(visited.has(tile));
  assert.ok(a.tickets > 0 && a.views > 0);
  assert.equal(a.guests.length, 0);
  load(a);
});
test("an enclosure cannot sever a resident's drinking point or consume reserved habitat", () => {
  const w = fresh();
  edit(w, 112, "池塘");
  edit(w, 129, "異齒龍");
  const before = structuredClone(w);
  const invalid = estimateRoad(w, pen);
  assert.match([...invalid.errors.values()].join(), /飲水/);
  assert.ok(
    estimateRoad(w, path([129, 132], { tool: "圍欄" })).errors.has(129),
  );
  assert.deepEqual(w, before);
});

test("連續曲線支援寬路、員工道與圍欄，重疊不多扣，控制點不當成必經格", () => {
  const w = fresh();
  const b = path([gate, 64, 127, 160, 145], { mode: "曲線" });
  const q = estimateRoad(w, b);
  assert.ok(q.world);
  assert.equal(q.price, (new Set(q.cells).size - 1) * 20);
  assert.ok(!q.cells.includes(64));
  assert.ok(route(q.world, gate, false, (p) => p === 145));
  assert.deepEqual(load(q.world), q.world);
  assert.ok(build(w, { ...b, width: 3 }).spent > q.price);
  const staff = build(w, { ...b, tool: "員工道" });
  assert.equal(staff.land[145].type, "員工道");
  assert.ok(!route(staff, gate, false, (p) => p === 145));
  assert.equal(
    build(w, path([79, 158, 85], { mode: "曲線", tool: "圍欄" })).spent,
    13 * 45,
  );
  assert.ok(estimateRoad(w, path([gate, 127], { mode: "曲線" })).errors.size);
  assert.equal(edit(w, 81, "林木"), "");
  const snap = structuredClone(w);
  assert.ok(estimateRoad(w, b).errors.has(81));
  assert.deepEqual(w, snap);
});
