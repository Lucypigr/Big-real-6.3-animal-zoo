import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, edit, catalog, type World } from "../src/world.ts";
import { pterosaurs, cliff } from "../src/pterosaurs.ts";
import { plate } from "../src/fieldGuide.ts";
import { decode } from "../src/archive.ts";
import { extinct, nextTask } from "../src/institute.ts";
import { begin, cancel, incubation } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { care } from "../src/care.ts";
import { flightFrame, flightProgress } from "../src/flight.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
for (const species of pterosaurs) {
  test(species + "：化石入口、短飛航道預約、落地、岸邊飲水及取食", () => {
    const w = demo(species),
      a = w.animals[0];
    assert.equal(w.animals.length, 2);
    assert.ok(extinct(species));
    assert.equal(nextTask(w, species), "發掘");
    assert.equal(plate(species).latin, catalog[species].latin);
    assert.match(care(w, a).summary, /史前食性/);
    const cash = w.cash;
    assert.ok(
      edit(
        w,
        w.land.findIndex((c) => c.type === "池塘"),
        species,
      ),
    );
    assert.equal(w.cash, cash);
    for (let n = 0; n < 220 && !a.passage; n++) tick(w);
    assert.ok(a.passage);
    assert.ok(a.journal?.some((e) => e.kind === "飲水"));
    const p = a.path[0];
    assert.ok(edit(w, p, "圍欄"));
    const saved = reload(w),
      phases = new Set();
    while (a.passage && w.time < 400) {
      phases.add(flightFrame(flightProgress(a, a.t)).label);
      tick(w);
      tick(saved);
    }
    assert.deepEqual(w, saved);
    assert.deepEqual([...phases], ["起飛", "振翅", "滑翔", "降落"]);
    assert.equal(a.passage, undefined);
    for (let n = 0; n < 800 && a.action !== "進食"; n++) tick(w);
    assert.equal(a.action, "進食");
    assert.ok(a.hunger < 15);
    assert.equal(a.health, 100);
  });
  test(species + "：配對可取消，孵化重載和幼體自主攝食成長", () => {
    let w = demo(species);
    assert.equal(begin(w, 1, 2), "");
    assert.ok(cancel(w, 1));
    assert.equal(begin(w, 2, 1), "");
    for (let i = 0; i < 2000 && !w.animals[0].brood?.laid; i++) tick(w);
    assert.ok(w.animals[0].brood?.laid);
    w = reload(w);
    for (let i = 0; i < incubation[species] * 10; i++) tick(w);
    const child = w.animals[2];
    assert.equal(child.parents?.dam, 1);
    assert.equal(child.parents?.sire, 2);
    assert.equal(growth(child, w.time).stage, "幼年");
    let meals = 0,
      drinks = 0;
    for (let i = 0; i < cliff[species].nursery.minutes * 600; i++) {
      tick(w);
      const e = child.journal?.at(-1);
      if (e?.at === w.time) {
        if (e.kind === "飲水") drinks++;
        if (e.kind === "進食") meals++;
      }
    }
    assert.ok(meals > 1 && drinks > 1);
    assert.equal(child.health, 100);
    assert.equal(growth(child, w.time).stage, "成年");
    assert.ok(w.views && w.sales && w.keeper);
    assert.deepEqual(reload(w), w);
  });
}
