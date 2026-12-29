import { test } from "node:test";
import assert from "node:assert/strict";
import { estimateRoad } from "../src/roads.ts";
import { decode } from "../src/archive.ts";
import { sign, switchStudy } from "../src/crowdNoise.ts";
import { openLedger } from "../src/finance.ts";
import { center } from "../src/terrain.ts";
import { deckRise, underDeck } from "../src/bridgeView.ts";
import {
  fresh,
  edit,
  gate,
  route,
  links,
  tick,
  hire,
  supply,
  deliveryPath,
  type World,
} from "../src/world.ts";
function load(world: World) {
  return decode(JSON.stringify({ world, date: "2026-12-30" })).world;
}
function span(w: World, a = gate, b = 82) {
  return estimateRoad(w, {
    tool: "棧橋",
    points: [a, b],
    mode: "沿線",
    width: 1,
  });
}
function build(w: World, a = gate, b = 82) {
  const before = structuredClone(w),
    q = span(w, a, b);
  assert.deepEqual(w, before);
  assert.ok(q.world, JSON.stringify([...q.errors]));
  assert.equal(q.world.cash, w.cash - q.price);
  assert.deepEqual(load(q.world), q.world);
  return q.world;
}
function river() {
  const w = fresh();
  for (let j = 1; j < 5; j++)
    for (let i = 5; i < 10; i++) assert.equal(edit(w, j * 15 + i, "池塘"), "");
  return w;
}
test("水上棧橋：登橋行人與補給員、消費、配送、在途存檔及禁止拆橋", () => {
  const w = build(river());
  assert.deepEqual(
    route(w, 7, false, (p) => p === 82),
    [22, 37, 52, 67, 82],
  );
  assert.equal(edit(w, 97, "觀景臺"), "");
  assert.equal(edit(w, 83, "茶屋"), "");
  assert.equal(edit(w, 112, "灣鱷"), "");
  assert.equal(edit(w, 127, "食臺"), "");
  assert.equal(edit(w, 113, "池塘"), "");
  w.open = true;
  hire(w, true);
  assert.deepEqual(deliveryPath(w, gate, 83), [22, 37, 52, 67, 82]);
  assert.equal(supply(w, 83), "");
  let n = 130;
  while (
    n-- &&
    !(w.land[w.keeper!.p].span && w.guests.some((g) => w.land[g.p].span))
  )
    tick(w);
  assert.ok(n >= 0);
  assert.ok(span(w).errors.size);
  const copy = load(w);
  for (let i = 0; i < 235; i++) {
    tick(w);
    tick(copy);
  }
  assert.deepEqual(copy, w);
  assert.ok(w.views > 0 && w.sales > 0 && w.land[83].stock > 10);
  assert.deepEqual(load(w), w);
});
test("棧橋拆除復原原水位與安靜區、整段施工入帳，孤立設施先改道", () => {
  const r = river();
  openLedger(r);
  const w = build(r, 82, 7);
  assert.equal(w.finance!.totals.construction, 400);
  assert.equal(switchStudy(w), "");
  for (const p of [22, 67, 82]) assert.equal(sign(w, p, true), "");
  assert.ok(edit(w, 37, "拆除"));
  assert.ok(edit(w, 82, "拆除"));
  assert.equal(edit(w, 83, "茶屋"), "");
  assert.ok(span(w).errors.size);
  const detour = estimateRoad(w, {
    points: [7, 4, 79, 82],
    tool: "步道",
    width: 1,
    mode: "沿線",
  });
  assert.ok(detour.world);
  const diverted = build(detour.world);
  assert.equal(diverted.cash, detour.world.cash - 40);
  assert.equal(diverted.land[83].type, "茶屋");
  assert.ok(route(diverted, gate, false, (p) => p === 83)?.includes(79));
  assert.equal(edit(w, 83, "拆除"), "");
  const end = build(w);
  assert.deepEqual(end.quiet?.zones, []);
  assert.deepEqual(end.land, r.land);
  assert.equal(end.cash, w.cash - 50);
});
test("東西向高架棧道跨越不同深度谷地、雙側護欄、拆橋與存檔防偽", () => {
  const r = fresh();
  assert.equal(edit(r, 22, "步道"), "");
  for (const p of [23, 24, 24, 25]) assert.equal(edit(r, p, "降低"), "");
  const w = build(r, 26, 22);
  assert.equal(w.land[24].h, 0);
  assert.equal(deckRise(w, 23, center(8) - 1.5, center(1)), 0);
  assert.ok(deckRise(w, 23, center(8) - 1, center(1)) > 0.047);
  assert.equal(
    deckRise(w, 23, center(8) + 1.5, center(1)),
    deckRise(w, 24, center(9) - 1.5, center(1)),
  );
  assert.equal(underDeck(w.land)[24].h, -2);
  assert.deepEqual(links(w, 23), [22, 24]);
  assert.ok(!links(w, 38).includes(23));
  for (const mutate of [
    (m: World) => delete m.land[24].span,
    (m: World) => (m.land[24].span!.axis = 15),
    (m: World) => (m.land[24].span!.level = 1),
    (m: World) => (m.land[26].type = "草地"),
  ]) {
    const m = structuredClone(w);
    mutate(m);
    assert.throws(() => load(m));
  }
  const back = build(w, 22, 26);
  assert.deepEqual(back.land, r.land);
});
test("斜跨、離線、空地未整低、已使用池塘或不足款項均拒絕，無半成品", () => {
  const w = river();
  assert.ok(span(w, 7, 83).errors.size);
  assert.ok(span(w, 4, 79).errors.size);
  assert.ok(span(w, 5, 80).errors.size);
  assert.ok(span(w, 7, 97).errors.size);
  assert.ok(edit(w, 22, "棧橋"));
  w.cash = 399;
  assert.ok(span(w).errors.size);
  w.cash = 600;
  assert.equal(edit(w, 37, "灣鱷"), "");
  const before = structuredClone(w);
  assert.ok(span(w).errors.size);
  assert.deepEqual(w, before);
});
