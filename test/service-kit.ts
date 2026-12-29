import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { fresh, demo, tick, edit, toolCost, type World } from "../src/world.ts";
import {
  align,
  bill,
  decodeHouse,
  planHouse,
  rotateHouse,
  sample,
  template,
  type House,
} from "../src/workshop.ts";
import { trace, turn, quote, decodeDrawing } from "../src/plots.ts";
import { toggleClerk, changeProduct } from "../src/gift.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function commit(w: World, p: number, h: House, remove = false) {
  const q = planHouse(w, p, h, remove);
  assert.ok(q.world, q.error);
  return load(q.world);
}
test("驛站與禮品店保留各自的可用部件與報價，交換不夾帶營運資料", () => {
  assert.deepEqual(decodeHouse(JSON.stringify(sample)), sample);
  for (const kind of ["禮品店", "驛站"] as const) {
    const w = fresh(),
      h = template(kind);
    assert.equal(edit(w, 22, "步道"), "");
    const m = commit(w, 37, h);
    assert.equal(m.cash, w.cash - toolCost(kind) - bill(h).cost);
    assert.ok(planHouse(m, 37, sample).error);
    for (const corrupt of [
      { ...h, kind: null },
      { ...h, 招牌: "茶牌" },
      { ...h, 家具: "茶架" },
      { ...h, kind: "茶屋" },
      { ...h, stock: 33 },
    ])
      assert.throws(() => decodeHouse(JSON.stringify(corrupt)));
    if (kind === "禮品店") assert.equal(toggleClerk(m, 37), "");
    const d = trace(m, 22, 37, "旅人", "園長");
    const q = quote(fresh(), turn(decodeDrawing(JSON.stringify(d))), 22);
    assert.ok(q.world, q.error);
    const c = load(q.world).land[23];
    assert.deepEqual(c.house, rotateHouse(h));
    assert.equal(c.stock, 10);
    if (kind === "禮品店") assert.equal(c.gift?.hired, false);
    d.plots.find((p) => p.house)!.type = "茶屋";
    assert.throws(() => decodeDrawing(JSON.stringify(d)));
    m.land[37].house = sample;
    assert.throws(() => load(m));
  }
});
test("改裝不重置既有職員、商品與庫存。施工鎖及拆除回收", () => {
  for (const [p, kind] of [
    [21, "驛站"],
    [36, "禮品店"],
  ] as const) {
    let w = demo();
    assert.equal(edit(w, p, kind), "");
    const h = align(w, p, template(kind));
    if (kind === "禮品店") {
      assert.equal(toggleClerk(w, p), "");
      assert.ok(planHouse(w, p, h).error);
      assert.equal(toggleClerk(w, p), "");
      assert.equal(changeProduct(w, p, "動物木雕"), "");
    }
    const old = structuredClone(w.land[p]);
    w = commit(w, p, h);
    assert.deepEqual(w.land[p], { ...old, house: h });
    const n = { ...h, 家具: "無" } as const;
    w = commit(w, p, n);
    assert.deepEqual(w.land[p], { ...old, house: n });
    const end = commit(w, p, n, true);
    assert.ok(!end.land[p].house && !end.land[p].gift);
    assert.equal(end.land[p].type, "草地");
    assert.equal(end.salvage, bill(undefined, h).refund);
  }
});
test("實際團客輪候、消費、返程休息中途存讀一致且禁止施工", () => {
  let w = demo();
  for (const [p, kind] of [
    [21, "驛站"],
    [36, "禮品店"],
  ] as const)
    w = commit(w, p, align(w, p, template(kind)));
  assert.equal(toggleClerk(w, 36), "");
  w.parties = true;
  for (let i = 0; i < 360 && !w.land[21].service; i++) tick(w);
  assert.ok(w.land[21].service);
  assert.ok(planHouse(w, 21, { ...w.land[21].house!, 家具: "無" }).error);
  const copy = load(w);
  for (let i = 0; i < 115; i++) {
    tick(w);
    tick(copy);
  }
  assert.deepEqual(w, copy);
  assert.ok(w.land[21].rested! > 0 && w.land[21].stock < 10);
  assert.ok(w.retail!.income > 0 && w.land[36].stock < 10);
  assert.deepEqual(load(w), w);
});
