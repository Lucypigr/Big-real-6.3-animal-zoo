import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import {
  fresh,
  edit,
  tick,
  hire,
  supply,
  gate,
  route,
  type World,
} from "../src/world.ts";
import {
  trace,
  turn,
  decodeDrawing,
  quote,
  BuildHistory,
} from "../src/plots.ts";

function strip() {
  const w = fresh();
  assert.equal(edit(w, 22, "步道"), "");
  assert.equal(edit(w, 37, "升高"), "");
  assert.equal(edit(w, 37, "觀景臺"), "");
  assert.equal(edit(w, 38, "茶屋"), "");
  assert.equal(edit(w, 38, "補料"), "");
  return trace(w, 38, 22, "岸邊", "霧溪園");
}
const round = (w: World) =>
  decode(JSON.stringify({ date: "2026-12-29", world: w })).world;
test("兩角皆可起算，保留高差、不複製庫存，模型旋轉四次還原", () => {
  const s = strip();
  assert.equal(s.width, 2);
  assert.equal(s.height, 2);
  assert.equal(s.plots.length, 3);
  assert.deepEqual(turn(turn(turn(turn(s)))), s);
  const park = fresh(),
    before = structuredClone(park);
  const d = decodeDrawing(JSON.stringify(s));
  const r = quote(park, d, 22);
  assert.deepEqual(park, before);
  assert.ok(r.world);
  assert.equal(r.cost, 460);
  assert.equal(r.world.land[38].stock, 10);
  assert.equal(r.world.land[37].h, 1);
  assert.equal(r.world.spent, r.cost);
  assert.equal(r.world.cash, before.cash - r.cost);
  assert.deepEqual(
    route(r.world, gate, false, (p) => p === 38),
    [22, 37, 38],
  );
  assert.deepEqual(round(r.world), r.world);
});
test("不明套組、偽造費用、惡意欄位、超界與重複格位均拒收", () => {
  const d = strip();
  const malformed = [
    { format: "not-zoo" },
    { version: 2 },
    { kit: "unknown" },
    { name: "" },
    { author: 42 },
    { width: 16 },
    { height: 0 },
    { cash: 500 },
    { plots: [d.plots[0], d.plots[0]] },
    ...[
      { type: "赤狐" },
      { type: "入口" },
      { type: "__proto__" },
      { h: 4 },
      { h: 1.2 },
      { col: -1 },
      { row: d.height },
      { cost: -1 },
      { queue: [] },
    ].map((p) => ({ plots: [{ ...d.plots[0], ...p }] })),
  ];
  for (const patch of malformed)
    assert.throws(() => decodeDrawing(JSON.stringify({ ...d, ...patch })));
  for (const raw of ["null", "{", "[]", " ".repeat(32769)])
    assert.throws(() => decodeDrawing(raw));
});
test("禁止入口、跨列、斷路、被佔用或超支；整批不扣費、不搬動舊園", () => {
  const d = strip(),
    w = fresh();
  assert.match(quote(w, d, gate).error!, /入口/);
  assert.match(quote(w, d, 29).error!, /超出/);
  assert.match(quote(w, d, 40).error!, /步道/);
  assert.equal(edit(w, 38, "赤狐"), "");
  const old = structuredClone(w);
  assert.match(quote(w, d, 22).error!, /使用中/);
  assert.deepEqual(w, old);
  w.spent = 5541;
  w.cash = 459;
  assert.match(quote(w, d, 22).error!, /尚缺 \$1/);
  assert.equal(w.cash, 459);
});
test("封死補給路線不可施工，加上工作門後可送達", () => {
  const source = fresh();
  for (const p of [36, 38, 22, 52]) assert.equal(edit(source, p, "圍欄"), "");
  assert.equal(edit(source, 37, "食臺"), "");
  assert.match(
    quote(fresh(), trace(source, 21, 53, "圍場", "測試"), 21).error!,
    /補給/,
  );
  assert.equal(edit(source, 22, "工作門"), "");
  const r = quote(fresh(), trace(source, 21, 53, "圍場", "測試"), 21);
  assert.ok(r.world);
  hire(r.world, true);
  assert.equal(supply(r.world, 37), "");
  for (let i = 0; i < 160; i++) tick(r.world);
  assert.equal(r.world.land[37].stock, 20);
});
test("跨格及連續施工可還原，管理操作、切園、時間流動與新分支令舊重做失效", () => {
  const journal = new BuildHistory();
  let w = fresh();
  const initial = structuredClone(w);
  const next = quote(w, strip(), 22).world!;
  journal.record(w, JSON.stringify(w), next);
  w = next;
  const old = JSON.stringify(w);
  assert.equal(edit(w, 45, "林木"), "");
  journal.record(w, old, w);
  assert.equal(journal.step(w, "redo"), undefined);
  w = journal.step(w, "undo")!;
  assert.equal(JSON.stringify(w), old);
  w = journal.step(w, "undo")!;
  assert.deepEqual(w, initial);
  w = journal.step(w, "redo")!;
  assert.equal(JSON.stringify(w), old);
  assert.equal(edit(w, 45, "池塘"), "");
  journal.record(w, old, w);
  assert.equal(journal.step(w, "redo"), undefined);
  w.open = true;
  assert.equal(journal.step(w, "undo"), undefined);
  for (const switchPark of [true, false]) {
    const before = JSON.stringify(w);
    assert.equal(edit(w, switchPark ? 46 : 47, "林木"), "");
    journal.record(w, before, w);
    if (switchPark) w = structuredClone(w);
    else tick(w);
    assert.equal(journal.step(w, "undo"), undefined);
  }
});

