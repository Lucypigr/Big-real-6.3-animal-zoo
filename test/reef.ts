import { test } from "node:test";
import assert from "node:assert/strict";
import { catsharks } from "../src/catsharks.ts";
import { demo, edit, tick, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { care } from "../src/care.ts";
import { begin, cancel, familySpace, incubation } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { pigmentLabel } from "../src/pigment.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: new Date(0).toISOString() })).world;
for (const name of catsharks) {
  test(name + "：乾地拒收、同高池岸餵食，空間不足不能配對", () => {
    const w = demo(name);
    const cash = w.cash;
    assert.equal(w.animals.length, 3);
    assert.ok(edit(w, 9 + 8 * 15, name));
    assert.equal(w.cash, cash);
    assert.equal(familySpace(w, w.animals[0]).space, 12);
    assert.equal(familySpace(w, w.animals[0]).gap, 4);
    assert.match(begin(w, 1, 2), /擴充/);
    assert.match(care(w, w.animals[0]).summary, /底棲肉食/);
    for (const c of w.land) if (c.type === "食臺") c.stock = 0;
    assert.match(care(w, w.animals[0]).summary, /已空/);
    const p = w.land.findIndex((c) => c.type === "食臺");
    assert.equal(edit(w, p, "補料"), "");
    assert.ok(w.cash < cash);
    assert.ok(care(w, w.animals[0]).stock > 0);
  });
  test(name + "：慢速求偶不追逐失效位置，產卵後讀檔只出生一次", () => {
    for (const seed of [undefined, 1, 4, 32, 192, 444, 718, 2920]) {
      let w = demo(name, false, true);
      if (seed !== undefined) w.seed = seed;
      assert.equal(begin(w, 1, 2), "");
      assert.ok(cancel(w, 1));
      assert.equal(begin(w, 2, 1), "");
      for (let i = 0; i < 3300 && !w.animals[0].brood?.laid; i++) tick(w);
      const dam = w.animals[0];
      assert.ok(dam.brood?.laid, name + " " + seed);
      assert.equal(dam.contact?.peer, 2);
      assert.equal(cancel(w, 1), false);
      const laid = dam.brood.laid;
      w = reload(w);
      for (let i = 0; i < 1800 && !w.animals[3]; i++) tick(w);
      assert.equal(w.animals.length, 4);
      assert.ok(w.time >= laid + incubation[name] * 10);
      const pup = w.animals[3];
      assert.equal(pup.parents?.dam, 1);
      assert.equal(pup.parents?.sire, 2);
      assert.equal(growth(pup, w.time).stage, "幼年");
      assert.ok(pigmentLabel(w, pup));
      assert.deepEqual(reload(w), w);
      assert.ok(w.animals.every((a) => a.health === 100));
      assert.ok(w.sales && w.views && w.keeper);
      assert.equal(w.cash, 6000 + w.tickets + w.sales - w.spent);
      if (seed === undefined) {
        const before = w.keeper.delivered;
        const fed = new Set<number>();
        for (let i = 0; i < 7000; i++) {
          tick(w);
          for (const a of w.animals) {
            if (a.mealSource !== undefined) {
              assert.equal(w.land[a.mealSource].type, "食臺");
              assert.equal(a.action, "進食");
              fed.add(a.id);
            }
          }
        }
        assert.ok(w.keeper.delivered > before);
        assert.equal(fed.size, 4);
        assert.equal(w.animals.length, 4);
        assert.equal(growth(pup, w.time).stage, "亞成年");
        assert.deepEqual(reload(w), w);
      }
    }
  });
}

import shapes from "../tools/catsharks.json" with { type: "json" };
import { catsharkModels } from "../src/catsharks.ts";
import { deliveryPath, gate, pondAccess, fresh } from "../src/world.ts";
import { plate } from "../src/fieldGuide.ts";
import {
  establish,
  commission,
  nextTask,
  reserve,
  projects,
  supplies,
} from "../src/institute.ts";

test("貓鯊同族正規化輪廓與步態獨立，紋路不計為形態差異", () => {
  assert.deepEqual(
    Object.keys(shapes).sort(),
    catsharks.map((n) => catsharkModels[n].asset).sort(),
  );
  const metrics = (p: typeof shapes.chaincat) => [
    p.snout / p.girth,
    p.bulk / p.girth,
    p.lobe / p.girth,
    p.height / p.tail,
    p.first,
    p.second,
  ];
  for (const [i, a] of Object.values(shapes).entries()) {
    for (const b of Object.values(shapes).slice(i + 1)) {
      assert.ok(
        metrics(a).filter((v, j) => Math.abs(v / metrics(b)[j] - 1) > 0.025)
          .length >= 2,
      );
      assert.notEqual(a.drive, b.drive);
    }
  }
});

test("鏈紋貓鯊繁育池分散餵食，三站可送達，排隊不再長期打斷配對", () => {
  for (const seed of [1, 4, 32, 192, 444, 718, 2920]) {
    const w = demo("鏈紋貓鯊", false, true);
    w.seed = seed;
    const stations = pondAccess(w, w.animals[0].p).stations;
    assert.equal(stations.size, 3);
    for (const p of stations) assert.ok(deliveryPath(w, gate, p));
    assert.equal(begin(w, 1, 2), "");
    for (let i = 0; i < 600 && !w.animals[0].brood?.laid; i++) tick(w);
    assert.ok(w.animals[0].brood?.laid);
    assert.equal(w.animals[0].contact?.peer, 2);
  }
});

for (const name of catsharks)
  test(name + "：圖鑑、救援待安置、存讀與放歸保育點只計一次", () => {
    let w = fresh();
    assert.equal(plate(name).latin, catsharkModels[name].latin);
    assert.match(plate(name).era, /現代/);
    assert.equal(establish(w), "");
    assert.equal(nextTask(w, name), "救援");
    for (let i = 0; i < 8 && nextTask(w, name); i++) {
      const task = nextTask(w, name)!;
      if (!w.institute!.materials) assert.equal(supplies(w), "");
      assert.equal(commission(w, name, task), "");
      for (let j = 0; j < projects[task].ticks; j++) tick(w);
      w = reload(w);
    }
    assert.equal(w.institute?.current?.phase, "可安置");
    const before = w.institute!.points;
    assert.equal(reserve(w, "放歸"), "");
    w = reload(w);
    assert.ok(reserve(w, "放歸"));
    assert.equal(w.institute!.points, before + 2);
  });
