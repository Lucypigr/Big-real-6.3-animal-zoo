import { survey } from "../src/survey.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  demo,
  fresh,
  edit,
  tick,
  visibleAnimals,
  type World,
} from "../src/world.ts";
import {
  openWard,
  closeWard,
  obstacle,
  protectedContact,
  protection,
} from "../src/ward.ts";
import { recruit, request, shift, prioritizeVisit } from "../src/vet.ts";
import { decode } from "../src/archive.ts";
import { begin } from "../src/family.ts";
import { openLedger } from "../src/finance.ts";

const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const run = (w: World, n: number) => {
  while (n-- > 0) tick(w);
};
test("同一棲地兩隻實地巡診，封閉觀景和配對，斷糧後重新觀察與解除", () => {
  let w = demo();
  openLedger(w);
  assert.equal(visibleAnimals(w, 52).length, 1);
  assert.ok(openWard(w, 1));
  recruit(w);
  const cash = w.cash;
  assert.equal(openWard(w, 1), "");
  assert.equal(w.cash, cash - 80);
  assert.ok(openWard(w, 2));
  assert.equal(w.cash, cash - 80);
  assert.equal(visibleAnimals(w, 52).length, 0);
  assert.match(begin(w, 1, 2), /休養區/);
  assert.ok(closeWard(w));
  run(w, 600);
  w = load(w);
  assert.equal(w.vet!.ward!.examined.length, 1);
  for (let i = 0; i < 1400 && w.vet!.ward!.stable < 100; i++) tick(w);
  assert.equal(w.vet!.ward!.stable, 100);
  assert.equal(w.vet!.checks, 2);
  const tray = w.land.findIndex((c) => c.type === "食臺");
  w.land[tray].stock = 0;
  run(w, 10);
  assert.equal(w.vet!.ward!.stable, 0);
  assert.match(obstacle(w), /補足/);
  assert.equal(edit(w, tray, "補料"), "");
  run(w, 200);
  w = load(w);
  assert.equal(closeWard(w), "");
  assert.ok(closeWard(w));
  assert.ok(protectedContact(w, 2));
  w = load(w);
  run(w, protection);
  assert.equal(protectedContact(w, 2), false);
  assert.equal(load(w).vet!.clearance, undefined);
});
test("取消保留既有預約，資金不足和錯誤名單不扣款", () => {
  const w = demo();
  recruit(w);
  request(w, 1);
  const cash = w.cash;
  w.cash = 79;
  assert.match(openWard(w, 2), /經費/);
  assert.equal(w.cash, 79);
  w.cash = cash;
  assert.ok(openWard(w, 999));
  assert.equal(openWard(w, 1), "");
  assert.deepEqual(w.vet!.orders, [1, 2]);
  shift(w);
  assert.match(obstacle(w), /值班/);
  assert.equal(closeWard(w, true), "");
  assert.deepEqual(load(w).vet!.orders, [1]);
  assert.equal(w.cash, cash - 80);
});
test("休養防止棲熱接觸，仍會因失衡生病，取消後再度暴露", () => {
  const w = fresh();
  edit(w, 50, "赤狐");
  edit(w, 51, "赤狐");
  recruit(w);
  shift(w);
  for (const a of w.animals) {
    a.action = "休息";
    a.timer = 400;
  }
  w.animals[0].health = 91;
  w.animals[0].hunger = 95;
  assert.equal(openWard(w, 1), "");
  run(w, 200);
  assert.equal(w.vet!.cases[1].source, 0);
  assert.equal(w.vet!.cases[2], undefined);
  closeWard(w, true);
  run(w, 100);
  assert.equal(load(w).vet!.cases[2].source, 1);
});
test("存檔拒絕不存在的病患、預支的觀察與結案防護", () => {
  const w = demo();
  recruit(w);
  openWard(w, 1);
  for (const change of [
    { ids: [3] },
    { ids: [1, 1] },
    { examined: [1, 2] },
    { stable: 100 },
    { queued: [3] },
    { duration: 10 },
  ]) {
    const copy = structuredClone(w);
    Object.assign(copy.vet!.ward!, change);
    assert.throws(() => load(copy));
  }
  w.vet!.clearance = { 1: 1000 };
  assert.throws(() => load(w));
});

test("檢疫熱圖區分來源病例、接觸警示、保護和二次病例", () => {
  const w = fresh();
  edit(w, 50, "赤狐");
  edit(w, 51, "赤狐");
  recruit(w);
  shift(w);
  for (const a of w.animals) {
    a.action = "休息";
    a.timer = 350;
  }
  w.animals[0].health = 91;
  w.animals[0].hunger = 95;
  run(w, 100);
  const readings = () => survey(w, "檢疫");
  assert.deepEqual(
    readings().map((r) => r.level),
    [3, 2],
  );
  assert.match(readings()[1].detail, /鄰近病例 #1/);
  assert.equal(openWard(w, 2), "");
  assert.equal(readings()[1].level, 1);
  assert.equal(closeWard(w, true), "");
  run(w, 100);
  assert.match(readings()[1].detail, /棲熱 · 接觸 #1/);
});

test("提前休養區排單再讀檔，取消時只撤回區內新增的預約", () => {
  const w = demo();
  recruit(w);
  assert.equal(request(w, 1), "");
  assert.equal(openWard(w, 1), "");
  assert.equal(prioritizeVisit(w, 2), "");
  const saved = load(w);
  assert.deepEqual(saved.vet!.orders, [2, 1]);
  assert.deepEqual(saved.vet!.ward!.queued, [2]);
  assert.equal(closeWard(saved, true), "");
  assert.deepEqual(load(saved).vet!.orders, [1]);
});
