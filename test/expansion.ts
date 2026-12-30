import test from "node:test";
import assert from "node:assert/strict";
import { tileAt as at, x, z, near, width } from "../src/board.ts";
import { expandPark, largePark, planLot, roadside } from "../src/expansion.ts";
import {
  edit,
  gate,
  links,
  route,
  demo,
  tick,
  fresh,
  type World,
} from "../src/world.ts";
import { BuildHistory, quote, trace, turn } from "../src/plots.ts";
import { decode } from "../src/archive.ts";
import { brushCells } from "../src/brush.ts";
import { estimateRoad } from "../src/roads.ts";
import { terrain } from "../src/terrain.ts";
import { naturalTree } from "../src/woodland.ts";
const load = (world: World) =>
  decode(JSON.stringify({ date: new Date().toISOString(), world })).world;
test("擴地不重編舊檔或重排植被，撤銷重做不共用導航快取", () => {
  const original = demo(),
    before = JSON.stringify(original),
    history = new BuildHistory();
  const w = expandPark(load(original)),
    big = expandPark(w);
  history.record(original, before, w);
  const restored = history.step(w, "undo")!;
  assert.deepEqual(restored, original);
  assert.deepEqual(history.step(restored, "redo"), w);
  assert.equal(JSON.stringify(original), before);
  assert.deepEqual(big.land.slice(0, 225), original.land);
  for (let i = 0; i < 225; i++)
    assert.deepEqual(naturalTree(original, i), naturalTree(big, i));
  for (const world of [original, w, big]) {
    for (let p = 0; p < world.land.length; p++) {
      assert.equal(at(x(p), z(p)), p);
      const n = width(world);
      assert.equal(
        near(p, world).length,
        4 -
          Number([0, n - 1].includes(x(p))) -
          Number([0, n - 1].includes(z(p))),
      );
      for (const q of near(p, world)) assert(near(q, world).includes(p));
    }
    assert.deepEqual(load(world), world);
  }
  assert.throws(() => expandPark(big));
  big.land.pop();
  assert.throws(() => load(big));
});
test("兩道接縫的道路、起伏地形與棲地可按座標穿越", () => {
  const w = expandPark(expandPark(fresh()));
  const plan = estimateRoad(w, {
    points: [gate, at(43, 0)],
    mode: "沿線",
    width: 1,
    tool: "步道",
  });
  assert.ok(plan.world, [...plan.errors.values()].join(" "));
  assert.equal(
    route(plan.world, gate, false, (p) => p === at(43, 0))!.length,
    36,
  );
  assert.equal(route(w, at(14, 14), true, (p) => p === at(30, 30))!.length, 32);
  assert.deepEqual(
    brushCells(at(13, 15), at(16, 15), "連線"),
    [13, 14, 15, 16].map((i) => at(i, 15)),
  );
  assert.ok(!edit(w, at(15, 15), "升高"));
  assert.ok(!edit(w, at(30, 30), "池塘"));
  for (const g of Object.values(terrain(w.land)))
    assert.ok(g.positions.every(Number.isFinite));
  assert.deepEqual(load(plan.world), plan.world);
});
test("單一入口、後場封鎖、跨區旋轉藍圖與拆除", () => {
  const w = expandPark(fresh());
  for (let i = 8; i < 19; i++) assert.ok(!edit(w, at(i, 0), "步道"));
  const site = at(14, 1),
    rear = at(14, 2);
  assert.match(planLot(w, site, "茶屋", 1, true).error, /步道/);
  const built = planLot(w, site, "茶屋", 0, true).world!;
  assert.deepEqual(links(built, site), [14]);
  assert.deepEqual(links(built, rear), []);
  assert.ok(edit(built, 14, "拆除"));
  assert.ok(edit(built, rear, "池塘"));
  assert.throws(() => trace(built, site, site, "半間", "園長"));
  const drawing = trace(built, site, rear, "茶園", "園長");
  const moved = quote(built, drawing, at(16, 1));
  assert.ok(moved.world, moved.error);
  assert.equal(moved.world.land[at(16, 2)].wingOf, at(16, 1));
  assert.equal(turn(drawing).plots[0].entry, 1);
  const copy = load(moved.world);
  delete copy.land[rear].wingOf;
  assert.throws(() => load(copy));
  assert.ok(!edit(built, site, "拆除"));
  assert.equal(built.land[rear].wingOf, undefined);
  assert.deepEqual(load(built), built);
});
test("雙谷大園實際消費、雙側排隊、後勤、接駁與中途存讀", () => {
  let w = largePark(),
    peak = 0,
    waiting = 0,
    stock = 10,
    refilled = false;
  for (let i = 0; i < 3600; i++) {
    tick(w);
    peak = Math.max(peak, w.guests.length);
    const tea = w.land[at(21, 3)];
    if (tea.stock > stock) refilled = true;
    stock = tea.stock;
    waiting = Math.max(waiting, tea.queue.length);
    if (i === 1400) w = load(w);
  }
  assert.ok(peak > 10 && waiting > 0 && refilled);
  assert.ok(w.retail!.income > 0 && w.transport!.income > 0 && w.sales > 0);
  assert.ok(w.animals.every((a) => a.health > 90));
  assert.deepEqual(load(expandPark(w)).animals, w.animals);
  console.log({
    peak,
    waiting,
    refilled,
    transport: w.transport!.income,
    retail: w.retail!.income,
    sales: w.sales,
  });
});
test("營運快捷建店與建造入口使用相同的臨路條件", () => {
  const w = fresh();
  assert.ok(roadside(w, 45, "驛站"));
  assert.equal(roadside(w, gate - 1, "茶屋"), "");
  assert.deepEqual(links(w, gate - 1), [gate]);
  assert.ok(!edit(w, gate - 1, "拆除"));
  assert.equal(load(w).land[gate - 1].front, undefined);
});
import { assign, rectangle } from "../src/workzones.ts";
import { recruit, request } from "../src/vet.ts";
test("擴建區的獸醫巡診範圍由目前個體所在格決定", () => {
  const w = largePark();
  recruit(w);
  assert.equal(assign(w, "獸醫", [rectangle(at(18, 5), at(25, 12))]), "");
  const next = load(expandPark(w));
  assert.match(request(next, next.animals[0].id), /超出工作區/);
  const fox = next.animals.find((a) => a.species === "赤狐")!;
  assert.equal(request(next, fox.id), "");
  assert.deepEqual(load(next).vet!.orders, [fox.id]);
});
