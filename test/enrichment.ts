import { meadow } from "../src/meadow.ts";
import { coast } from "../src/coast.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  demo,
  edit,
  fresh,
  tick,
  type World,
  type Species,
} from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { assess } from "../src/welfare.ts";
import { openLedger } from "../src/finance.ts";
import {
  baskIssue,
  choosePlay,
  install,
  playAction,
  remaining,
  toys,
  type Toy,
} from "../src/enrichment.ts";

const load = (w: World) =>
  decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
function setup(species: Species = "異齒龍", kind: Toy = "滾筒益智盒") {
  const w = fresh();
  openLedger(w);
  assert.equal(edit(w, 97, "食臺"), "");
  for (const p of species === "錦鯉" ? [98, 99, 113] : [99])
    assert.equal(edit(w, p, "池塘"), "");
  assert.equal(edit(w, 98, species), "");
  assert.equal(install(w, 113, kind), "");
  return w;
}
function until(w: World, ok: () => boolean, timeout = 1600) {
  for (let i = 0; i < timeout && !ok(); i++) tick(w);
  assert.ok(ok(), JSON.stringify(w.animals[0]));
}
test("construction is atomic, respects terrain, reserves sites and records costs", () => {
  const w = fresh();
  assert.deepEqual(load(w), w);
  const f = openLedger(w);
  assert.ok(install(w, 113, "浮環"));
  assert.equal(install(w, 113, "香草嗅聞盤"), "");
  const snap = structuredClone(w);
  assert.ok(install(w, 113, "滾筒益智盒"));
  assert.ok(install(w, 113, "維護"));
  assert.ok(edit(w, 113, "升高"));
  assert.ok(edit(w, 113, "池塘"));
  assert.ok(edit(w, 113, "拆除"));
  assert.deepEqual(w, snap);
  assert.equal(install(w, 113, "拆卸"), "");
  assert.equal(f.totals.construction, 85);
  assert.equal(w.enrichment, undefined);
  assert.deepEqual(load(w), w);
  w.cash = 2;
  assert.ok(install(w, 113, "香草嗅聞盤"));
  assert.equal(w.cash, 2);
});
for (const [species, kind] of [
  ["異齒龍", "滾筒益智盒"],
  ["黑鳶", "香草嗅聞盤"],
  ["錦鯉", "浮環"],
  ["灣鱷", "滾筒益智盒"],
] as const) {
  test(
    species +
      " feeds, drinks and reaches " +
      kind +
      "; reload halfway grants benefit once",
    () => {
      const w = setup(species, kind),
        a = w.animals[0],
        s = w.enrichment![113];
      until(w, () => playAction(s, a) && a.timer === 16);
      assert.equal(a.p, 113);
      assert.ok(a.hunger < 45 && a.thirst < 40);
      assert.equal(s.uses, 0);
      assert.ok(install(w, 113, "拆卸"));
      const b = load(w),
        energy = a.energy;
      for (let i = 0; i < 16; i++) {
        tick(w);
        tick(b);
      }
      assert.deepEqual(load(w), b);
      assert.equal(a.energy, Math.min(100, energy + 12));
      assert.equal(s.uses, 1);
      assert.equal(a.journal?.at(-1)?.kind, "探索富化");
      assert.equal(a.play?.kind, kind);
      assert.ok(assess(w, a).rows.some((r) => r[0] === "探索富化"));
    },
  );
}
test("novelty declines, recovers after a break, exhausted toy needs maintenance", () => {
  const w = setup("異齒龍", "香草嗅聞盤"),
    a = w.animals[0],
    s = w.enrichment![113];
  const at: number[] = [];
  for (let i = 1; i <= 4; i++) {
    until(w, () => s.uses === i);
    at.push(w.time);
    assert.equal(a.play?.repeats, [1, 2, 3, 1][i - 1]);
    assert.equal(
      assess(w, a).issues.some((e) => e.includes("輪替")),
      i === 3,
    );
  }
  assert.ok(at[3] - at[2] >= 900);
  // Synthetic late-game wear, then let the last use finish naturally.
  s.uses = toys[s.kind].capacity - 1;
  until(w, () => remaining(s) === 0, 3000);
  for (let i = 0; i < 1300; i++) tick(w);
  assert.equal(remaining(s), 0);
  until(w, () => a.p !== 113 && a.path[0] !== 113);
  const paid = w.finance!.totals.maintenance;
  assert.equal(install(w, 113, "維護"), "");
  assert.equal(w.finance!.totals.maintenance - paid, 25);
  assert.equal(remaining(s), 12);
  assert.deepEqual(load(w), w);
  const uses = s.uses;
  until(w, () => s.uses > uses, 4000);
});
test("unreachable toy has no effect and corrupted records cannot load", () => {
  const w = setup();
  const s = w.enrichment![113];
  assert.throws(() =>
    load({ ...w, enrichment: { 113: { ...s, serviced: 1 } } }),
  );
  assert.throws(() =>
    load({ ...w, enrichment: { 113: { ...s, kind: "浮環" } } }),
  );
  assert.throws(() =>
    load({ ...w, enrichment: { 113: { ...s, uses: 9999 } } }),
  );
  assert.throws(() =>
    load({
      ...w,
      animals: [
        { ...w.animals[0], play: { kind: s.kind, at: 9999, repeats: 1 } },
      ],
    }),
  );
  assert.equal(install(w, 113, "拆卸"), "");
  assert.equal(install(w, 135, "香草嗅聞盤"), "");
  assert.equal(edit(w, 120, "圍欄"), "");
  assert.equal(edit(w, 136, "圍欄"), "");
  assert.equal(edit(w, 150, "圍欄"), "");
  for (let i = 0; i < 1500; i++) tick(w);
  assert.equal(w.enrichment![135].uses, 0);
  assert.equal(w.animals[0].play, undefined);
});
test("one place per device, two animals take turns and rotate toy types", () => {
  const w = setup();
  assert.equal(edit(w, 112, "異齒龍"), "");
  const s = w.enrichment![113];
  const ids = new Set<number>();
  for (let i = 0; i < 1800; i++) {
    tick(w);
    const visitors = w.animals.filter((a) => a.p === 113 && playAction(s, a));
    assert.ok(visitors.length <= 1);
    if (visitors[0]) ids.add(visitors[0].id);
  }
  assert.equal(ids.size, 2);
  assert.equal(install(w, 111, "香草嗅聞盤"), "");
  until(w, () => w.animals.some((a) => a.play?.kind === "香草嗅聞盤"), 4500);
  assert.equal(
    w.animals.find((a) => a.play?.kind === "香草嗅聞盤")!.play!.repeats,
    1,
  );
  assert.deepEqual(load(w), w);
});

