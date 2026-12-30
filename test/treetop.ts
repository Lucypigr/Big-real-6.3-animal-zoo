import { test } from "node:test";
import assert from "node:assert/strict";
import { edit, fresh, tick, type World } from "../src/world.ts";
import { buildCanopy, changeCanopy } from "../src/climbingFrame.ts";
import {
  buildBridge,
  changeBridge,
  underBridge,
  bridgesFrom,
  bridgeAt,
  bridgeRemaining,
  wearBridge,
  bridgeLife,
  bridgeY,
} from "../src/treetop.ts";
import { decode } from "../src/archive.ts";
import { statement } from "../src/finance.ts";
import { install } from "../src/enrichment.ts";
import { runway } from "../src/flight.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function pair() {
  const w = fresh();
  for (const p of [82, 112]) assert.equal(buildCanopy(w, p), "");
  return w;
}
test("雙向短長棧道、端點開關、費用與兩端拆卸順序", () => {
  const w = pair();
  assert.deepEqual(load(w), w);
  assert.equal(buildCanopy(w, 157), "");
  const before = w.cash;
  assert.equal(buildBridge(w, 112, 82), "");
  assert.ok(buildBridge(w, 82, 112));
  assert.equal(buildBridge(w, 112, 157), "");
  assert.equal(w.cash, before - 300);
  assert.deepEqual(bridgesFrom(load(w), 112), [82, 157]);
  for (const [a, b] of [
    [112, 82],
    [112, 157],
  ]) {
    assert.equal(bridgeY(a, b, 0), 2.4);
    assert.equal(bridgeY(a, b, 1), 2.4);
    assert.equal(bridgeY(a, b, 0.5), 2.28);
    assert.ok(Math.abs(bridgeY(b, a, 0.33) - bridgeY(a, b, 0.67)) < 1e-10);
  }
  assert.equal(underBridge(w, 97), bridgeAt(w, 112, 82));
  assert.equal(changeCanopy(w, 112, "停用"), "");
  for (const p of [82, 112, 157]) assert.deepEqual(bridgesFrom(w, p), []);
  assert.ok(changeCanopy(w, 112, "拆除"));
  assert.equal(changeCanopy(w, 112, "啟用"), "");
  assert.equal(changeBridge(w, 157, 112, "拆除"), "");
  assert.deepEqual(bridgesFrom(w, 112), [82]);
  assert.ok(changeCanopy(w, 112, "拆除"));
  assert.equal(changeBridge(w, 112, 82, "拆除"), "");
  for (const p of [82, 112, 157]) assert.equal(changeCanopy(w, p, "拆除"), "");
  assert.equal(w.cash, before - 350);
  assert.equal(statement(w).closing, w.cash);
  assert.deepEqual(load(w), w);
});
test("限定同列等高空地、預算與禁建區，不得覆蓋飛行路線", () => {
  for (const tool of ["池塘", "升高", "圍欄", "林木"] as const) {
    const w = pair();
    assert.equal(edit(w, 97, tool), "");
    const cash = w.cash;
    assert.ok(buildBridge(w, 82, 112));
    assert.equal(w.cash, cash);
  }
  const blocked = pair();
  assert.equal(install(blocked, 97, "滾筒益智盒"), "");
  assert.ok(buildBridge(blocked, 82, 112));
  const w = pair();
  assert.equal(buildCanopy(w, 113), "");
  assert.ok(buildBridge(w, 82, 113));
  const before = w.cash;
  w.cash = 99;
  assert.ok(buildBridge(w, 82, 112));
  w.cash = before;
  assert.equal(edit(w, 95, "黑鳶"), "");
  const bird = w.animals[0];
  bird.path = [96, 97, 98];
  assert.ok(buildBridge(w, 82, 112));
  bird.path = [];
  assert.equal(buildBridge(w, 82, 112), "");
  bird.path = [96, 97, 98];
  assert.equal(runway(w, bird, new Map()), 1);
  bird.path = [];
  for (const tool of ["池塘", "圍欄", "升高", "臺灣獼猴"] as const)
    assert.ok(edit(w, 97, tool));
  assert.ok(buildCanopy(w, 97));
  assert.ok(install(w, 97, "滾筒益智盒"));
});
test("耗盡停機、維修、復駛與帳本存讀", () => {
  const w = pair();
  assert.equal(buildBridge(w, 82, 112), "");
  assert.ok(changeBridge(w, 82, 112, "維護"));
  for (let i = 0; i < bridgeLife; i++) {
    for (let j = 0; j < 90; j++) tick(w);
    wearBridge(w, 112, 82);
  }
  wearBridge(w, 82, 112);
  assert.equal(bridgeRemaining(bridgeAt(load(w), 82, 112)!), 0);
  assert.deepEqual(bridgesFrom(w, 82), []);
  assert.equal(changeBridge(w, 112, 82, "停用"), "");
  assert.ok(changeBridge(w, 112, 82, "啟用"));
  const cash = w.cash;
  assert.equal(changeBridge(w, 112, 82, "維護"), "");
  assert.equal(w.cash, cash - 30);
  assert.deepEqual(bridgesFrom(load(w), 82), []);
  assert.equal(changeBridge(w, 82, 112, "啟用"), "");
  assert.deepEqual(bridgesFrom(load(w), 82), [112]);
  assert.equal(statement(w).closing, w.cash);
});
test("拒絕失效位置、重複跨段、竄改計數與費用", () => {
  const w = pair();
  assert.equal(buildBridge(w, 82, 112), "");
  for (const tamper of [
    (v: World) => v.treetop!.short++,
    (v: World) => v.treetop!.repairs++,
    (v: World) => v.treetop!.lines[0].uses++,
    (v: World) => v.land[97].h++,
    (v: World) => v.treetop!.lines.push(v.treetop!.lines[0]),
    (v: World) => delete v.canopy!.sites[112],
  ]) {
    const v = structuredClone(w);
    tamper(v);
    assert.throws(() => load(v));
  }
});
test("獼猴實際上橋期間兩端及棧道鎖定", () => {
  const w = pair();
  assert.equal(buildBridge(w, 82, 112), "");
  assert.equal(edit(w, 83, "池塘"), "");
  assert.equal(edit(w, 81, "食臺"), "");
  assert.equal(edit(w, 66, "獅尾獼猴"), "");
  const a = w.animals[0];
  while (!a.climb?.cross && w.time < 800) tick(w);
  assert.ok(a.climb?.cross);
  const cash = w.cash;
  for (const op of ["停用", "拆除", "維護"] as const) {
    assert.ok(changeCanopy(w, 82, op));
    assert.ok(changeCanopy(w, 112, op));
    assert.ok(changeBridge(w, 112, 82, op));
  }
  assert.equal(w.cash, cash);
  assert.deepEqual(load(w), w);
});

test("樹冠棧道和支架只清實際占地，拆除重載後原生樹不重生",async()=>{
 const {naturalTree,treeLoss}=await import("../src/woodland.ts");
 const before=fresh(),w=structuredClone(before);
 for(const p of [62,92])assert.equal(buildCanopy(w,p),"");
 assert.equal(buildBridge(w,62,92),"");
 assert.deepEqual(treeLoss(before,w),[62]);
 assert.equal(changeBridge(w,62,92,"拆除"),"");
 assert.equal(changeCanopy(w,62,"拆除"),"");
 assert.equal(naturalTree(load(w),62),undefined);
 assert.deepEqual(naturalTree(w,79),naturalTree(before,79));
 const span=fresh();
 for(const p of [64,94])assert.equal(buildCanopy(span,p),"");
 assert.equal(buildBridge(span,64,94),"");
 assert.deepEqual(treeLoss(before,span),[79]);
 assert.equal(changeBridge(span,64,94,"拆除"),"");
 assert.equal(naturalTree(load(span),79),undefined);
});
