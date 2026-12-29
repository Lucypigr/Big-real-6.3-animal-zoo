import test from "node:test";
import assert from "node:assert/strict";
import { demo, tick, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { drill, disasterTick, toggleDisasters } from "../src/hazards.ts";
import { alarm, riskRate, startWatch } from "../src/safety.ts";
import { breaker, lifespan, upgrade } from "../src/utilities.ts";
import {
  beginLog,
  investigate,
  retrofit,
  installed,
} from "../src/incidents.ts";

const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const run = (w: World, n: number) => {
  while (n-- > 0) tick(w);
};
const until = (w: World, goal: () => boolean) => {
  for (let n = 0; n < 7200 && !goal(); n++) tick(w);
  assert.ok(goal());
};
function storm() {
  const w = demo();
  drill(w);
  run(w, 300);
  assert.ok(!("incidents" in load(w)));
  assert.equal(beginLog(w), "");
  assert.ok(beginLog(w));
  assert.equal(w.incidents!.history.length, 1);
  assert.equal(w.incidents!.history[0].people, w.hazards!.last!.exposed);
  return w;
}
test("事故簿只採結案證據，拒絕重付；水電停機、新警報中止進度，修復與重載續查", () => {
  const w = storm();
  assert.equal(upgrade(w, 0), "");
  assert.ok(investigate(w, "風暴", 299));
  assert.ok(investigate(w, "門閂", 300));
  const cash = w.cash;
  assert.equal(investigate(w, "風暴", 300), "");
  assert.ok(investigate(w, "風暴", 300));
  assert.ok(retrofit(w, "風暴"));
  assert.equal(w.cash, cash - 60);
  run(w, 30);
  breaker(w);
  run(w, 30);
  assert.equal(w.incidents!.studies.風暴!.work, 30);
  const r = load(w);
  breaker(r);
  drill(r);
  run(r, 299);
  assert.equal(r.incidents!.studies.風暴!.work, 30);
  run(r, 70);
  assert.equal(r.incidents!.studies.風暴!.work, 100);
  const old = r.cash;
  r.cash = 5;
  assert.ok(retrofit(r, "風暴"));
  r.cash = old;
  assert.equal(retrofit(r, "風暴"), "");
  assert.ok(retrofit(r, "風暴"));
  assert.equal(r.cash, old - 165);
  assert.equal(r.finance!.totals.disaster, 165);
  assert.equal(r.finance!.totals.research, 60);
  assert.deepEqual(load(r), r);
});
test("同樣老化電網再遭風暴，防突波降低磨耗，不取消低窪積水及風暴", () => {
  const w = storm();
  investigate(w, "風暴", 300);
  run(w, 100);
  upgrade(w, 0);
  w.utilities!.wear = 9100;
  const r = load(w);
  assert.equal(retrofit(r, "風暴"), "");
  for (const park of [w, r]) {
    drill(park);
    run(park, 150);
    assert.ok(park.hazards!.current!.cells.length);
    assert.equal(park.hazards!.current!.disrupted, park === w);
    run(park, 150);
    assert.deepEqual(load(park), park);
  }
  assert.equal(w.utilities!.wear, lifespan);
  assert.equal(r.utilities!.wear, 9100 + 300 + 750);
});
test("真實門閂事故、演練及調查證物，各自保留，改善後減緩損耗", () => {
  const w = demo();
  startWatch(w);
  beginLog(w);
  run(w, 45);
  assert.equal(alarm(w), "");
  until(w, () => !!w.watch!.drills);
  const row = w.incidents!.history[0];
  assert.equal(row.kind, "門閂");
  assert.equal(row.people, w.watch!.evacuated);
  assert.equal(row.drill, true);
  assert.equal(investigate(w, "門閂", row.at), "");
  run(w, 100);
  const rate = riskRate(w);
  assert.equal(retrofit(w, "門閂"), "");
  assert.equal(riskRate(w), rate - 1);
  w.watch!.patrol = false;
  w.watch!.risk = 99;
  until(w, () => !!w.watch!.accidents);
  assert.equal(w.incidents!.history[1].drill, false);
  assert.deepEqual(load(w), w);
});
test("自然寒流及熱浪分別調查，增加強化照護後的傷害判定間隔", () => {
  for (const [region, kind, need] of [
    [4, "熱浪", "thirst"],
    [5, "寒流", "hunger"],
  ] as const) {
    const w = demo();
    w.climate = { version: 1, region, seed: 3 };
    toggleDisasters(w);
    beginLog(w);
    until(w, () => w.hazards?.last?.kind === kind);
    toggleDisasters(w);
    const row = w.incidents!.history.at(-1)!;
    assert.equal(row.drill, false);
    assert.equal(investigate(w, kind, row.at), "");
    run(w, 100);
    const r = load(w);
    assert.equal(retrofit(r, kind), "");
    load(r);
    for (const a of [w, r]) {
      const h = a.hazards!;
      h.current = { ...h.last!, start: a.time };
      a.animals[0][need] = 90;
      a.animals[0].health = 90;
      for (let n = 0; n < 10; n++) {
        disasterTick(a);
        a.time += 20;
      }
    }
    assert.equal(w.animals[0].health, 80);
    assert.equal(r.animals[0].health, 85);
  }
});
test("滾動保存 12 案，保留研究原案且拒絕竄改結案、偽造進度、重複紀錄", () => {
  const w = storm();
  investigate(w, "風暴", 300);
  run(w, 100);
  retrofit(w, "風暴");
  for (let n = 0; n < 12; n++) {
    drill(w);
    run(w, 300);
  }
  const r = load(w);
  assert.equal(r.incidents!.history.length, 12);
  assert.equal(r.incidents!.history[0].at, 700);
  assert.equal(r.incidents!.studies.風暴!.row.at, 300);
  assert.ok(installed(r, "風暴"));
  r.incidents!.history.at(-1)!.people++;
  assert.throws(() => load(r));
  const t = load(w);
  t.incidents!.studies.風暴!.work = 5;
  assert.throws(() => load(t));
  w.incidents!.history[1] = w.incidents!.history[0];
  assert.throws(() => load(w));
});
