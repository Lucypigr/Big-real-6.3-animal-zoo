import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { fresh, hire, tick, upkeep, type World } from "../src/world.ts";
import { forecast } from "../src/forecast.ts";
import { coalForest, expand } from "../src/blueprint.ts";
import { found, remit, visit } from "../src/federation.ts";
import { borrow, openLedger, statement } from "../src/finance.ts";
import { grant, grantTick, status, setPolicy } from "../src/alliance.ts";
import {
  commission,
  duration,
  establish,
  exhibit,
  nextTask,
  reserve,
  supplies,
} from "../src/institute.ts";
import { receive } from "../src/transfer.ts";
import { discovered, install, train, launch } from "../src/research.ts";
import { breaker, upgrade } from "../src/utilities.ts";

const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-31" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
function finishIntake(w: World, n: "赤狐" | "錦鯉" = "赤狐") {
  while (nextTask(w, n)) {
    if (!w.institute!.materials) assert.equal(supplies(w), "");
    assert.equal(commission(w, n, nextTask(w, n)!), "");
    run(w, w.institute!.current!.due! - w.time);
  }
  assert.equal(w.institute!.current!.phase, "可安置");
}
function group() {
  const w = fresh();
  assert.equal(found(w, 1), "");
  assert.equal(establish(w), "");
  assert.equal(establish(w.peers![0]), "");
  return w;
}
function published() {
  const w = expand(fresh(), 0, false, coalForest).world!;
  hire(w, true);
  w.open = true;
  openLedger(w);
  establish(w);
  exhibit(w, "楔齒龍");
  install(w);
  train(w, "技術研究員");
  run(w, 600);
  assert.equal(launch(w, "設施"), "");
  run(w, 160);
  assert.ok(discovered(w, "設施"));
  assert.equal(found(w, 1), "");
  const dest = visit(w, 1)!;
  assert.equal(establish(dest), "");
  assert.equal(install(dest), "");
  return dest;
}
test("原研園暫停且保留樣本，接收園按專長、耗材及供電複核，半時生效，不可轉抄", () => {
  let w = published();
  const source = structuredClone(w.peers![0]);
  assert.match(launch(w, "設施", 0), /專長/);
  train(w, "技術研究員");
  assert.match(launch(w, "設施"), /補給/);
  assert.equal(upgrade(w, 0), "");
  assert.equal(launch(w, "設施", 0), "");
  assert.ok(launch(w, "設施", 0));
  assert.equal(w.research!.current!.duration, 80);
  run(w, 40);
  breaker(w);
  run(w, 30);
  w = load(w);
  assert.equal(w.research!.current!.progress, 40);
  assert.equal(w.institute!.materials, 4);
  const original = upkeep(w);
  breaker(w);
  run(w, 40);
  assert.equal(w.institute!.materials, 3);
  assert.equal(w.research!.completed[0].source, 0);
  assert.equal(upkeep(w), original - Math.floor(original / 10));
  assert.deepEqual(w.peers![0], source);
  assert.equal(found(w, 2), "");
  w = visit(load(w), 2)!;
  establish(w);
  install(w);
  train(w, "技術研究員");
  assert.match(launch(w, "設施", 1), /來源園/);
  assert.equal(launch(w, "設施", 0), "");
  assert.equal(
    load(w).research!.current!.sample,
    source.research!.completed[0].sample,
  );
});
test("按日自動撥款保留兩園獨立時間及雙邊帳目，預測不動用實際金流", () => {
  let w = group();
  for (let i = 0; i < 8; i++) assert.equal(remit(w, w.peers![0], "資金"), "");
  const low = w.cash;
  assert.equal(low, 540);
  install(w);
  assert.equal(w.cash, 420);
  w = visit(load(w), 1)!;
  assert.equal(grant(w, w.peers![0], 1500), "");
  const state = structuredClone(w);
  assert.ok(forecast(w).every((r) => r.grant === 500));
  assert.deepEqual(w, state);
  run(w, 599);
  assert.equal(w.peers![0].cash, 420);
  w = load(w);
  tick(w);
  grantTick(w);
  assert.equal(w.district!.grant!.paid, 500);
  assert.equal(w.peers![0].cash, 920);
  assert.equal(w.peers![0].time, 0);
  assert.equal(statement(w)!.delta("sent"), 500);
  assert.equal(statement(w.peers![0])!.delta("received"), 500);
  assert.equal(statement(w)!.closing, w.cash);
  assert.equal(statement(w.peers![0])!.closing, 920);
  assert.equal(status(w, w.peers![0]), "對方資金充足");
  run(w, 600);
  assert.equal(load(w).district!.grant!.paid, 500);
});
test("未清貸款或餘額不足會暫緩撥款；一般老存檔與未設定的聯營園不自動啟用", () => {
  const old = fresh();
  openLedger(old);
  run(old, 800);
  assert.deepEqual(load(old), old);
  assert.ok(setPolicy(old, "考察增援"));
  const w = group(),
    to = w.peers![0];
  assert.deepEqual(load(w), w);
  grant(w, to, 1500);
  for (let i = 0; i < 6; i++) remit(w, to, "資金");
  assert.match(status(w, to), /自留/);
  borrow(w, 600);
  assert.match(status(w, to), /借款/);
  run(w, 600);
  assert.equal(load(w).district!.grant!.paid, 0);
});
test("增援依個別園區設定，只影響新委託，成本入科研且不會回溯既有期限", () => {
  const w = group(),
    other = w.peers![0];
  assert.equal(setPolicy(w, "救護增援"), "");
  assert.equal(duration(w, "赤狐", "救援"), 68);
  assert.equal(duration(w, "異齒龍", "發掘"), 120);
  assert.equal(duration(other, "赤狐", "救援"), 90);
  const cash = w.cash;
  assert.equal(commission(w, "赤狐", "救援"), "");
  assert.equal(cash - w.cash, 80);
  assert.equal(w.finance!.totals.research, 340);
  setPolicy(w, "考察增援");
  assert.equal(load(w).institute!.current!.due, 68);
  assert.equal(duration(w, "異齒龍", "發掘"), 90);
  run(w, 68);
  assert.equal(w.institute!.current!.phase, "待檢疫");
  assert.equal(duration(w, "赤狐", "檢疫"), 70);
});
test("跨園聯合保育必須再檢疫，交接只分原有兩點，禁止移作展示及重複領取", () => {
  let w = group();
  finishIntake(w);
  const before = w.cash;
  assert.equal(remit(w, w.peers![0], "聯合保育"), "");
  assert.equal(w.cash, before - 130);
  assert.equal(w.institute!.points, 0);
  w = visit(load(w), 1)!;
  assert.ok(reserve(w, "放歸"));
  assert.equal(w.institute!.current!.sponsor, 0);
  finishIntake(w);
  w = load(w);
  assert.match(receive(w, 50), /聯合保育/);
  assert.ok(remit(w, w.peers![0], "轉運"));
  assert.ok(reserve(w, "保護區"));
  assert.equal(reserve(w, "放歸"), "");
  assert.ok(reserve(w, "放歸"));
  assert.equal(w.institute!.points, 1);
  assert.equal(w.peers![0].institute!.points, 1);
  assert.equal(w.peers![0].district!.pledges![0].finished, w.time);
  w = visit(load(w), 0)!;
  finishIntake(w);
  assert.match(remit(w, w.peers![0], "聯合保育"), /限一次/);
  assert.equal(remit(w, w.peers![0], "轉運"), "");
  assert.deepEqual(load(w), w);
});
test("拒收偽造來源、樣本、保育委託、政策與自動撥款的存檔", () => {
  const w = published();
  train(w, "技術研究員");
  launch(w, "設施", 0);
  grant(w, w.peers![0], 500);
  finishIntake(w);
  assert.equal(remit(w, w.peers![0], "聯合保育"), "");
  assert.deepEqual(load(w), w);
  for (const alter of [
    (p: World) => (p.research!.completed[0].source = 3),
    (p: World) => p.research!.completed[0].sample++,
    (p: World) => (p.district!.grant!.paid = 500),
    (p: World) => (p.district!.grant!.to = 1),
    (p: World) => Reflect.set(p.district!, "policy", "偽造"),
    (p: World) => delete p.peers![0].institute!.current!.sponsor,
    (p: World) => (p.district!.pledges![0].finished = 5),
    (p: World) => p.district!.pledges!.push(p.district!.pledges![0]),
  ]) {
    const bad = structuredClone(w);
    alter(bad);
    assert.throws(() => load(bad));
  }
});
test("家養錦鯉跨園重檢後只能轉交保護區，點數與履歷跨園留存", () => {
  let w = group();
  finishIntake(w, "錦鯉");
  assert.equal(remit(w, w.peers![0], "聯合保育"), "");
  w = visit(load(w), 1)!;
  finishIntake(w, "錦鯉");
  assert.match(reserve(w, "放歸"), /保護區/);
  assert.equal(w.institute!.points, 0);
  assert.equal(reserve(w, "保護區"), "");
  const home = visit(load(w), 0)!;
  assert.equal(home.district!.pledges![0].species, "錦鯉");
  assert.equal(home.institute!.points, 1);
  assert.equal(home.peers![0].institute!.points, 1);
});

