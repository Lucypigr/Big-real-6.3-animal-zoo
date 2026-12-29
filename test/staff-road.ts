import { test } from "node:test";
import assert from "node:assert/strict";
import {
  gate,
  fresh,
  demo,
  edit,
  tick,
  links,
  route,
  deliveryPath,
  type World,
} from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { crewRoute, crewBenefit } from "../src/staffRoad.ts";
import { estimateRoad, type Road } from "../src/roads.ts";
import { decodeDrawing, quote, trace } from "../src/plots.ts";
import { recruit, dispatch } from "../src/personnel.ts";
import { enableCleaning, recruitCleaner } from "../src/cleaning.ts";
import { startWatch } from "../src/safety.ts";
import { layLine } from "../src/transport.ts";
import { vetWay } from "../src/vet.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const plan: Road = {
  points: [gate, 35],
  tool: "員工道",
  mode: "先橫",
  width: 1,
};
function garden() {
  const w = demo();
  for (const i of [8, 9, 24, 39, 38]) assert.equal(edit(w, i, "步道"), "");
  assert.equal(edit(w, 22, "拆除"), "");
  return estimateRoad(w, plan).world!;
}
function advance(w: World, until: () => boolean) {
  for (let i = 0; i < 1600 && !until(); i++) {
    const before = w.cleaning?.staff?.p ?? gate;
    tick(w);
    const after = w.cleaning?.staff?.p ?? gate;
    if (before !== after) assert.ok(links(w, before).includes(after));
    for (const g of w.guests)
      assert.ok(
        [g.p, g.goal, ...g.path].every((p) => w.land[p].type !== "員工道"),
      );
  }
  assert.ok(until());
}
test("員工道每格 $30，遊客繞行，車站與動物不可進入，補給獸醫可用", () => {
  const w = garden();
  assert.deepEqual(
    crewRoute(w, gate, (p) => p === 50),
    [6, 5, 20, 35, 50],
  );
  assert.equal(route(w, gate, false, (p) => p === 50)!.length, 9);
  assert.match(crewBenefit(w), /少走 4 格/);
  assert.equal(
    route(w, gate, false, (p) => p === 35),
    null,
  );
  assert.equal(vetWay("員工道"), true);
  assert.ok(deliveryPath(w, gate, 50)!.includes(6));
  assert.ok(layLine(w, 6, 35));
  assert.ok(edit(w, 5, "赤狐"));
  assert.deepEqual(load(w), w);
});
test("隔離員工道、資金不足、陡坡不施工，藍圖重放須接回入口", () => {
  const w = fresh();
  const snap = structuredClone(w);
  const q = estimateRoad(w, plan);
  assert.equal(q.price, 120);
  assert.equal(q.world!.cash, w.cash - 120);
  assert.deepEqual(w, snap);
  assert.ok(!estimateRoad(w, { ...plan, points: [61, 64] }).world);
  assert.ok(!estimateRoad({ ...w, cash: 119 }, plan).world);
  const d = decodeDrawing(
    JSON.stringify(trace(q.world!, 5, 36, "物流", "園務")),
  );
  assert.ok(quote(w, d, 5).world);
  assert.ok(quote(w, d, 30).error);
  edit(w, 20, "升高");
  edit(w, 20, "升高");
  assert.ok(!estimateRoad(w, plan).world);
});
test("清潔員沿員工捷徑拿取真實廢料，拒絕在途拆除，存讀返程後可改道", () => {
  let w = garden();
  enableCleaning(w);
  recruitCleaner(w);
  advance(w, () => w.cleaning!.staff!.p === 20);
  const before = structuredClone(w);
  assert.match(edit(w, 35, "拆除"), /清潔員/);
  assert.deepEqual(w, before);
  const bad = structuredClone(w);
  bad.guests[0].p = 5;
  assert.throws(() => load(bad));
  w = load(w);
  advance(w, () => w.cleaning!.staff!.loose > 0);
  assert.equal(w.cleaning!.staff!.p, 50);
  assert.deepEqual(w.cleaning!.staff!.path, [35, 20, 5, 6, gate]);
  advance(w, () => !!w.cleaning!.trips);
  assert.ok(w.cleaning!.disposed > 0);
  assert.equal(edit(w, 20, "拆除"), "");
  assert.equal(crewRoute(w, gate, (p) => p === 50)!.length, 9);
  assert.equal(edit(w, 20, "員工道"), "");
  assert.equal(crewRoute(load(w), gate, (p) => p === 50)!.length, 5);
});
test("維護員與保全共用後勤捷徑，維護員到現場才消耗零件", () => {
  let w = garden();
  recruit(w);
  startWatch(w);
  advance(w, () => w.time === 200);
  assert.ok(w.watch!.officer.path.includes(6));
  advance(w, () => !!w.personnel!.wear[50]);
  assert.equal(dispatch(w, 50), "");
  advance(w, () => w.personnel!.staff.p === 5);
  assert.match(edit(w, 20, "拆除"), /維護員/);
  w = load(w);
  advance(w, () => w.personnel!.staff.work === 19);
  assert.equal(w.personnel!.staff.p, 35);
  assert.equal(w.personnel!.stock, 3);
  tick(w);
  assert.equal(w.personnel!.stock, 2);
  assert.equal(w.personnel!.repairs, 1);
  assert.equal(load(w).personnel!.wear[50], undefined);
});
