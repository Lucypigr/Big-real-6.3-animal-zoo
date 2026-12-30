import { census, setLimit } from "../src/population.ts";
import {cancel} from "../src/family.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, edit, type Species, type World } from "../src/world.ts";
import { found, visit } from "../src/federation.ts";
import { recruit } from "../src/vet.ts";
import { kin, prepare, relocate } from "../src/relocate.ts";
import { closeWard } from "../src/ward.ts";
import { begin, sex, vigor, related } from "../src/family.ts";
import { borrow, statement } from "../src/finance.ts";
import { pattern } from "../src/pigment.ts";
import { profile } from "../src/traits.ts";
import { growth } from "../src/growth.ts";
import { decode } from "../src/archive.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function family() {
  const w = demo("赤狐");
  w.open = false;
  assert.equal(borrow(w, 1800), "");
  recruit(w);
  assert.equal(begin(w, 1, 2), "");
  for (let i = 0; i < 1500 && w.animals.length < 3; i++) tick(w);
  assert.equal(w.animals.length, 3);
  assert.equal(found(w, 0), "");
  return reload(w);
}
const genes = (w: World) =>
  w.animals.map((a) => [
    a.species,
    sex(a),
    vigor(a),
    pattern(w, a),
    profile(a),
  ]);
function finish(w: World) {
  const ward = w.vet!.ward!;
  for (let i = 0; i < 3000 && ward.stable < ward.duration; i++) tick(w);
  assert.equal(closeWard(w), "");
  return reload(w);
}
test("跨園轉移整個家系，雙邊核帳、檢疫、時鐘換算、返園改編號仍保留遺傳", () => {
  const w = family();
  const before = structuredClone(w);
  const offer = prepare(w, 1, 3);
  assert.equal(offer.error, "");
  assert.deepEqual(before, w);
  assert.equal(offer.fare, 220);
  assert.equal(offer.setup, 1740);
  assert.equal(offer.care, 95);
  let active = reload(offer.world!);
  const original = active.peers![0];
  assert.equal(original.animals.length, 0);
  assert.equal(original.cash, w.cash - 220);
  assert.equal(active.cash, 6000 - 1740 - 95);
  for (const p of [original, active])
    assert.equal(statement(p)!.closing, p.cash);
  assert.deepEqual(genes(active), genes(w));
  assert.deepEqual(
    active.animals.map((a) => growth(a, active.time)),
    w.animals.map((a) => growth(a, w.time)),
  );
  assert.ok(related(active, active.animals[0], active.animals[2]));
  assert.match(relocate(active, 0, 1).error, /休養/);
  active = finish(active);
  const back = relocate(active, 0, 1);
  assert.equal(back.error, "");
  const home = reload(back.world!);
  assert.deepEqual(genes(home), genes(w));
  assert.deepEqual(
    home.animals.map((a) => a.id),
    [4, 5, 6],
  );
  assert.deepEqual(
    kin(home, 6).map((a) => a.id),
    [4, 5, 6],
  );
  assert.equal(home.animals[2].parents!.sire, 5);
  assert.ok(home.animals[2].rearedSince! < 0);
  assert.deepEqual(
    growth(home.animals[2], home.time),
    growth(active.animals[2], active.time),
  );
  assert.equal(home.animals[2].passport!.hop, 2);
  assert.equal(reload(visit(home, 1)!).animals.length, 0);
});
test("預覽拒絕費用不足、無接收區、施工覆蓋、傷病及在孕，來源不變", () => {
  const w = demo("赤狐");
  found(w, 0);
  const other = w.peers![0];
  assert.match(relocate(w, 1, 1).error, /獸醫/);
  assert.equal(edit(other, 35, "步道"), "");
  const before = structuredClone(w);
  assert.match(prepare(w, 1, 1).error, /未使用/);
  assert.deepEqual(w, before);
  w.cash = 0;
  assert.match(relocate(w, 1, 1).error, /運費/);
  w.animals[0].health = 56;
  assert.match(relocate(w, 1, 1).error, /穩定/);
  const pregnant = demo("赤狐");
  found(pregnant, 0);
  assert.equal(begin(pregnant, 1, 2), "");
  assert.match(prepare(pregnant, 1, 2).error, /繁育/);
});
test("拒絕斷鏈、重複遷出、來源編號錯置、偽造年齡或親代", () => {
  const w = prepare(family(), 1, 1).world!;
  for (const corrupt of [
    (p: World) => p.peers![0].district!.departures!.pop(),
    (p: World) =>
      p.peers![0].district!.departures!.push(
        p.peers![0].district!.departures![0],
      ),
    (p: World) => p.animals[0].passport!.number++,
    (p: World) => p.animals[0].adultSince!--,
    (p: World) => p.animals[2].passport!.born!--,
    (p: World) => p.peers![0].district!.departures![2].parents!.dam++,
  ]) {
    const bad = structuredClone(w);
    corrupt(bad);
    assert.throws(() => reload(bad));
  }
});
for (const name of [
  "錦鯉",
  "黑鳶",
  "灣鱷",
  "鑽紋龜",
  "蛇頸龍",
  "條紋貓鯊",
] as Species[])
  test(name + "：自動安置、跨域巡診及重載", () => {
    const w = demo(name);
    w.open = false;
    if (name === "蛇頸龍") {
      assert.equal(found(w, 0), "開辦費不足");
      assert.equal(borrow(w, 1800), "");
    }
    assert.equal(found(w, 0), "");
    const offer = prepare(w, 1, 1);
    assert.equal(offer.error, "");
    const next = finish(offer.world!);
    assert.equal(next.animals.length, 1);
    assert.equal(next.animals[0].species, name);
    assert.deepEqual(genes(next)[0], genes(w)[0]);
    assert.equal(next.vet!.checks, 1);
    assert.equal(next.peers![0].animals.length, w.animals.length - 1);
  });

