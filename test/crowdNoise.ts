import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, fresh, tick, edit, gate, N } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import {
  switchStudy,
  sound,
  sign,
  signPrice,
  suggestion,
  hotspots,
} from "../src/crowdNoise.ts";
import { survey } from "../src/survey.ts";
import { assess } from "../src/welfare.ts";
const load = (world: ReturnType<typeof demo>) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const advance = (w: ReturnType<typeof demo>, t: number) => {
  while (w.time < t) tick(w);
};
test("觀景臺人群造成壓力，免費預覽不影響動物，告示降低聲源並改變實際巡遊方向", () => {
  const old = demo(),
    raw = structuredClone(old);
  survey(old, "噪音");
  assert.deepEqual(old, raw);
  const a = load(old);
  switchStudy(a);
  const b = load(a);
  assert.equal(sign(b, 52, true), "");
  for (const w of [old, a, b]) advance(w, 250);
  const reading = survey(a, "噪音").find((r) => r.animal === 1)!;
  assert.equal(reading.emitter, 52);
  assert.equal(old.animals[0].tension, undefined);
  assert.ok(a.animals[0].tension! >= 25);
  assert.ok(assess(a, a.animals[0]).issues.some((x) => x.includes("噪音")));
  assert.ok(!b.animals[0].tension);
  const copy = load(a);
  for (const w of [a, b, copy]) advance(w, 1199);
  assert.deepEqual(a, copy);
  const animal = a.animals[0],
    other = b.animals[0];
  assert.equal(animal.p, other.p);
  assert.equal(animal.action, "巡遊");
  assert.ok(sound(a).index[animal.path[0]] < sound(a).index[other.path[0]]);
  assert.equal(sign(a, 52, true), "");
  advance(a, 1440);
  assert.ok((animal.tension ?? 0) < 25);
});
test("噪音會被林木遮蔽，聲源按跨格進度歸位，乘客不重複計算", () => {
  const w = demo();
  advance(w, 180);
  const g = w.guests[0];
  w.guests = [g];
  g.p = gate;
  g.path = [gate + N];
  g.t = 0.5;
  assert.equal(sound(w).people.get(gate + N), 1);
  const before = sound(w).index[gate + 3 * N];
  w.land[gate + 2 * N].type = "林木";
  assert.ok(sound(w).index[gate + 3 * N] < before);
  Object.assign(w, { transport: { line: { onboard: [g.id] } } });
  assert.equal(sound(w).people.size, 0);
});
test("未啟用、非動線、重複與缺款拒收，拆除清掉告示，建造帳只扣一次", () => {
  const w = fresh(),
    p = gate + N;
  assert.ok(sign(w, p, true));
  switchStudy(w);
  assert.ok(sign(w, p, true));
  assert.equal(edit(w, p, "步道"), "");
  const short = structuredClone(w);
  short.cash = 1;
  assert.ok(sign(short, p, true));
  assert.equal(short.cash, 1);
  const before = w.cash,
    spent = w.spent,
    cost = w.finance?.totals.construction ?? 0;
  assert.equal(sign(w, p, true), "");
  assert.ok(sign(w, p, true));
  assert.ok(switchStudy(w));
  assert.equal(w.cash, before - signPrice);
  assert.equal(w.spent, spent + signPrice);
  assert.equal(w.finance!.totals.construction, cost + signPrice);
  assert.deepEqual(load(w), w);
  assert.equal(edit(w, p, "拆除"), "");
  assert.deepEqual(load(w).quiet?.zones, []);
  assert.equal(switchStudy(w), "");
  assert.equal(load(w).quiet, undefined);
});
test("拒收無效告示與超界壓力，撤告示後停用清除紀錄", () => {
  const a = demo();
  switchStudy(a);
  sign(a, 52, true);
  for (const zones of [[52, 52], [-1], [97], [225]]) {
    const copy = structuredClone(a);
    copy.quiet!.zones = zones;
    assert.throws(() => load(copy));
  }
  a.animals[0].tension = 101;
  assert.throws(() => load(a));
  a.animals[0].tension = 60;
  assert.equal(sign(a, 52, false), "");
  switchStudy(a);
  assert.equal(load(a).animals[0].tension, undefined);
});
test("未涵蓋聲源沿用最近一分鐘，定位後可補告示，拒收重複時間與未來紀錄", () => {
  const w = demo();
  switchStudy(w);
  advance(w, 250);
  sign(w, 52, true);
  advance(w, 1170);
  const copy = load(w);
  assert.deepEqual(suggestion(copy), [50, 1]);
  assert.equal(sign(copy, 50, true), "");
  assert.equal(suggestion(copy), undefined);
  const bad = structuredClone(w);
  bad.quiet!.recent!.push([1170, [50]]);
  assert.throws(() => load(bad));
  bad.quiet!.recent!.pop();
  bad.quiet!.recent!.push([1180, [50]]);
  assert.throws(() => load(bad));
  const empty = fresh();
  switchStudy(empty);
  empty.time = 10;
  empty.quiet!.recent = [[10, [gate]]];
  advance(empty, 609);
  assert.deepEqual(hotspots(empty), [[gate, 1]]);
  tick(empty);
  assert.deepEqual(hotspots(load(empty)), []);
});
