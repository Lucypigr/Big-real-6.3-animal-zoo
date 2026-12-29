import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, edit, tick, fresh, N, type World } from "../src/world.ts";
import { felids, prides } from "../src/felids.ts";
import { begin, cancel, incubation } from "../src/family.ts";
import { growth } from "../src/growth.ts";
import { care } from "../src/care.ts";
import { decode } from "../src/archive.ts";
import { plate } from "../src/fieldGuide.ts";
import { shares, setMixing, divert } from "../src/mixing.ts";
import {
  commission,
  establish,
  nextTask,
  reserve,
  supplies,
  projects,
  extinct,
} from "../src/institute.ts";
import { receive } from "../src/transfer.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
for (const name of felids) {
  test(name + "：水岸、肉食臺、共棲與領域限制", () => {
    const w = demo(name);
    const a = w.animals[0];
    const cash = w.cash;
    const pond = w.land.findIndex((c) => c.type === "池塘");
    assert.ok(edit(w, pond, name));
    assert.equal(w.cash, cash);
    assert.ok(!shares(w, name, "普氏野馬"));
    assert.equal(setMixing(w, "草食共棲"), "");
    assert.ok(!shares(w, name, "普氏野馬"));
    assert.ok(!shares(w, name, "異齒龍"));
    assert.match(care(w, a).summary, /肉食/);
    for (let n = 0; n < 500 && a.action !== "進食"; n++) tick(w);
    assert.equal(a.action, "進食");
    assert.ok(a.journal?.some((e) => e.kind === "飲水"));
    const saved = reload(w);
    for (let n = 0; n < 80; n++) {
      tick(w);
      tick(saved);
    }
    assert.deepEqual(w, saved);
    assert.equal(a.health, 100);
  });

  test(name + "：飢餓觸發實際追逐，可分流且存讀不重複傷害", () => {
    const w = fresh();
    assert.equal(setMixing(w, "風險管理"), "");
    assert.equal(edit(w, 82, name), "");
    assert.equal(edit(w, 84, "梅花鹿"), "");
    // The slower big cats reach the second cell on ticks 68–74.
    for (let i = 0; i < 80; i++) tick(w);
    const [hunter, prey] = w.animals;
    assert.equal(hunter.action, "追逐");
    assert.equal(prey.action, "逃避");
    assert.notEqual(hunter.p, 82);
    assert.equal(divert(w), "");
    const safe = reload(w);
    for (let i = 0; i < 90; i++) tick(safe);
    assert.equal(safe.mixing?.injuries, 0);
    assert.equal(safe.mixing?.alerts.length, 0);
  });
  test(name + "：配對可取消，妊娠重載和幼體自主攝食成長", () => {
    let w = demo(name);
    assert.equal(begin(w, 1, 2), "");
    assert.ok(cancel(w, 1));
    assert.equal(begin(w, 2, 1), "");
    for (let i = 0; i < 2000 && !w.animals[0].brood?.laid; i++) tick(w);
    assert.ok(w.animals[0].brood?.laid);
    w = reload(w);
    for (let i = 0; i < incubation[name] * 10; i++) tick(w);
    const child = w.animals[2];
    assert.equal(child.parents?.dam, 1);
    assert.equal(child.parents?.sire, 2);
    assert.equal(growth(child, w.time).stage, "幼年");
    let meals = 0,
      drinks = 0;
    for (let i = 0; i < prides[name].minutes * 600; i++) {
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

  test(name + "：從空地完成救援、檢疫，可放歸或在合適棲地安置", () => {
    let w = fresh();
    assert.ok(!extinct(name));
    assert.match(plate(name).era, /現代/);
    assert.equal(establish(w), "");
    assert.equal(nextTask(w, name), "救援");
    for (let i = 0; i < 14 && nextTask(w, name); i++) {
      const t = nextTask(w, name)!;
      if (!w.institute!.materials) assert.equal(supplies(w), "");
      assert.equal(commission(w, name, t), "");
      for (let k = 0; k < projects[t].ticks; k++) tick(w);
      w = reload(w);
    }
    assert.equal(w.institute!.current?.phase, "可安置");
    assert.equal(reserve(reload(w), "放歸"), "");
    const before = structuredClone(w);
    assert.ok(receive(w, 5 + N * 6));
    assert.deepEqual(w, before);
    for (let x = 3; x <= 11; x++)
      for (let y = 4; y <= 10; y++) {
        const edge = x === 3 || x === 11 || y === 4 || y === 10;
        const tool = edge
          ? x === 4 && y === 4
            ? "工作門"
            : "圍欄"
          : y === 5 && x === 5
            ? "食臺"
            : y === 8 && x >= 6 && x <= 9
              ? "池塘"
              : undefined;
        if (!tool) continue;
        assert.equal(edit(w, x + N * y, tool), "");
      }
    const p = 6 + N * 6;
    assert.equal(receive(w, p), "");
    assert.equal(w.animals.length, 1);
    assert.equal(w.animals[0].species, name);
    assert.ok(receive(w, p + 1));
    assert.deepEqual(reload(w), w);
  });
}