test("族群上限保留新生兒名額，取消釋出，重載後出生只計一隻", () => {
  let w = demo("赤狐");
  const used = () => census(w, "赤狐").used;
  assert.equal(setLimit(w, "赤狐", 2), "");
  const snapshot = structuredClone(w);
  assert.match(begin(w, 1, 2), /族群上限/);
  assert.match(edit(w, 110, "赤狐"), /族群上限/);
  assert.deepEqual(w, snapshot);
  assert.equal(setLimit(w, "赤狐", 3), "");
  assert.equal(begin(w, 1, 2), "");
  assert.equal(used(), 3);
  assert.ok(setLimit(w, "赤狐", 2));
  assert.match(edit(w, 110, "赤狐"), /族群上限/);
  assert.equal(cancel(w, 1), true);
  assert.equal(used(), 2);
  assert.equal(begin(w, 1, 2), "");
  w = reload(w);
  for (let i = 0; i < 1500 && w.animals.length === 2; i++) tick(w);
  assert.equal(w.animals.length, 3);
  assert.equal(used(), 3);
  assert.equal(census(w, "赤狐").broods, 0);
  assert.deepEqual(reload(w), w);
  for (const limits of [
    { 赤狐: 2 },
    { 赤狐: 3.5 },
    { 赤狐: 226 },
    { 未知: 3 },
    {},
    [],
    null,
  ]) {
    assert.throws(() => reload({ ...w, limits } as World));
  }
  assert.equal(setLimit(w, "赤狐"), "");
  assert.equal(w.limits, undefined);
});
test("跨園遷入整個家系須有足額名額，拒絕不動兩園資金", () => {
  const w = family();
  assert.equal(setLimit(w.peers![0], "赤狐", 2), "");
  const before = reload(w);
  assert.match(prepare(w, 1, 3).error, /接收園.*族群上限/);
  assert.deepEqual(w, before);
  setLimit(w.peers![0], "赤狐", 3);
  const target = reload(prepare(w, 1, 3).world!);
  assert.equal(census(target, "赤狐").used, 3);
  assert.equal(target.limits!.赤狐, 3);
  assert.equal(target.peers![0].limits, undefined);
});

test("已用餐保留剩餘飽足時間，遷園不帶走未付款的餐單", () => {
  const w = family();
  w.animals[0].mealPlan = 137;
  w.animals[1].mealPlan = -1;
  const offer = prepare(w, 1, 3);
  assert.equal(offer.error, "");
  const moved = reload(offer.world!);
  assert.equal(moved.animals[0].mealPlan,137);
  assert.equal(moved.animals[1].mealPlan,undefined);
  assert.equal(w.animals[1].mealPlan,-1);
});

import { toggleDepot } from "../src/depot.ts";
import { requestPack, reservePack, balance } from "../src/pantry.ts";
test("搬家釋出原園預留的加強餐，食材不隨個體複製",()=>{
  const w=family();
  assert.equal(toggleDepot(w),"");
  assert.equal(requestPack(w,"魚料"),"");
  for(let i=0;i<30;i++)tick(w);
  assert.equal(reservePack(w,"魚料"),3);
  const offer=prepare(w,1,3);
  assert.equal(offer.error,"");
  const next=reload(offer.world!);
  assert.equal(balance(next.peers![0],"魚料").free,4);
  assert.equal(balance(next,"魚料").free,0);
  assert.ok(next.animals.every(a=>!a.pantryMeal && !a.mealPlan));
});
