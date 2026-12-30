import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, tick, type World } from "../src/world.ts";
import { found, visit, remit } from "../src/federation.ts";
import { borrow, openLedger, statement } from "../src/finance.ts";
import {
  commission,
  duration,
  establish,
  nextTask,
  reserve,
} from "../src/institute.ts";
import { newPark } from "../src/regions.ts";
import { decode } from "../src/archive.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const group = () => {
  const w = fresh();
  assert.equal(found(w, 2), "");
  return w;
};
test("切換只推進目前園區，四園地圖與各自時間完整保存", () => {
  let w = group();
  assert.ok(found(w, 2));
  assert.equal(found(w, 1), "");
  assert.equal(found(w, 3), "");
  assert.ok(found(w, 4));
  for (const id of [1, 2, 3, 0]) {
    tick(w);
    w = reload(visit(w, id)!);
  }
  for (const a of [w, ...w.peers!]) assert.equal(a.time, 1);
  assert.equal(w.cash, 2400);
  assert.equal(visit(w, 4), undefined);
  for (const mode of ["生涯", "挑戰", "沙盒"] as const)
    assert.ok(found(newPark(mode, 0, 0, 3), 1));
});
test("調撥雙邊入帳，貸款與保留金限制，營業額不灌水", () => {
  const w = group(),
    p = w.peers![0];
  assert.equal(remit(w, p, "資金"), "");
  assert.equal(statement(w)?.net, -1200);
  assert.equal(statement(w)?.closing, 4300);
  assert.equal(statement(p)?.net, 0);
  assert.equal(statement(p)?.closing, 6500);
  assert.equal(borrow(w, 600), "");
  assert.ok(remit(w, p, "資金"));
  assert.deepEqual(reload(w), w);
  assert.ok(remit(w, fresh(), "資金"));
  const r = group();
  for (let i = 0; i < 9; i++) assert.equal(remit(r, r.peers![0], "資金"), "");
  assert.ok(remit(r, r.peers![0], "資金"));
  assert.equal(reload(r).cash, 300);
});
function step(w: World) {
  const t = nextTask(w, "赤狐")!;
  assert.equal(commission(w, "赤狐", t), "");
  while (w.institute!.current!.due) tick(w);
}
test("檢疫轉運僅一次，異地再檢疫、放歸與研究成果回流", () => {
  const w = group(),
    p = w.peers![0];
  establish(w);
  step(w);
  assert.ok(remit(w, p, "轉運"));
  establish(p);
  assert.ok(remit(w, p, "轉運"));
  while (nextTask(w, "赤狐")) step(w);
  assert.equal(remit(w, p, "轉運"), "");
  assert.ok(remit(w, p, "轉運"));
  assert.equal(w.institute?.current, undefined);
  const r = visit(reload(w), 1)!;
  assert.equal(r.institute?.current?.phase, "待檢疫");
  assert.ok(reserve(r, "放歸"));
  while (nextTask(r, "赤狐")) step(r);
  assert.equal(reserve(r, "放歸"), "");
  assert.equal(remit(r, r.peers![0], "保育點"), "");
  const a = visit(reload(r), 0)!;
  assert.equal(a.institute?.points, 1);
  assert.equal(a.peers![0].institute?.points, 1);
  assert.equal(duration(a, "赤狐", "救援"), 68);
  assert.equal(duration(a, "北極狐", "救援"), 90);
  step(a);
  assert.equal(reload(a).institute?.current?.phase, "待檢疫");
});
test("拒絕巢狀園區、偽造調撥、損壞的非作用園區與重複 ID", () => {
  for (const damage of [
    (p: World) => (p.peers = [fresh()]),
    (p: World) => (p.district!.id = 0),
    (p: World) => (p.land.length = 0),
    (p: World) => {
      openLedger(p).totals.received += 500;
      p.cash += 500;
    },
    (p: World) => {
      establish(p);
      p.district!.pointsIn++;
      p.institute!.points++;
    },
  ]) {
    const w = group();
    damage(w.peers![0]);
    assert.throws(() => reload(w));
  }
});
test("0.2.0 帳本補零且保留期初和營運紀錄", () => {
  const w = fresh(),
    f = openLedger(w);
  const old = JSON.parse(
    JSON.stringify(w, (k, v) =>
      ["received", "sent", "safety", "transport", "fares"].includes(k)
        ? undefined
        : v,
    ),
  );
  assert.deepEqual(reload(old).finance, f);
});

import {waitCase} from "../src/institute.ts";
test("轉運到其他園區只消除同物種候補，下一案等檢疫與交接完成",()=>{
  const w=group(), p=w.peers![0];
  establish(w);
  establish(p);
  assert.equal(waitCase(p,"赤狐"),"");
  assert.equal(waitCase(p,"基龍"),"");
  while(nextTask(w,"赤狐")) step(w);
  assert.equal(remit(w,p,"轉運"),"");
  const r=visit(reload(w),1)!;
  assert.deepEqual(r.institute!.waiting,["基龍"]);
  assert.equal(r.institute!.materials,5);
  while(nextTask(r,"赤狐")) step(r);
  assert.equal(reserve(r,"放歸"),"");
  tick(r);
  assert.equal(reload(r).institute!.current!.species,"基龍");
});
