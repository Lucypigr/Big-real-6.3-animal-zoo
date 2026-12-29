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
