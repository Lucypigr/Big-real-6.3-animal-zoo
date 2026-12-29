import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, type World } from "../src/world.ts";
import { found, visit } from "../src/federation.ts";
import { begin, founderBalance, related } from "../src/family.ts";
import { recruit } from "../src/vet.ts";
import { closeWard } from "../src/ward.ts";
import { toggleLife, lastJournal, lifespan } from "../src/lifetime.ts";
import { prepare, relocate, kin } from "../src/relocate.ts";
import { decode } from "../src/archive.ts";
import { pattern } from "../src/pigment.ts";
import { borrow } from "../src/finance.ts";

const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function source(count = 2, ill = false) {
  const w = demo("赤狐");
  w.open = false;
  assert.equal(begin(w, 1, 2), "");
  while (w.animals.length === 2 && w.time < 1200) tick(w);
  assert.equal(w.animals.length, 3);
  toggleLife(w);
  if (ill) {
    w.animals[1].health = 0;
    for (let i = 0; i <= 1200; i++) tick(w);
  } else {
    w.time = lifespan(w.animals[count === 1 ? 1 : 0]) - 1;
    tick(w);
  }
  assert.equal(w.life!.records.length, count);
  assert.equal(borrow(w, 1800), "");
  assert.equal(recruit(w), "");
  assert.equal(found(w, 0), "");
  return reload(w);
}
function inspect(w: World) {
  const q = w.vet!.ward!;
  for (let i = 0; i < 3000 && q.stable < q.duration; i++) tick(w);
  assert.equal(closeWard(w), "");
  return reload(w);
}
for (const n of [1, 2])
  test("家系遷園及返園只計活體、保留 " + n + " 筆離世與日誌，排除親緣", () => {
    const w = source(n),
      before = structuredClone(w);
    const coat = pattern(w, w.animals.at(-1)!);
    const move = prepare(w, 1, 3);
    assert.deepEqual(w, before);
    assert.equal(move.error, "");
    assert.equal(move.memorialCount, n);
    assert.equal(move.care, 50 + 15 * (3 - n));
    assert.equal(move.fare, 100 + 40 * (3 - n));
    const target = reload(move.world!);
    assert.equal(target.life!.started, undefined);
    assert.equal(target.life!.records.length, n);
    assert.equal(target.peers![0].life!.records.length, 0);
    assert.equal(target.vet!.ward!.ids.length, 3 - n);
    assert.equal(kin(target, 3).length, 3 - n);
    assert.equal(
      founderBalance(target, "赤狐").effective,
      founderBalance(w, "赤狐").effective,
    );
    assert.equal(pattern(target, target.animals.at(-1)!), coat);
    const next = inspect(target);
    const back = relocate(next, 0, 3);
    assert.equal(back.error, "");
    const home = reload(back.world!);
    assert.equal(home.life!.records.length, n);
    assert.equal(home.animals.at(-1)!.id, 6);
    assert.equal(pattern(home, home.animals.at(-1)!), coat);
    assert.ok(
      related(home, home.animals.at(-1)!, home.life!.records[0].animal),
    );
    for (const r of home.life!.records) {
      const prior = w.life!.records.find((m) => m.animal.id === r.origin!.id)!;
      assert.equal(r.origin!.at, prior.at);
      assert.deepEqual(lastJournal(home, r), prior.animal.journal);
    }
    assert.equal(reload(visit(home, 1)!).life!.records.length, 0);
  });
test("病危紀錄跨園保留診斷時鐘，拒絕時間錯置、復生、重複和失聯", () => {
  const w = source(1, true);
  const move = prepare(w, 1, 3);
  assert.equal(move.error, "");
  const park = reload(move.world!);
  const m = park.life!.records[0];
  assert.equal(m.origin!.reason, "病危");
  assert.equal(m.origin!.at - m.origin!.criticalSince!, 1200);
  for (const mutate of [
    (q: World) => q.life!.records[0].origin!.at++,
    (q: World) => q.life!.records[0].origin!.id++,
    (q: World) => q.life!.records.push(q.life!.records[0]),
    (q: World) => q.peers![0].district!.departures!.splice(1, 1),
    (q: World) => {
      const a = q.life!.records.pop()!.animal;
      a.action = "適應";
      q.animals.push(a);
    },
    (q: World) => delete q.life!.records[0].origin,
  ]) {
    const q = structuredClone(park);
    mutate(q);
    assert.throws(() => reload(q));
  }
});
