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
