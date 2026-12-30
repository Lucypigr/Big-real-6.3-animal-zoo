import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, tick, type World } from "../src/world.ts";
import {
  commission,
  establish,
  nextTask,
  reserve,
  supplies,
} from "../src/institute.ts";
import { respond, stopSurvey, support } from "../src/monitor.ts";
import { decode } from "../src/archive.ts";
import { openLedger } from "../src/finance.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function until(w: World, p: () => boolean) {
  for (let i = 0; i < 900 && !p(); i++) tick(w);
  assert.ok(p());
}
function rescued(n: "赤狐" | "錦鯉" = "赤狐") {
  const w = fresh();
  openLedger(w);
  establish(w);
  while (w.institute!.current?.phase !== "可安置") {
    const t = nextTask(w, n)!;
    assert.equal(commission(w, n, t), "");
    until(w, () => !w.institute!.current!.due);
  }
  return w;
}
test("放歸追蹤三輪、補貨、存讀、行動成本與單次保育點", () => {
  let w = rescued();
  const s = w.institute!,
    cash = w.cash;
  assert.equal(reserve(w, "放歸", true), "");
  assert.equal(cash - w.cash, 60);
  assert.equal(s.points, 2);
  assert.equal(w.animals.length, 0);
  assert.ok(respond(w, "食源調查"));
  for (let i = 0; i < 3; i++) {
    until(w, () => !w.institute!.monitor!.live!.remaining);
    w = load(w);
    const m = w.institute!.monitor!.live!;
    if (!w.institute!.materials) {
      const before = structuredClone(w);
      assert.ok(respond(w, m.signal));
      assert.deepEqual(w, before);
      assert.equal(supplies(w), "");
    }
    const paid = w.cash;
    assert.equal(respond(w, m.signal), "");
    assert.equal(paid - w.cash, 25);
    assert.ok(respond(w, m.signal));
  }
  assert.equal(load(w).institute!.points, 3);
  assert.equal(w.institute!.monitor!.last!.score, 100);
  assert.equal(w.institute!.monitor!.completed, 1);
  w.institute!.monitor!.last!.records[1].score = 90;
  assert.throws(() => load(w));
});
test("保護區不得野放。資金不足保留原案，取消不退費不重複交接", () => {
  const w = rescued("錦鯉");
  const cash = w.cash;
  assert.ok(reserve(w, "放歸", true));
  w.cash = 59;
  assert.ok(reserve(w, "保護區", true));
  w.cash = cash;
  assert.equal(reserve(w, "保護區", true), "");
  tick(w);
  assert.equal(stopSurvey(w), "");
  assert.ok(stopSurvey(w));
  assert.equal(load(w).institute!.monitor!.aborted, 1);
  assert.equal(w.institute!.points, 2);
  assert.equal(w.cash, cash - 60);
});
test("誤判後額外調查可補救，六次未達標不給獎，拒絕預支回報", () => {
  for (const recover of [true, false]) {
    let w = rescued();
    reserve(w, "放歸", true);
    supplies(w);
    const early = structuredClone(w);
    early.institute!.monitor!.live!.remaining = 0;
    assert.throws(() => load(early));
    for (let i = 0; i < 6 && w.institute!.monitor!.live; i++) {
      until(w, () => !w.institute!.monitor!.live!.remaining);
      const m = w.institute!.monitor!.live!;
      assert.equal(
        respond(
          w,
          recover && i > 0 ? m.signal : support.find((v) => v !== m.signal)!,
        ),
        "",
      );
      w = load(w);
    }
    assert.equal(w.institute!.points, recover ? 3 : 2);
    assert.equal(w.institute!.monitor!.last!.records.length, recover ? 4 : 6);
  }
});

