import { assign } from "../src/workzones.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, gate, type World } from "../src/world.ts";
import {
  recruit,
  recruitPartner,
  inspectFence,
  reserved,
  validPersonnel,
  outsource,
} from "../src/personnel.ts";
import { decode } from "../src/archive.ts";
function start(pair = true, partner = false) {
  const w = demo();
  assert.equal(recruit(w), "");
  if (partner) assert.equal(recruitPartner(w), "");
  for (const p of [65, 69]) assert.equal(inspectFence(w, p), "");
  assert.equal(assign(w, "維護員", [[65, 69]]), "");
  if (pair) w.personnel!.paired = true;
  advance(w, () => w.personnel!.staff.job !== null);
  return w;
}
function advance(w: World, until: () => boolean) {
  for (let n = 0; n < 1500 && !until(); n++) tick(w);
  assert.ok(until());
}
const restore = (w: World) =>
  decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
test("兩站結算、在途讀檔與單站對照", () => {
  const w = start(),
    single = start(false);
  assert.equal(reserved(w.personnel!), 2);
  const copy = restore(w);
  for (const v of [w, copy, single]) {
    const a = v.personnel!;
    advance(v, () => a.repairs === 1);
    assert.equal(a.stock, 2);
    assert.equal(a.staff.job !== null, v !== single);
    assert.equal(a.spare, undefined);
    assert.deepEqual(restore(v), v);
    advance(v, () => a.repairs === 2);
    assert.equal(a.stock, 1);
    assert.equal(reserved(a), 0);
  }
  assert.deepEqual(copy, w);
  console.log("second completion", single.time, w.time);
  assert.ok(w.time < single.time);
});
test("下班、取消連站或外包第二站均攜餘料返站", () => {
  for (const mode of ["停班", "取消", "外包"]) {
    const w = start(),
      a = w.personnel!;
    if (mode === "停班") a.shift = "停班";
    if (mode === "取消") delete a.paired;
    if (mode === "外包")
      assert.equal(outsource(w, a.staff.job === 65 ? 69 : 65), "");
    advance(w, () => a.repairs === 1);
    assert.equal(a.staff.job, null);
    assert.equal(reserved(a), 1);
    assert.deepEqual(restore(w), w);
    advance(w, () => a.staff.p === gate);
    assert.equal(reserved(a), 0);
    assert.equal(a.stock, 2);
  }
});
test("雙人先各接一站，無第三單不多領，拒絕異常備料", () => {
  const w = start(true, true),
    a = w.personnel!;
  assert.ok(a.partner?.staff.job);
  assert.equal(a.spare, undefined);
  assert.equal(reserved(a), 2);
  assert.deepEqual(restore(w), w);
  a.spare = a.partner.spare = true;
  assert.equal(validPersonnel(w), false);
});
test("途中改區不取消首單，不再接區外第二單", () => {
  const w = start(),
    a = w.personnel!,
    first = a.staff.job!;
  assert.equal(assign(w, "維護員", [[first, first]]), "");
  assert.equal(a.staff.job, first);
  advance(w, () => a.repairs === 1);
  assert.equal(a.staff.job, null);
  advance(w, () => a.staff.p === gate);
  assert.equal(a.stock, 2);
  assert.equal(reserved(a), 0);
  assert.ok(a.wear[first === 65 ? 69 : 65] >= 8);
  assert.deepEqual(restore(w), w);
});
