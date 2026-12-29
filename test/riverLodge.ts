import assert from "node:assert/strict";
import { test } from "node:test";
import { fresh, tick } from "../src/world.ts";
import { riverPark } from "../src/riverPark.ts";
import { lodgePlan } from "../src/riverLodge.ts";
import { decode } from "../src/archive.ts";
import { repair, dispatch } from "../src/balloon.ts";
import { repairRoom } from "../src/inn.ts";
test("雙岸擴建缺款或重複套用時不覆蓋既有建設", () => {
  const w = riverPark(fresh(), true).world!;
  w.cash = 839;
  const copy = structuredClone(w);
  assert.ok(lodgePlan(w).error);
  assert.deepEqual(w, copy);
  w.cash = 845;
  assert.match(lodgePlan(w).error!, /起飛經費不足/);
  w.cash = 846;
  const next = lodgePlan(w).world!;
  assert.equal(next.cash, 6);
  assert.ok(lodgePlan(next).error);
  assert.equal(w.cash, 846);
});
test("新園管理方案直接擴建，團客看展後搭乘、住宿、帳款、檢修與跨夜讀檔", () => {
  const park = lodgePlan(riverPark(fresh(), true).world!).world!;
  park.open = true;
  let restored = structuredClone(park);
  let simultaneous = 0;
  for (let i = 1; i <= 4200; i++) {
    for (const w of [park, restored]) {
      tick(w);
      if (w.balloon!.line!.mode === "待修") {
        assert.equal(repair(w), "");
        assert.equal(dispatch(w), "");
      }
      if (w.inns!.sites[56].wear >= 8) assert.equal(repairRoom(w, 56), "");
    }
    if (
      park.balloon!.line!.riders.length &&
      park.guests.some((g) => g.outing?.room?.arrived)
    )
      simultaneous++;
    if (i % 100 === 0)
      restored = decode(
        JSON.stringify({ world: restored, date: "2026-12-30" }),
      ).world;
  }
  assert.deepEqual(
    JSON.parse(JSON.stringify(restored)),
    JSON.parse(JSON.stringify(park)),
  );
  const b = park.balloon!,
    h = park.inns!;
  assert.ok(b.repairs && h.repairs && simultaneous);
  assert.equal(b.income, b.served * 12);
  assert.ok(h.income > 144 && b.served > 17);
  console.log({
    rides: b.served,
    flights: b.trips,
    rooms: h.income / 18,
    simultaneous,
    repairs: [b.repairs, h.repairs],
    cash: park.cash,
  });
});
