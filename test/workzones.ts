import { openLedger } from "../src/finance.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import {
  demo,
  edit,
  fresh,
  hire,
  setCircuit,
  supply,
  tick,
  type World,
} from "../src/world.ts";
import { recruit, dispatch, candidates } from "../src/personnel.ts";
import {
  enableCleaning,
  recruitCleaner,
  dispatch as sweep,
} from "../src/cleaning.ts";
import {
  assign,
  assigned,
  regions,
  rectangle,
  resetWorkzone,
  targets,
} from "../src/workzones.ts";
import data from "../src/estate.json" with { type: "json" };
const load = (world: unknown) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function advance(w: World, ok: () => boolean) {
  for (let i = 0; i < 1400 && !ok(); i++) tick(w);
  assert.ok(ok());
}
test("空白、超限、重複、未聘及斷路不替換有效區域，解除限制後刪除空紀錄", () => {
  const w = fresh();
  edit(w, 22, "食臺");
  assert.ok(assign(w, "補給員", [[22, 22]]));
  hire(w, true);
  assert.equal(assign(w, "補給員", [[22, 22]]), "");
  for (let p = 30; p < 45; p++) assert.equal(edit(w, p, "圍欄"), "");
  edit(w, 67, "食臺");
  const before = structuredClone(w);
  assert.match(assign(w, "補給員", [[67, 67]]), /均無法抵達/);
  assert.ok(assign(w, "補給員", [[0, 0]]));
  assert.ok(
    assign(w, "補給員", [
      [22, 22],
      [22, 22],
    ]),
  );
  assert.ok(
    assign(w, "補給員", [
      [0, 30],
      [1, 31],
      [2, 32],
      [3, 33],
      [4, 34],
    ]),
  );
  assert.deepEqual(w, before);
  assert.equal(edit(w, 36, "工作門"), "");
  assert.equal(assign(w, "補給員", [[67, 67]]), "");
  assert.ok(targets(w, "補給員").every((q) => q.reachable));
  const copy = load(w);
  assert.equal(assign(copy, "補給員", []), "");
  assert.ok(!Object.hasOwn(copy, "workzones"));
  for (const bad of [
    null,
    {},
    { 外包: [[0, 0]] },
    { 補給員: [] },
    { 維護員: [[3, 4]] },
    { 補給員: [[225, 225]] },
    { 補給員: [[15, 7]] },
    {
      補給員: [
        [1, 4],
        [1, 4],
      ],
    },
  ])
    assert.throws(() => load({ ...w, workzones: bad }));
});
test("普通補給員自動略過急件區外站。手動排程可跨區，停聘復聘保留設定", () => {
  const w = fresh();
  hire(w, true);
  for (const p of [21, 23]) {
    edit(w, p, "食臺");
    w.land[p].stock = 0;
  }
  assert.equal(assign(w, "補給員", [[23, 23]]), "");
  advance(w, () => w.keeper!.delivered === 1);
  assert.equal(w.land[21].stock, 0);
  assert.equal(w.land[23].stock, 10);
  assert.equal(supply(w, 21), "");
  advance(w, () => w.keeper!.delivered === 2);
  assert.equal(w.land[21].stock, 10);
  hire(w, false);
  advance(w, () => !w.keeper);
  const t = load(w);
  hire(t, true);
  assert.deepEqual(t.workzones, w.workzones);
});
test("巡迴車涵蓋多區，途中重劃不取消已接單，存讀後不重複扣款", () => {
  let w = load(data[0]);
  openLedger(w);
  assert.deepEqual(rectangle(96, 16), [16, 96]);
  assert.equal(
    assign(w, "補給員", [
      [16, 96],
      [143, 190],
      [20, 96],
    ]),
    "",
  );
  assert.equal(setCircuit(w, true), "");
  advance(w, () => w.keeper!.job === 174);
  assert.equal(w.keeper!.cart!.drops, 1);
  assert.equal(w.land[35].stock, 13);
  assert.equal(w.finance!.totals.deliveries[35], 35);
  const before = w.land[174].stock;
  assert.equal(assign(w, "補給員", [[6, 6]]), "");
  w = load(w);
  advance(w, () => w.keeper!.cart!.drops === 2);
  assert.ok(w.land[174].stock > before);
  assert.equal(w.finance!.totals.deliveries[174], 35);
  assert.equal(w.finance!.totals.supplies, 70);
  advance(w, () => w.keeper!.job !== null);
  assert.equal(w.keeper!.job, 6);
  assert.deepEqual(regions(load(w), "補給員"), [[6, 6]]);
});
test("維護、清潔分開指派。真實耗損累積至關閉，跨區維修與恢復全園清運", () => {
  let w = demo();
  edit(w, 36, "禮品店");
  recruit(w);
  enableCleaning(w);
  recruitCleaner(w);
  w.personnel!.zone = "東區";
  assert.equal(assigned(load(w), "維護員", 50), false);
  assert.equal(assign(w, "維護員", [[36, 36]]), "");
  assert.equal(w.personnel!.zone, "全園");
  assert.equal(assign(w, "清潔員", [[36, 36]]), "");
  advance(w, () => w.personnel!.wear[50] === 12);
  assert.equal(w.cleaning!.sites[50].loose, 12);
  assert.equal(w.personnel!.repairs, 0);
  assert.ok(!candidates(w).includes(50));
  assert.equal(dispatch(w, 50), "");
  assert.equal(sweep(w, 50), "");
  advance(
    w,
    () => w.cleaning!.staff!.job === 50 && w.personnel!.staff.job === 50,
  );
  w = load(w);
  advance(w, () => w.personnel!.repairs === 1 && w.cleaning!.trips === 1);
  assert.equal(w.cleaning!.disposed, 8);
  resetWorkzone(w, "清潔員");
  advance(w, () => w.cleaning!.trips === 2);
  assert.ok(w.cleaning!.disposed >= 12);
  assert.deepEqual(load(w).workzones, { 維護員: [[36, 36]] });
});
