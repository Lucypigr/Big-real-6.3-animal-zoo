import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import {
  cancelSupply,
  edit,
  fresh,
  gate,
  hire,
  links,
  receivingEdges,
  deliveryPath,
  supply,
  supplyAll,
  tick,
  setCircuit,
  type World,
} from "../src/world.ts";
import { openLedger } from "../src/finance.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function garden(sites = [67, 69, 71]) {
  const w = fresh();
  openLedger(w);
  for (let p = 30; p < 45; p++)
    assert.equal(edit(w, p, p === 37 ? "觀景臺" : "圍欄"), "");
  for (const p of sites) assert.equal(edit(w, p, "食臺"), "");
  hire(w, true);
  return load(w);
}
function advance(w: World, ok: () => boolean) {
  for (let i = 0; i < 900; i++) {
    if (ok()) return;
    const { p, work, delivered, job } = w.keeper!;
    tick(w);
    const k = w.keeper;
    if (!k) {
      assert.equal(p, gate);
      continue;
    }
    if (k.p !== p) assert.ok(links(w, p).includes(k.p));
    if (k.delivered > delivered) {
      assert.equal(work, 9);
      assert.ok(receivingEdges(w, job!).includes(p));
    }
  }
  assert.fail("補給員未在期限內抵達");
}
test("舊班表不開側道。租車、過站、逐箱卸貨及存讀", () => {
  const w = garden();
  assert.equal(w.keeper!.cart, undefined);
  assert.ok(!deliveryPath(w, gate, 67));
  const cash = w.cash;
  assert.equal(setCircuit(w, true), "");
  assert.ok(setCircuit(w, true));
  assert.equal(w.cash, cash - 180);
  assert.deepEqual(supplyAll(w).added, [67, 69, 71]);
  advance(w, () => w.keeper!.p === 37);
  assert.equal(w.time, 16);
  assert.ok(edit(w, 37, "拆除"));
  assert.deepEqual(load(w).keeper, w.keeper);
  const t = load(w);
  advance(t, () => t.keeper!.work === 9);
  assert.equal(t.cash, cash - 180);
  assert.equal(t.land[67].stock, 10);
  advance(t, () => t.keeper!.delivered === 3);
  assert.equal(t.cash, cash - 180 - 105);
  assert.deepEqual(t.keeper!.cart, { load: 7, trips: 1, drops: 3 });
  for (const p of [67, 69, 71]) assert.equal(t.land[p].stock, 20);
  assert.equal(setCircuit(t, false), "");
  assert.ok(t.keeper!.cart!.returning);
  advance(t, () => !t.keeper!.cart);
  assert.equal(t.keeper!.p, gate);
  assert.ok(!deliveryPath(load(t), gate, 67));
});
test("收貨前撤單不扣款，手動再派後途中退勤保留返程通道", () => {
  const w = garden([67]);
  setCircuit(w, true);
  supply(w, 67);
  const cash = w.cash;
  advance(w, () => w.keeper!.work === 9);
  assert.ok(cancelSupply(w, 67));
  tick(w);
  assert.equal(w.cash, cash);
  assert.equal(w.land[67].stock, 10);
  assert.ok(!w.keeper!.job);
  assert.equal(supply(w, 67), "");
  advance(w, () => w.keeper!.job === 67);
  hire(w, false);
  const t = load(w);
  advance(t, () => !t.keeper);
  assert.equal(t.land[67].stock, 10);
  assert.equal(t.cash, cash);
  assert.ok(!deliveryPath(load(t), gate, 67));
});
test("每車十箱，第十一站須返回入口，異常箱數拒絕讀取", () => {
  const w = garden(Array.from({ length: 11 }, (_, i) => 62 + i));
  setCircuit(w, true);
  supplyAll(w);
  advance(w, () => w.keeper!.delivered === 10);
  assert.equal(w.keeper!.cart!.load, 0);
  advance(w, () => w.keeper!.cart!.trips === 2);
  assert.equal(w.keeper!.p, gate);
  advance(w, () => w.keeper!.delivered === 11);
  const t = load(w);
  for (const loadCount of [11, -1, 0.25]) {
    t.keeper!.cart!.load = loadCount;
    assert.throws(() => load(t));
  }
});
test("租車資金不足不改班表，原班次途中轉車需回入口領貨", () => {
  const w = garden([67]);
  assert.equal(edit(w, 36, "工作門"), "");
  assert.equal(supply(w, 67), "");
  advance(
    w,
    () => w.keeper!.p !== gate && w.keeper!.job === 67 && w.keeper!.t > 0,
  );
  const short = structuredClone(w);
  short.cash = 179;
  const snap = structuredClone(short);
  assert.ok(setCircuit(short, true));
  assert.deepEqual(short, snap);
  assert.equal(setCircuit(w, true), "");
  assert.equal(w.keeper!.requested, 67);
  assert.equal(w.keeper!.cart!.load, 0);
  const t = load(w);
  advance(t, () => t.keeper!.cart!.load > 0);
  assert.equal(t.keeper!.p, gate);
  advance(t, () => t.keeper!.delivered === 1);
});
test("阻塞中的唯一收貨通道不空派，不影響其餘派送", async () => {
  const { planCart } = await import("../src/circuit.ts");
  const w = garden([71, 69]);
  setCircuit(w, true);
  supply(w, 71);
  const k = w.keeper!;
  const animals = new Map(receivingEdges(w, 71).map((p, i) => [p, i] as const));
  assert.equal(planCart(w, k, animals), 69);
  assert.equal(k.requested, 71);
  w.land[69].stock = 20;
  assert.equal(planCart(w, k, animals), undefined);
  assert.equal(k.status, "等待動物讓路");
  assert.equal(planCart(w, k, new Map()), 71);
});