for (const species of [
  "灣鱷",
  "密西西比短吻鱷",
  "澳洲淡水鱷",
  "古巴鱷",
  "馬來長吻鱷",
  "巴西龜",
  "錦龜",
  "鑽紋龜",
  "北美地圖龜",
  "佛羅里達紅腹龜",
] as const) {
  test(species + " 自行上岸、讀檔與雨中暫停", () => {
    const w = demo(species);
    assert.equal(install(w, 111, "曬背石灘"), "");
    const index = () =>
      w.animals.findIndex((a) => a.action === "岸邊曬背" && a.timer === 16);
    until(w, () => index() >= 0);
    const i = index();
    const dry = load(w),
      wet = load(w);
    wet.rainUntil = wet.time + 25;
    const a = dry.animals[i],
      energy = a.energy;
    for (let t = 0; t < 16; t++) {
      tick(dry);
      tick(wet);
    }
    assert.equal(dry.enrichment![111].uses, 1);
    assert.equal(a.play?.kind, "曬背石灘");
    assert.ok(a.energy > energy);
    assert.equal(load(dry).enrichment![111].uses, 1);
    assert.notEqual(wet.animals[i].action, "岸邊曬背");
    assert.equal(wet.enrichment![111].uses, 0);
    assert.equal(wet.animals[i].play, undefined);
    until(wet, () => wet.enrichment![111].uses === 1);
  });
}
test("石灘需要同高水岸，缺水、夜間、嚴寒與其他動物不啟用", () => {
  const w = fresh(),
    cash = w.cash;
  assert.ok(install(w, 111, "曬背石灘"));
  assert.equal(w.cash, cash);
  assert.equal(edit(w, 112, "池塘"), "");
  assert.equal(install(w, 111, "曬背石灘"), "");
  assert.equal(edit(w, 110, "異齒龍"), "");
  assert.equal(
    choosePlay(w, w.animals[0], new Map(), () => true, false),
    false,
  );
  w.climate = { region: 0, seed: 1, version: 1 };
  w.time = 400;
  assert.match(baskIssue(w, 111), /白晝/);
  w.time = 0;
  w.climate.region = 5;
  assert.ok(baskIssue(w, 111));
  delete w.climate;
  assert.equal(baskIssue(w, 111), "");
  assert.equal(edit(w, 112, "拆除"), "");
  assert.match(baskIssue(w, 111), /池塘/);
  assert.equal(edit(w, 112, "池塘"), "");
  assert.equal(baskIssue(w, 111), "");
});

test("拆除石灘後草叢復原，鄰格不變", () => {
  const w = demo("巴西龜");
  const grass = () =>
    meadow(
      w.land,
      new Map([[111, "巴西龜"]]),
      coast(w.land).shift,
      w.enrichment,
    );
  const before = grass();
  assert.ok(before.cells.includes(111));
  assert.equal(install(w, 111, "曬背石灘"), "");
  const built = grass();
  assert.deepEqual(
    built.cells,
    before.cells.filter((p) => p !== 111),
  );
  assert.equal(built.ends.at(-1), built.indices.length);
  assert.equal(install(w, 111, "拆卸"), "");
  assert.deepEqual(grass(), before);
});
