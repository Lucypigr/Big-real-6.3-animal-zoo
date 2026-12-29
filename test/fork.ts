import assert from "node:assert/strict";
import { test } from "node:test";
import { fresh, edit, tick } from "../src/world.ts";
import { care } from "../src/care.ts";
import { assess, suggest, improve } from "../src/welfare.ts";
import { decode } from "../src/archive.ts";
function pool() {
  const w = fresh();
  for (const p of [34, 48, 49, 50]) assert.equal(edit(w, p, "池塘"), "");
  assert.equal(edit(w, 35, "食臺"), "");
  for (const p of [34, 48, 49]) assert.equal(edit(w, p, "錦鯉"), "");
  return w;
}
test("岔池單一空位下按個體標示可停靠區，舊存檔重算", () => {
  const w = pool();
  for (let i = 0; i < 140; i++) {
    assert.equal(care(w, w.animals[0]).cutOff, false);
    assert.equal(care(w, w.animals[1]).cutOff, true);
    assert.equal(care(w, w.animals[2]).cutOff, false);
    tick(w);
  }
  const saved = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
  assert.ok(assess(saved, saved.animals[1]).info.fork);
});
test("加設食臺透過正常報價解決缺食，形成迴圈後不套用單一空位限制", () => {
  const w = pool();
  const plan = suggest(w, w.animals[1]);
  assert.ok(plan);
  assert.equal(improve(w, plan), "");
  assert.equal(care(w, w.animals[1]).cutOff, false);
  assert.equal(edit(w, 33, "池塘"), "");
  assert.equal(care(w, w.animals[2]).fork, false);
});
test("分設兩岸，原本受阻的錦鯉必須實際吃到食物", () => {
  const w = pool();
  const plan = suggest(w, w.animals[1])!;
  assert.equal(improve(w, plan), "");
  const initial = w.land[plan.tile].stock;
  for (let i = 0; i < 500; i++) tick(w);
  assert.ok(w.land[plan.tile].stock < initial);
  assert.ok(w.animals[1].journal.some((e) => e.kind === "進食"));
  assert.equal(w.animals[1].health, 100);
});
