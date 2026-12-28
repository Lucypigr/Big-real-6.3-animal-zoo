import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, edit, gate, N } from "../src/world.ts";
test("有收入、消耗、飲水，存檔重播一致", () => {
  const w = demo();
  let drink = false,
    eat = false;
  for (let i = 0; i < 1500; i++) {
    tick(w);
    drink ||= w.animals.some((a) => a.action === "飲水");
    eat ||= w.animals.some((a) => a.action === "進食");
  }
  assert.ok(drink && eat && w.sales && w.views);
  assert.equal(w.cash, 6000 + w.tickets + w.sales - w.spent);
  const v = structuredClone(w);
  for (let i = 0; i < 100; i++) {
    tick(v);
    tick(w);
  }
  assert.deepEqual(v, w);
});
test("拒絕切斷入口且不扣款", () => {
  const w = demo(),
    old = structuredClone(w);
  assert.ok(edit(w, gate + N, "拆除"));
  assert.deepEqual(w, old);
});
import { decode } from "../src/archive.ts";
test("可攜存檔拒絕損壞資料、重複個體、未知版本", () => {
  const w = demo();
  for (let i = 0; i < 350; i++) tick(w);
  const raw = () =>
    JSON.stringify({ date: new Date().toISOString(), world: w });
  assert.deepEqual(decode(raw()).world, w);
  assert.throws(() => decode(raw().slice(0, -1)));
  w.version = 2;
  assert.throws(() => decode(raw()));
  w.version = 1;
  w.animals[1].id = w.animals[0].id;
  assert.throws(() => decode(raw()));
});
