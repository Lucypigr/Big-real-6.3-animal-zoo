import { test } from "node:test";
import assert from "node:assert/strict";
import shapes from "../tools/skates.json" with { type: "json" };
import { skates, sandflats, skateModels } from "../src/skates.ts";
import { demo, edit, tick, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { care } from "../src/care.ts";
import { begin, cancel, familySpace, incubation } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { pigmentLabel } from "../src/pigment.ts";
import { isMarineReptile, isAirBreather } from "../src/ichthyosaurs.ts";
import { fresh, N } from "../src/world.ts";
import { plate } from "../src/fieldGuide.ts";
import { assess } from "../src/welfare.ts";
import { receive } from "../src/transfer.ts";
import {
  establish,
  commission,
  nextTask,
  reserve,
  supplies,
  projects,
  extinct,
} from "../src/institute.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: new Date(0).toISOString() })).world;
for (const name of skates) {
  test(name + "：鰩科乾地拒收、同高池岸餵食，空間不足不能配對", () => {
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
        for (let i = 0; i < sandflats[name].nursery.minutes * 600; i++) {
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
        assert.equal(growth(pup, w.time).stage, "成年");
        assert.ok(
          w.animals.every((a) => a.health === 100),
          name + " 混齡補給",
        );
        assert.deepEqual(reload(w), w);
      }
    }
  });
  test(name + "：救援與檢疫後可放歸或有條件安置，入池檢查同伴需求", () => {
    let w = fresh();
    assert.equal(extinct(name), false);
    assert.ok(!isAirBreather(name) && !isMarineReptile(name));
    assert.match(plate(name).era, /現代/);
    assert.equal(establish(w), "");
    assert.equal(nextTask(w, name), "救援");
    for (let i = 0; i < 8 && nextTask(w, name); i++) {
      const t = nextTask(w, name)!;
      if (!w.institute!.materials) assert.equal(supplies(w), "");
      assert.equal(commission(w, name, t), "");
      for (let j = 0; j < projects[t].ticks; j++) tick(w);
      w = reload(w);
    }
    assert.equal(w.institute?.current?.phase, "可安置");
    const release = reload(w);
    assert.equal(reserve(release, "放歸"), "");
    assert.ok(reserve(release, "放歸"));
    assert.equal(release.institute?.points, w.institute!.points + 2);
    const before = structuredClone(w);
    assert.ok(receive(w, 6 + N * 7));
    assert.deepEqual(w, before);
    for (let x = 3; x <= 11; x++)
      for (let y = 4; y <= 10; y++) {
        const edge = x === 3 || x === 11 || y === 4 || y === 10;
        const tool = edge
          ? x === 4 && y === 4
            ? "工作門"
            : "圍欄"
          : x === 5 && y === 5
            ? "食臺"
            : "池塘";
        assert.equal(edit(w, x + N * y, tool), "");
      }
    const p = 6 + N * 7;
    assert.equal(receive(w, p), "");
    assert.equal(w.animals[0].lastAir, undefined);
    const social = () =>
      assess(w, w.animals[0]).rows.find(([k]) => k === "同種同伴")?.[2];
    assert.equal(social(), true);
    assert.equal(edit(w, p + 1, name), "");
    assert.equal(social(), true);
    assert.deepEqual(reload(w), w);
  });
}

test("鰩科量產：避免跨種誤用同一輪廓或只換色、縮放", () => {
  assert.deepEqual(
    Object.keys(shapes).sort(),
    skates.map((n) => skateModels[n].asset).sort(),
  );
  assert.equal(
    new Set(skates.map((n) => skateModels[n].latin)).size,
    skates.length,
  );
  const ratios = (s: typeof shapes.clavata) => [
    s.span / s.disc,
    s.apex / s.disc,
    s.rostrum / s.disc,
    s.eye / s.disc,
  ];
  for (const [i, a] of Object.values(shapes).entries()) {
    for (const b of Object.values(shapes).slice(i + 1)) {
      const other = ratios(b);
      assert.ok(
        ratios(a).filter((v, j) => Math.abs(v / other[j] - 1) > 0.01).length >=
          2,
        "檢查鰭展、翼尖、吻部與眼位對鰭盤的比例",
      );
    }
  }
});
