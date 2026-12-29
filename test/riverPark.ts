import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, edit, tick, deliveryPath, gate } from "../src/world.ts";
import { riverPark } from "../src/riverPark.ts";
import { BuildHistory } from "../src/plots.ts";
import { decode } from "../src/archive.ts";
import { assess } from "../src/welfare.ts";
test("雙岸羚谷的報價、餘額與真實橋面動線，無管理不啟用班表", () => {
  const w = fresh();
  const before = structuredClone(w);
  const basic = riverPark(w, false),
    plus = riverPark(w, true);
  assert.deepEqual(w, before);
  assert.ok(basic.world);
  assert.ok(plus.world);
  assert.equal(basic.cost, 4723);
  assert.equal(plus.cost, basic.cost + 90);
  assert.equal(basic.world.staff, false);
  assert.equal(basic.world.society, undefined);
  const park = plus.world;
  assert.equal(park.cash, w.cash - plus.cost);
  assert.deepEqual(park.quiet?.zones, [67, 48]);
  assert.ok(park.society!.active);
  assert.equal(park.shifts!.補給員!.shift, "全天");
  assert.deepEqual(
    park.animals.map((a) => a.sex),
    ["雌", "雄"],
  );
  for (const a of park.animals) assert.deepEqual(assess(park, a).issues, []);
  for (const station of [79, 85, 48])
    assert.ok(deliveryPath(park, gate, station)?.includes(22));
});
test("餘款不足兩處告示、已有施工或地形高差均不得收費或部分覆寫", () => {
  for (const tool of ["升高", "步道", undefined] as const) {
    const w = fresh();
    if (tool) assert.equal(edit(w, 22, tool), "");
    else w.cash = 4780;
    const before = structuredClone(w);
    assert.ok(riverPark(w, true).error);
    assert.deepEqual(w, before);
    if (!tool) assert.ok(riverPark(w, false).world);
  }
});
test("整園一次撤銷、重做，開園後可存讀，不能蓋掉原園", () => {
  const w = fresh();
  const h = new BuildHistory();
  const park = riverPark(w, true).world!;
  h.record(w, JSON.stringify(w), park);
  const empty = h.step(park, "undo")!;
  assert.deepEqual(empty, w);
  const redo = h.step(empty, "redo")!;
  assert.deepEqual(redo, park);
  redo.open = true;
  for (let i = 0; i < 600; i++) tick(redo);
  assert.ok(riverPark(redo, true).error);
  assert.ok(redo.views && redo.sales && redo.keeper!.delivered);
  assert.deepEqual(
    decode(JSON.stringify({ world: redo, date: "2026-12-30" })).world,
    redo,
  );
});
