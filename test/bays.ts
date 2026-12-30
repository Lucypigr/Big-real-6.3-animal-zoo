import { test } from "node:test";
import assert from "node:assert/strict";
import { largePark } from "../src/expansion.ts";
import { edit, tick, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import {
  adjustStop,
  addBay,
  removeBay,
  operate,
  removeLine,
} from "../src/transport.ts";
import { stopFee } from "../src/multistop.ts";
import { center } from "../src/terrain.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
test("候車亭停駛施工，保護地塊、拒絕錯位存檔、拆亭與拆線釋地", () => {
  const w = largePark(),
    cash = w.cash;
  assert.ok(addBay(w, 39, 24));
  assert.equal(operate(w), "");
  assert.ok(addBay(w, 39, 240));
  assert.ok(addBay(w, 39, 38));
  assert.equal(w.cash, cash);
  assert.equal(addBay(w, 39, 24), "");
  assert.equal(addBay(w, 255, 240), "");
  assert.ok(addBay(w, 39, 24));
  assert.equal(w.cash, cash - 2 * stopFee);
  assert.ok(edit(w, 24, "步道"));
  const bad = load(w);
  delete bad.land[39].rear;
  assert.throws(() => load(bad));
  assert.equal(removeBay(w, 39), "");
  assert.equal(edit(w, 24, "步道"), "");
  assert.equal(removeLine(w), "");
  assert.equal(load(w).land[240].wingOf, undefined);
});
test("雙谷大園旅客離開車道候車，排隊中途讀檔、停駛疏散及正常乘車結帳", () => {
  let w = largePark();
  operate(w);
  for (const [p, q] of [
    [39, 24],
    [255, 240],
  ])
    assert.equal(addBay(w, p, q), "");
  operate(w);
  let checked = false;
  for (let i = 0; i < 1800; i++) {
    tick(w);
    if (
      !checked &&
      w.transport!.line!.queue.flat().some((r) => {
        const g = w.guests.find((g) => g.id === r.id)!;
        return g.walk!.z < center(2) - 1.85;
      })
    ) {
      w = load(w);
      const copy = load(w);
      assert.equal(operate(copy), "");
      assert.ok(load(copy).transport!.line!.queue.every((q) => !q.length));
      checked = true;
    }
  }
  assert.ok(checked);
  assert.ok(load(w).transport!.income > 0);
});
test("拆亭與整線拆除都不能打通兩側的異種棲地", () => {
  const w = largePark();
  operate(w);
  assert.equal(addBay(w, 39, 24), "");
  // Isolate this case from the rest of the valley with a narrow land strip.
  for (const p of [8, 9, 10, 22, 26]) w.land[p].type = "圍欄";
  w.animals = [w.animals[0], w.animals.find((a) => a.species === "赤狐")!];
  w.animals[0].p = 23;
  w.animals[1].p = 25;
  assert.match(removeBay(w, 39), /隔開/);
  assert.match(removeLine(w), /隔開/);
  assert.equal(w.land[24].wingOf, 39);
});
test("中途站拒絕覆蓋原生樹，資金不足可重試，撤站一併歸還候車用地", () => {
  const w = largePark();
  operate(w);
  assert.equal(adjustStop(w, 42), "");
  assert.match(addBay(w, 42, 27), /樹木/);
  assert.equal(adjustStop(w, 42), "");
  assert.equal(adjustStop(w, 41), "");
  const cash = w.cash;
  w.cash = stopFee - 1;
  assert.match(addBay(w, 41, 26), /資金/);
  assert.equal(w.land[26].wingOf, undefined);
  w.cash = cash;
  assert.equal(addBay(w, 41, 26), "");
  const copy = load(w);
  assert.equal(adjustStop(copy, 41), "");
  assert.equal(load(copy).land[26].wingOf, undefined);
});
