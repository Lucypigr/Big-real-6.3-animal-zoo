import {quoteWard} from "../src/ward.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { fresh, gate, hire, tick, upkeep, type World } from "../src/world.ts";
import { coalForest, expand } from "../src/blueprint.ts";
import {
  commission,
  covered,
  duration,
  establish,
  exhibit,
  reserve,
  supplies,
} from "../src/institute.ts";
import { newPark } from "../src/regions.ts";
import { borrow, openLedger, statement } from "../src/finance.ts";
import { startWatch, riskRate } from "../src/safety.ts";
import { recruit, request } from "../src/vet.ts";
import { upgrade, breaker, network } from "../src/utilities.ts";
import {
  cancelStudy,
  delay,
  discovered,
  install,
  train,
  launch,
  studyTime,
  type Discipline,
} from "../src/research.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-31" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
function park() {
  const w = expand(fresh(), 0, false, coalForest).world!;
  w.open = true;
  hire(w, true);
  openLedger(w);
  assert.equal(establish(w), "");
  assert.equal(exhibit(w, "楔齒龍"), "");
  assert.equal(install(w), "");
  return w;
}
function complete(w: World, topic: Discipline) {
  assert.equal(launch(w, topic), "");
  run(w, studyTime(w, topic));
  assert.ok(discovered(w, topic));
  assert.equal(w.research!.current, undefined);
  assert.deepEqual(load(w), w);
}
test("研究須有設備、專長與真實解說紀錄，重送不扣款，完成後同域觀賞也帶來學習", () => {
  const w = park(),
    s = w.institute!;
  assert.ok(install(fresh()));
  assert.ok(install(w));
  assert.match(launch(w, "醫療"), /前置/);
  assert.match(launch(w, "生態"), /專長/);
  assert.equal(train(w, "自然教育員"), "");
  assert.ok(train(w, "自然教育員"));
  const before = structuredClone(w);
  assert.match(launch(w, "生態"), /遊客/);
  assert.deepEqual(w, before);
  run(w, 600);
  assert.ok(s.cases[0].lessons > 0);
  assert.equal(covered(w, "基龍"), false);
  const money = w.cash;
  assert.equal(launch(w, "生態"), "");
  assert.ok(launch(w, "生態"));
  assert.equal(w.cash, money - 85);
  run(w, 60);
  w.research!.current!.paused = true;
  run(w, 50);
  assert.equal(s.materials, 4);
  const copy = load(w);
  assert.equal(copy.research!.current!.progress, 60);
  copy.research!.current!.paused = false;
  run(copy, 59);
  assert.equal(copy.institute!.materials, 3);
  assert.equal(covered(copy, "基龍"), false);
  tick(copy);
  assert.equal(covered(copy, "基龍"), true);
  assert.equal(covered(copy, "錦鯉"), false);
  assert.equal(copy.research!.completed[0].at, 770);
  run(copy, 340);
  assert.ok(
    copy.institute!.cases.some((c) => c.species === "基龍" && c.lessons),
  );
  assert.ok(launch(copy, "生態"));
  assert.equal(copy.finance!.totals.research, 260 + 120 + 65 + 85);
  assert.equal(statement(copy)!.unclassified, 0);
});
test("取消不退款，停電和缺耗材各自中止進度，復供補貨及多次讀檔只複核一次", () => {
  let w = park();
  train(w, "自然教育員");
  run(w, 300);
  assert.equal(upgrade(w, 0), "");
  for (let i = 0; i < 4; i++) {
    const cash = w.cash;
    assert.equal(launch(w, "生態"), "");
    assert.equal(cancelStudy(w), "");
    assert.ok(cancelStudy(w));
    assert.equal(w.cash, cash - 85);
  }
  assert.equal(w.institute!.materials, 1);
  assert.equal(launch(w, "生態"), "");
  run(w, 15);
  assert.equal(breaker(w), "");
  run(w, 50);
  assert.match(delay(w), /停機/);
  w = load(w);
  assert.equal(w.research!.current!.progress, 15);
  assert.equal(breaker(w), "");
  run(w, 95);
  assert.match(delay(w), /待補貨/);
  assert.equal(w.research!.current!.progress, 60);
  assert.equal(supplies(w), "");
  tick(w);
  assert.equal(w.institute!.materials, 4);
  w = load(load(w));
  run(w, 59);
  assert.equal(w.institute!.materials, 4);
  assert.equal(w.research!.cancelled, 4);
  assert.ok(discovered(w, "生態"));
});
test("設施從補給解鎖，安全與環保實際節省維護、門閂損耗和管網負載", () => {
  const w = park();
  train(w, "技術研究員");
  assert.match(launch(w, "設施"), /補給/);
  assert.equal(startWatch(w), "");
  run(w, 600);
  const cost = upkeep(w);
  assert.ok(w.keeper!.delivered && w.watch!.rounds);
  complete(w, "設施");
  assert.equal(upkeep(w), cost - Math.floor((cost - 20) / 10));
  const control = structuredClone(w);
  complete(w, "安全");
  run(control, 180);
  assert.equal(riskRate(control) - riskRate(w), 1);
  assert.match(launch(w, "環保"), /水電/);
  upgrade(w, 0);
  run(w, 100);
  supplies(w);
  const draw = () => {
    const s = network(w)!.byCell.get(gate)!;
    return [s.water, s.power];
  };
  assert.deepEqual(draw(), [3, 5]);
  const forecast = structuredClone(w);
  complete(w, "環保");
  run(forecast, 200);
  assert.deepEqual(draw(), [1, 3]);
  run(w, 100);
  run(forecast, 100);
  assert.ok(w.utilities!.billed < forecast.utilities!.billed);
});
test("醫療與遺傳須有現場診察及交接，委託只縮短時間，檢疫和保育點消耗仍有效", () => {
  const w = park();
  borrow(w, 1800);
  train(w, "自然教育員");
  train(w, "保育專員");
  run(w, 400);
  complete(w, "生態");
  assert.match(launch(w, "醫療"), /診察/);
  recruit(w);
  assert.equal(request(w, 1), "");
  for (let i = 0; i < 1200 && !w.vet!.checks; i++) tick(w);
  assert.ok(w.vet!.checks);
  assert.equal(quoteWard(w,1).duration,200);
  complete(w, "醫療");
  assert.equal(quoteWard(w,1).duration,150);
  supplies(w);
  assert.match(launch(w, "遺傳"), /交接/);
  const task = (t: "救援" | "檢疫" | "康復") => {
    assert.equal(commission(w, "赤狐", t), "");
    const time = w.institute!.current!.due! - w.time;
    run(w, time);
    return time;
  };
  assert.equal(task("救援"), 90);
  assert.ok(reserve(w, "放歸"));
  assert.equal(task("檢疫"), 53);
  if (w.institute!.current!.phase === "待治療") assert.equal(task("康復"), 75);
  assert.equal(reserve(w, "放歸"), "");
  assert.equal(duration(w, "楔齒龍", "培育"), 150);
  const points = w.institute!.points;
  assert.equal(launch(w, "遺傳"), "");
  assert.equal(w.institute!.points, points - 1);
  run(w, 240);
  assert.equal(duration(w, "楔齒龍", "培育"), 113);
  assert.equal(duration(w, "楔齒龍", "發掘"), 120);
  assert.deepEqual(load(w), w);
});
test("快速研究沙盒縮短兩階段時間，舊園不加分析室，拒絕偽造進度與先修", () => {
  const w = newPark("沙盒", 0, 0, 900, ["快速研究"]);
  assert.equal(studyTime(w, "遺傳"), 120);
  const legacy = fresh(),
    f = openLedger(legacy);
  run(legacy, 700);
  for (const row of [f.totals, ...f.days, ...f.months]) {
    Reflect.deleteProperty(row, "disaster");
    Reflect.deleteProperty(row, "cable");
  }
  const migrated = load(legacy);
  assert.equal("research" in migrated, false);
  assert.equal(migrated.finance!.totals.disaster, 0);
  assert.equal(statement(migrated)!.delta("cable"), 0);
  assert.deepEqual(load(migrated), migrated);
  const ref = park();
  run(ref, 300);
  train(ref, "自然教育員");
  launch(ref, "生態");
  run(ref, 30);
  for (const alter of [
    (u: World) => (u.research!.current!.progress = 31),
    (u: World) => (u.research!.current!.second = true),
    (u: World) => (u.research!.current!.topic = "遺傳"),
    (u: World) => (u.research!.roles = []),
    (u: World) => (u.research!.expenses = 0),
  ]) {
    const bad = structuredClone(ref);
    alter(bad);
    assert.throws(() => load(bad));
  }
});

test("分析室與物種委託並行，共用同一庫存，保留立案依據並拒收超出實測的記錄", () => {
  const w = park();
  train(w, "自然教育員");
  run(w, 400);
  const recorded = w.institute!.cases[0].lessons;
  assert.equal(launch(w, "生態"), "");
  assert.equal(commission(w, "赤狐", "救援"), "");
  assert.equal(w.institute!.materials, 3);
  run(w, 120);
  assert.equal(w.institute!.materials, 2);
  assert.equal(w.institute!.current!.phase, "待檢疫");
  assert.equal(w.research!.completed[0].sample, recorded);
  const other = load(w);
  other.research!.completed[0].sample = w.views + 1;
  assert.throws(() => load(other));
});
