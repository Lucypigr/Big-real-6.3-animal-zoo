import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, edit, type World } from "../src/world.ts";
import { begin, related, founderBalance } from "../src/family.ts";
import { pattern } from "../src/pigment.ts";
import { toggleLife, lifespan, windowTicks } from "../src/lifetime.ts";
import { decode } from "../src/archive.ts";
import { found } from "../src/federation.ts";
import { prepare } from "../src/relocate.ts";
import { recruit } from "../src/vet.ts";
import { openWard } from "../src/ward.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function family() {
  const w = demo("赤狐");
  w.open = false;
  assert.equal(begin(w, 1, 2), "");
  for (let i = 0; i < 1500 && w.animals.length < 3; i++) tick(w);
  assert.equal(w.animals.length, 3);
  return reload(w);
}
test("舊園預設維持原規則，開啟後不推算未知年齡，關閉後取消病危倒數", () => {
  const w = demo();
  w.open = false;
  w.time = lifespan(w.animals[0]) + 1;
  delete w.animals[0].adultSince;
  tick(w);
  assert.equal(w.life, undefined);
  toggleLife(w);
  assert.equal(lifespan(w.animals[0]), Infinity);
  w.animals[0].health = 0;
  tick(w);
  assert.equal(w.life?.critical[1], w.time);
  toggleLife(w);
  w.time += windowTicks;
  tick(w);
  assert.equal(reload(w).animals.length, 2);
});
test("親代離世後子代保留毛色、血緣、有效創始數及日誌，拒絕覆用編號與竄改時間", () => {
  const w = family();
  const child = w.animals[2];
  const coat = pattern(w, child);
  toggleLife(w);
  w.time = Math.max(...w.animals.slice(0, 2).map(lifespan)) - 1;
  tick(w);
  const r = reload(w);
  assert.deepEqual(
    r.animals.map((a) => a.id),
    [3],
  );
  assert.equal(r.life!.records.length, 2);
  assert.equal(pattern(r, r.animals[0]), coat);
  assert.equal(founderBalance(r, "赤狐").effective, 2);
  assert.ok(related(r, r.animals[0], r.life!.records[0].animal));
  assert.ok(r.life!.records[0].animal.journal?.length);
  for (const mutate of [
    (q: World) => (q.life!.records[0].animal.id = 3),
    (q: World) => (q.life!.records[0].at = 1),
    (q: World) => (q.life!.records[0].animal.sex = "雄" as const),
  ]) {
    const bad = structuredClone(r);
    mutate(bad);
    assert.throws(() => reload(bad));
  }
});
test("病危中途重載，最後一秒治療後重新計時，未救治才離世", () => {
  let w = demo();
  w.open = false;
  toggleLife(w);
  w.animals[0].health = 0;
  for (let i = 0; i < windowTicks; i++) tick(w);
  w = reload(w);
  assert.equal(w.animals.length, 2);
  assert.equal(edit(w, w.animals[0].p, "治療"), "");
  tick(w);
  assert.equal(w.life!.critical[1], undefined);
  w.animals[0].health = 0;
  for (let i = 0; i <= windowTicks; i++) tick(w);
  assert.equal(reload(w).life!.records[0].reason, "病危");
  assert.equal(w.animals.length, 1);
});
test("全區休養中離世釋放名額與獸醫目標，留存先前診察", () => {
  const w = demo();
  w.open = false;
  recruit(w);
  assert.equal(openWard(w, 1), "");
  toggleLife(w);
  for (let i = 0; i < 1200 && !w.vet?.checks; i++) tick(w);
  assert.ok(w.vet!.checks >= 1);
  w.time = Math.max(...w.animals.map(lifespan));
  tick(w);
  assert.equal(w.animals.length, 0);
  assert.equal(w.vet!.ward, undefined);
  assert.ok(reload(w).vet!.history.length);
});
test("跨園護照對應到接收園的紀念紀錄，舊園不得再次遷出", () => {
  const w = demo("赤狐");
  w.open = false;
  w.time = lifespan(w.animals[0]) - windowTicks;
  assert.equal(found(w, 0), "");
  const to = prepare(w, 1, 1).world!;
  toggleLife(to);
  for (let i = 0; i < windowTicks; i++) tick(to);
  assert.equal(reload(to).life!.records[0].animal.passport?.number, 1);
  const record = to.life!.records[0];
  record.animal.passport!.number++;
  assert.throws(() => reload(to));
});