import { enrollRange, intervene, rangeReport } from "../src/range.ts";
import { breaker, upgrade } from "../src/utilities.ts";
function ready() {
  const w = rescued();
  assert.equal(reserve(w, "放歸", true), "");
  assert.equal(enrollRange(w), "需先成功完成一次保育追蹤");
  supplies(w);
  for (let d = 0; d < 3; d++) {
    until(w, () => !w.institute!.monitor!.live!.remaining);
    assert.equal(respond(w, w.institute!.monitor!.live!.signal), "");
  }
  return w;
}
test("年度登記、停電或耗材不足不扣款，復電後每日只派一次", () => {
  const w = ready();
  assert.equal(upgrade(w, 0), "");
  breaker(w);
  const before = structuredClone(w);
  assert.match(enrollRange(w), /水電/);
  assert.deepEqual(w, before);
  breaker(w);
  const cash = w.cash;
  w.cash = 49;
  assert.match(enrollRange(w), /需要/);
  w.cash = cash;
  assert.equal(enrollRange(w), "");
  assert.ok(enrollRange(w));
  breaker(w);
  assert.match(intervene(w, "恢復食源"), /水電/);
  for (let n = 0; n < 600; n++) tick(w);
  const study = w.institute!.monitor!.range!;
  assert.equal(rangeReport(study, w.time, w.institute!.seed).rows.length, 1);
  breaker(w);
  const suppliesBefore = w.institute!.materials;
  w.institute!.materials = 0;
  assert.match(intervene(w, "修復庇護"), /耗材/);
  w.institute!.materials = suppliesBefore;
  const paid = w.cash;
  assert.equal(intervene(w, "修復庇護"), "");
  assert.ok(intervene(w, "清理通道"));
  assert.equal(w.cash, paid - 30);
  assert.equal(load(w).institute!.materials, suppliesBefore - 1);
  study.orders.push({ ...study.orders[0] });
  assert.throws(() => load(w));
  study.orders.pop();
  study.orders[0].day++;
  assert.throws(() => load(w));
});
test("結算前一刻存讀與同案防重，錯誤回應後能恢復", () => {
  let w = ready();
  assert.equal(supplies(w), "");
  assert.equal(enrollRange(w), "");
  const s = w.institute!,
    study = s.monitor!.range!;
  let missed = false;
  for (let day = 0; day < 12; day++) {
    const r = rangeReport(study, w.time, s.seed);
    if (r.issue) {
      const action = missed
        ? r.issue
        : r.issue === "恢復食源"
          ? "修復庇護"
          : "恢復食源";
      assert.equal(intervene(w, action), "");
      missed = true;
    }
    for (let i = 0; i < (day === 11 ? 599 : 600); i++) tick(w);
  }
  const before = s.points;
  const copy = load(w);
  tick(w);
  tick(copy);
  assert.deepEqual(w, copy);
  assert.equal(s.points, before + 1);
  w = load(w);
  tick(w);
  assert.ok(intervene(w, "清理通道"));
  assert.ok(enrollRange(w));
  assert.equal(w.institute!.points, before + 1);
  w.institute!.monitor!.range!.prior++;
  assert.throws(() => load(w));
});

import { skyAt, enableClimate } from "../src/climate.ts";
test("有霧時整段時間禁止派遣，霧散後同日可派", () => {
  const w = ready();
  assert.equal(enrollRange(w), "");
  enableClimate(w);
  let day = 0;
  while ((day + 1) * 600 <= w.time) day++;
  const t = (day + 1) * 600;
  for (let i = 0; i < 1000; i++) {
    w.climate!.seed = i;
    if (skyAt(w.climate!, t).weather === "晨霧") break;
  }
  while (w.time < t) tick(w);
  const cash = w.cash;
  for (let n = 0; n < 4; n++) {
    assert.match(intervene(w, "清理通道"), /天候/);
    tick(w);
  }
  assert.equal(w.cash, cash);
  while (w.time < t + 100) tick(w);
  assert.equal(intervene(w, "清理通道"), "");
});
test("同時進行第二案交接不替換年度個體，跨年保留已發點數", () => {
  const w = ready(),
    s = w.institute!;
  assert.equal(enrollRange(w), "");
  const r = s.monitor!.range!;
  for (let i = 0; i < 2; i++) assert.equal(supplies(w), "");
  while (s.current?.phase !== "可安置") {
    assert.equal(commission(w, "錦鯉", nextTask(w, "錦鯉")!), "");
    until(w, () => !s.current!.due);
  }
  assert.equal(reserve(w, "保護區", true), "");
  for (let i = 0; i < 3; i++) {
    until(w, () => !s.monitor!.live!.remaining);
    assert.equal(respond(w, s.monitor!.live!.signal), "");
  }
  assert.match(enrollRange(w), /等待|請等/);
  assert.equal(load(w).institute!.monitor!.range!.species, "赤狐");
  const points = s.points;
  while (w.time < r.start + 7200) {
    const issue = rangeReport(r, w.time, s.seed).issue;
    if (issue) assert.equal(intervene(w, issue), "");
    const next = r.start + (Math.floor((w.time - r.start) / 600) + 1) * 600;
    while (w.time < next) tick(w);
  }
  assert.equal(s.points, points + 1);
  if (!s.materials) supplies(w);
  assert.equal(enrollRange(w), "");
  const restored = load(w).institute!;
  assert.equal(restored.monitor!.range!.prior, 1);
  assert.equal(restored.monitor!.range!.species, "錦鯉");
  assert.equal(restored.points, points + 1);
});
