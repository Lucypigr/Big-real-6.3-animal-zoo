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

import {
  apron,
  deliveryPath,
  receivingEdges,
  hire,
  supply,
} from "../src/world.ts";
import { door } from "../src/expansion.ts";
import { pathTo } from "../src/courier.ts";

test("四向雙格後場跨區收貨，遊客無法穿過後門，封路或坡差過大時保留店面收貨", () => {
  for (const turn of [0, 1, 2, 3]) {
    const w = expandPark(expandPark(fresh()));
    const p = at(29, 14),
      front = door(p, turn),
      reverse = (turn + 2) % 4;
    for (let i = 8; i <= x(front); i++) assert.ok(!edit(w, at(i, 0), "步道"));
    const offset = turn === 2 ? 2 : 0;
    for (let j = 1; j <= z(front); j++)
      assert.ok(!edit(w, at(x(front) + offset, j), "步道"));
    for (let i = 0; i < offset; i++) {
      assert.ok(!edit(w, at(x(front) + i + 1, 0), "步道"));
      assert.ok(!edit(w, at(x(front) + i, z(front)), "步道"));
    }
    const site = planLot(
      w,
      p,
      (["茶屋", "驛站", "禮品店", "茶屋"] as const)[turn],
      turn,
      true,
    );
    assert.ok(site.world, site.error);
    const park = site.world,
      wing = door(p, reverse),
      bay = door(wing, reverse);
    assert.equal(apron(park, p), bay);
    assert.ok(!edit(park, bay, "員工道"));
    assert.equal(deliveryPath(park, gate, p)?.at(-1), bay);
    assert.equal(pathTo(park, gate, p)?.at(-1), bay);
    assert.deepEqual(links(park, p), [front]);
    assert.deepEqual(links(park, wing), []);
    assert.equal(
      route(park, gate, false, (n) => n === bay),
      null,
    );
    assert.equal(
      deliveryPath(park, gate, p, new Map([[bay, 1]]))?.at(-1),
      front,
    );
    const isolated = load(park);
    for (const n of near(bay, isolated))
      if (n !== wing) assert.ok(!edit(isolated, n, "圍欄"));
    assert.equal(deliveryPath(isolated, gate, p)?.at(-1), front);
    park.land[bay].h = 2;
    assert.ok(!receivingEdges(park, p).includes(bay));
  }
});
test("茶屋正門緊靠入口，補給員繞至後場，卸貨中存讀只入帳一次", () => {
  let w = planLot(fresh(), 22, "茶屋", 0, true).world!;
  assert.deepEqual(deliveryPath(w, gate, 22), []);
  assert.ok(!edit(w, 52, "員工道"));
  hire(w, true);
  assert.equal(supply(w, 22), "");
  for (let n = 0; n < 200 && !w.keeper!.work; n++) tick(w);
  assert.ok(w.keeper!.work);
  assert.equal(w.keeper!.p, 52);
  w = load(w);
  for (let n = 0; n < 150; n++) tick(w);
  assert.equal(w.keeper!.delivered, 1);
  assert.equal(w.land[22].stock, 20);
  assert.equal(w.keeper!.p, gate);
});