import {
  enqueueStudy,
  editStudyQueue,
  nextStudy,
  ready,
} from "../src/research.ts";

test("合作候補保留本園編號零，跨園存讀、暫停、補貨與複核各扣一次", () => {
  let w = published();
  const cash = w.cash;
  assert.equal(enqueueStudy(w, "生態"), "");
  assert.equal(enqueueStudy(w, "設施", 0), "");
  assert.ok(enqueueStudy(w, "設施"));
  assert.equal(editStudyQueue(w, "設施", true), "");
  assert.match(ready(w, "設施"), /專長/);
  run(w, 10);
  assert.equal(w.cash, cash);
  assert.equal(w.institute!.materials, 5);
  const frozen = structuredClone(w.research);
  const source = visit(load(w), 0)!;
  run(source, 50);
  assert.deepEqual(source.peers![0].research, frozen);
  w = visit(load(source), 1)!;
  assert.equal(w.research!.queueSources!.設施, 0);
  assert.equal(train(w, "技術研究員"), "");
  w.research!.holdQueue = true;
  assert.equal(nextStudy(w), undefined);
  delete w.research!.holdQueue;
  w.institute!.materials = 0;
  run(w, 5);
  assert.equal(nextStudy(w), undefined);
  assert.equal(supplies(w), "");
  assert.equal(editStudyQueue(w, "生態", true), "");
  assert.equal(nextStudy(w), "設施");
  const start = w.cash;
  run(w, 41);
  assert.equal(w.cash, start - 100);
  assert.equal(w.institute!.materials, 4);
  assert.equal(w.research!.current!.source, 0);
  assert.equal(w.research!.current!.progress, 40);
  assert.equal(w.research!.queueSources, undefined);
  assert.deepEqual(w.research!.queue, ["生態"]);
  w = load(w);
  run(w, 40);
  assert.equal(w.institute!.materials, 3);
  assert.equal(w.research!.completed[0].source, 0);
  assert.equal(w.research!.completed[0].duration, 80);
  assert.deepEqual(load(w), w);
});