test("整批圍牆不得阻斷選區外原有食臺的補給", () => {
  const park = fresh();
  for (const p of [36, 38, 52]) assert.equal(edit(park, p, "圍欄"), "");
  assert.equal(edit(park, 37, "食臺"), "");
  const wall = trace(park, 36, 36, "院牆", "園林師");
  assert.match(quote(park, wall, 22).error!, /補給/);
  assert.equal(park.land[22].type, "草地");
});

import { borrow, repay } from "../src/finance.ts";
test("貸款中施工僅入帳一次，撤銷不還原既有貸款，還款後不可回退", () => {
  const edits = new BuildHistory();
  let park = fresh();
  assert.equal(borrow(park, 600), "");
  const borrowed = structuredClone(park);
  const priced = quote(park, strip(), 22);
  assert.ok(priced.world);
  assert.deepEqual(park, borrowed);
  edits.record(park, JSON.stringify(park), priced.world);
  park = priced.world;
  assert.equal(park.finance!.totals.construction, 460);
  assert.deepEqual(round(park), park);
  park = edits.step(park, "undo")!;
  assert.deepEqual(park, borrowed);
  park = edits.step(park, "redo")!;
  assert.equal(park.finance!.totals.construction, 460);
  assert.equal(repay(park, true), "");
  assert.equal(edits.step(park, "undo"), undefined);
  assert.deepEqual(round(park), park);
});

import { upgrade, network } from "../src/utilities.ts";
test("藍圖施工預先檢查目的園管網，不移植原園水電合約或改動原負載", () => {
  const source = fresh(),
    target = fresh();
  assert.equal(edit(source, 99, "池塘"), "");
  const d = trace(source, 99, 99, "遠池", "園林師");
  assert.equal(quote(target, d, 99).utilityNotice, "");
  assert.equal(upgrade(target, 0), "");
  const grid = network(target);
  const preview = quote(target, d, 99);
  assert.ok(preview.world);
  assert.match(preview.utilityNotice, /淨水泵 缺管線/);
  assert.equal(network(target), grid);
  assert.equal(grid!.sites.length, 0);
  assert.equal(network(preview.world)!.sites.length, 1);
});

import { naturalTree,treeLoss } from "../src/woodland.ts";
import { plotCheck,bearing } from "../src/siteGrid.ts";
test("原生植被在圍欄封閉、跨區建拆與重載時固定，砍除僅影響占地，撤銷可還原",()=>{
  const w=fresh();
  const all=(w:World)=>w.land.map((_,p)=>naturalTree(w,p));
  const initial=all(w);
  assert.ok(initial[79]);
  for(const p of [78,80,64,94,150]){
    assert.equal(edit(w,p,"圍欄"),"");
    assert.deepEqual(all(w),initial);
  }
  assert.equal(edit(w,80,"拆除"),"");
  assert.deepEqual(all(round(w)),initial);
  const history=new BuildHistory(),before=JSON.stringify(w);
  assert.deepEqual(plotCheck(w,79,"圍欄"),{error:"",clearing:true});
  assert.equal(JSON.stringify(w),before);
  assert.equal(edit(w,79,"圍欄"),"");
  history.record(w,before,w);
  assert.deepEqual(treeLoss(JSON.parse(before),w),[79]);
  assert.equal(edit(round(w),79,"拆除"),"");
  const restored=history.step(w,"undo")!;
  assert.deepEqual(all(restored),initial);
  const again=history.step(restored,"redo")!;
  assert.equal(edit(again,79,"拆除"),"");
  assert.equal(naturalTree(round(again),79),undefined);
  assert.equal(edit(restored,79,"拆除"),"");
  assert.equal(naturalTree(round(restored),79),undefined);
  assert.equal(edit(restored,79,"林木"),"");
  assert.equal(round(restored).land[79].type,"林木");
});
test("逐格預覽重用施工規則，經費、入口、方向、坡地、存檔邊界",()=>{
 const w=fresh();
 assert.equal(edit(w,64,"圍欄"),"");
 assert.equal(bearing(w,79,"圍欄"),"南北向");
 assert.match(plotCheck(w,gate,"步道").error,/入口/);
 assert.equal(plotCheck(w,79,"升高").clearing,false);
 w.cash=0;
 assert.match(plotCheck(w,79,"圍欄").error,/資金/);
 const bad=fresh();
 bad.land[78].clearedOak=true;
 assert.throws(()=>round(bad));
});
