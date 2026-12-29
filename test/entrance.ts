import { test } from "node:test";
import assert from "node:assert/strict";
import {
  edit,
  fresh,
  hire,
  setCircuit,
  tick,
  type World,
} from "../src/world.ts";
import { herdPark } from "../src/riverPark.ts";
import { entrancePlan } from "../src/entrance.ts";
import { decode } from "../src/archive.ts";
import { report } from "../src/profits.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
test("右側已有設施、無員工或缺推車費時不扣款、不先蓋左側", () => {
  const w = fresh();
  assert.ok(entrancePlan(w, true).error);
  hire(w, true);
  w.cash = 779;
  const before = structuredClone(w);
  assert.ok(entrancePlan(w, true).error);
  assert.deepEqual(w, before);
  assert.equal(edit(w, 8, "步道"), "");
  assert.ok(entrancePlan(w, false).error);
  assert.equal(w.land[6].type, "草地");
  assert.ok(!w.amenities);
});
test("雙站方案按價建兩座，已租推車不再收費，重複執行被拒", () => {
  const w = fresh();
  hire(w, true);
  const basic = entrancePlan(w, false);
  assert.equal(basic.cost, 600);
  assert.equal(basic.world!.amenities!.sites[6].fee, 0);
  assert.equal(basic.world!.amenities!.sites[8].fee, 2);
  assert.equal(entrancePlan(w, true).cost, 780);
  assert.equal(setCircuit(w, true), "");
  const q = entrancePlan(w, true);
  assert.equal(q.cost, 600);
  const park = reload(q.world!);
  assert.equal(park.amenities!.sites[6].fee, 4);
  assert.equal(park.amenities!.sites[8].fee, 4);
  assert.ok(park.keeper?.cart && park.parties);
  assert.ok(entrancePlan(park, true).error);
});
test("營運所得擴建、在途存讀、逐格服務收入及總帳一致", () => {
  let w = herdPark(fresh()).world!;
  w.open = true;
  w.parties = true;
  while (w.cash < 1000 && w.time < 9000) tick(w);
  const q = entrancePlan(w, true);
  assert.ok(q.world, q.error);
  w = reload(q.world);
  for (let i = 0; i < 1000; i++) {
    tick(w);
    if (i % 125 === 0) w = reload(w);
  }
  const r = report(w, 1)!;
  for (const p of [6, 8]) {
    const site = w.amenities!.sites[p];
    assert.ok(site.served > 0);
    assert.equal(
      r.r.register.rows.find((x) => x.p === p)!.gross,
      site.served * 4,
    );
  }
  assert.equal(r.r.closing, w.cash);
  assert.equal(r.unlocated, 0);
});
