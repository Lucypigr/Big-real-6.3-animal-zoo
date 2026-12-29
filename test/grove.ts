import assert from "node:assert/strict";
import test from "node:test";
import { fresh, edit, tick, visibleAnimals, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { grove } from "../src/grove.ts";
import { bridgeAt, bridgeY, changeBridge } from "../src/treetop.ts";
import { changeCanopy } from "../src/climbingFrame.ts";
import {
  recallClimber,
  climbPose,
  bridgeProgress,
  canopyCell,
} from "../src/climb.ts";
import { primates, type Primate } from "../src/primates.ts";
import { begin } from "../src/family.ts";
import { assess } from "../src/welfare.ts";
import { inUse } from "../src/flight.ts";
const save = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function depart(name: Primate = "臺灣獼猴") {
  const source = fresh(),
    original = structuredClone(source);
  const offer = grove(source, name);
  assert.deepEqual(source, original);
  const w = offer.world!;
  assert.equal(offer.error, "");
  assert.equal(w.cash + offer.cost!, source.cash);
  assert.equal(assess(w, w.animals[0]).boundary.length, 0);
  assert.equal(w.open, false);
  w.open = true;
  while (w.time < 1800 && !w.animals.some((a) => a.climb?.cross)) tick(w);
  const a = w.animals.find((a) => a.climb?.cross)!;
  assert.ok(a);
  const { site: from, cross } = a.climb!,
    to = cross!.to;
  assert.ok(bridgeAt(w, from, to));
  return { w, a, from, to };
}
for (const name of primates)
  test(
    name + "：入口報價、上橋、中央視線、對岸落地，途中存讀不重複磨耗",
    () => {
      const { w, a, from, to } = depart(name);
      const saved = save(w);
      let z0 = (from / 15) * 3,
        found = false;
      while (a.climb?.cross) {
        const c = a.climb,
          p = climbPose(c, 0, 1),
          u = bridgeProgress(c);
        const z = (from / 15) * 3 + p.z;
        assert.ok(Math.abs(z - z0) <= 0.126);
        z0 = z;
        assert.equal(p.y, bridgeY(from, to, u));
        assert.ok(inUse(a, to) && inUse(a, from));
        if (u === 0.5) {
          found = true;
          assert.equal(p.y, 2.28);
          assert.notEqual(canopyCell(a), from);
          assert.ok(visibleAnimals(w, 138).includes(a));
          assert.deepEqual(save(w), w);
        }
        assert.equal(bridgeAt(w, from, to)!.uses, 0);
        tick(w);
        tick(saved);
      }
      assert.ok(found);
      assert.equal(a.p, to);
      assert.equal(z0, (to / 15) * 3);
      assert.equal(a.journal?.at(-1)?.kind, "跨架抵達");
      assert.equal(bridgeAt(w, from, to)!.uses, 1);
      for (let i = 0; i < 135 && !a.landed; i++) {
        tick(w);
        tick(saved);
      }
      assert.ok(a.landed);
      assert.deepEqual(w, saved);
      assert.equal(w.canopy!.sites[from].uses, 1);
      assert.equal(w.canopy!.sites[to].uses, 1);
      assert.equal(a.health, 100);
      assert.deepEqual(save(w), w);
    },
  );
test("橋中召回或遇雨，優先走完窄橋，無轉向瞬移、提前扣款或繁殖", () => {
  for (const rain of [false, true]) {
    const { w, a, from, to } = depart();
    for (let i = 0; i < 38; i++) tick(w);
    assert.match(begin(w, 1, 2), /地面/);
    const snapshot = structuredClone(w);
    assert.ok(changeCanopy(w, to, "停用"));
    assert.ok(changeBridge(w, from, to, "拆除"));
    assert.ok(edit(w, to, "升高"));
    assert.ok(edit(w, to - 15, "池塘"));
    assert.deepEqual(w, snapshot);
    if (rain) w.rainUntil = w.time + 900;
    else assert.ok(recallClimber(a));
    const restored = save(w);
    for (let i = 0; i < 180 && !a.landed; i++) {
      tick(w);
      tick(restored);
    }
    assert.ok(a.landed);
    assert.equal(a.p, to);
    assert.deepEqual(w, restored);
    assert.equal(bridgeAt(w, from, to)!.uses, 1);
  }
});
test("拒絕不相連終點、重疊預約、偽造過橋時間與停用中的路線", () => {
  const { w, a, from, to } = depart();
  for (const change of [
    (b: World) =>
      (b.animals.find((t) => t.id === a.id)!.climb!.cross!.ticks = 999),
    (b: World) =>
      (b.animals.find((t) => t.id === a.id)!.climb!.cross!.to = from),
    (b: World) => (bridgeAt(b, from, to)!.open = false),
    (b: World) => (b.animals.find((t) => t.id !== a.id)!.p = to),
  ]) {
    const bad = structuredClone(w);
    change(bad);
    assert.throws(() => save(bad));
  }
});
test("資金不足、已有建物都不可覆蓋園區", () => {
  const poor = fresh();
  poor.cash = 4000;
  const before = structuredClone(poor);
  assert.ok(grove(poor, "臺灣獼猴").error);
  assert.deepEqual(poor, before);
  const busy = fresh();
  assert.equal(edit(busy, 22, "步道"), "");
  assert.ok(grove(busy, "臺灣獼猴").error);
});