test("禁止捏造合作來源、自我引進與轉抄，取消後可重新選擇來源", () => {
  let w = published();
  assert.ok(enqueueStudy(w, "設施", 1));
  assert.ok(enqueueStudy(w, "醫療", 0));
  assert.ok(enqueueStudy(w, "設施", 3));
  assert.equal(enqueueStudy(w, "設施", 0), "");
  const before = structuredClone(w);
  for (const sources of [
    null,
    [],
    {},
    { 設施: 1 },
    { 設施: 3 },
    { 設施: "0" },
    { 醫療: 0 },
    { 設施: 0, 生態: 0 },
  ]) {
    const bad = structuredClone(w);
    Object.assign(bad.research!, { queueSources: sources });
    assert.throws(() => load(bad));
  }
  assert.equal(train(w, "技術研究員"), "");
  assert.match(launch(w, "設施", 2), /來源不同/);
  assert.equal(editStudyQueue(w, "設施"), "");
  assert.equal(w.research!.queueSources, undefined);
  assert.equal(w.institute!.materials, before.institute!.materials);
  assert.equal(enqueueStudy(w, "設施", 0), "");
  assert.equal(launch(w, "設施"), "");
  run(w, 80);
  assert.equal(found(w, 2), "");
  w = visit(load(w), 2)!;
  establish(w);
  install(w);
  assert.match(enqueueStudy(w, "設施", 1), /原始成果/);
  assert.equal(enqueueStudy(w, "設施", 0), "");
  w.research!.queueSources!.設施 = 1;
  assert.throws(() => load(w));
});
