import { sweepTicks, trainStaff } from "../src/staffSkill.ts";
import { setShift, pauseShift } from "../src/shifts.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, gate, links, edit, type World } from "../src/world.ts";
import { toggleClerk } from "../src/gift.ts";
import { stars } from "../src/reviews.ts";
import { survey } from "../src/survey.ts";
import { decode } from "../src/archive.ts";
import { statement } from "../src/finance.ts";
import { forecast } from "../src/forecast.ts";
import { establish, exhibit } from "../src/institute.ts";
import { box } from "../src/funding.ts";
import {
  enableCleaning,
  installBin,
  removeBin,
  dispatch,
  price,
  recruitCleaner,
  salary,
} from "../src/cleaning.ts";
const copy = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const run = (w: World, n: number) => {
  while (n-- > 0) tick(w);
};
function until(w: World, f: () => boolean, n = 1600) {
  while (n-- > 0 && !f()) tick(w);
  assert.ok(f(), JSON.stringify(w.cleaning));
}
function park() {
  const w = demo();
  assert.equal(enableCleaning(w), "");
  return w;
}
test("舊園不產生新資料；加入前的銷售不追溯", () => {
  const w = demo();
  run(w, 300);
  assert.ok(w.sales > 0);
  assert.equal(w.cleaning, undefined);
  assert.deepEqual(copy(w), w);
  enableCleaning(w);
  const n = w.sales / 12;
  assert.equal(w.cleaning!.created, 0);
  assert.equal(w.cleaning!.baseline, n);
  run(w, 250);
  assert.equal(w.cleaning!.created, w.sales / 12 - n);
  assert.deepEqual(copy(w), w);
});
test("實際茶杯、禮品包裝依各店容量累積，髒污影響熱圖、星等與捐款", () => {
  const w = park();
  assert.equal(edit(w, 36, "禮品店"), "");
  assert.equal(toggleClerk(w, 36), "");
  assert.equal(installBin(w, 36), "");
  assert.ok(installBin(w, 36));
  run(w, 580);
  const s = w.cleaning!;
  assert.ok(w.retail!.cards > 0);
  assert.equal(s.created, w.retail!.cards + w.sales / 12);
  assert.equal(s.sites[36].sorted, Math.min(6, w.retail!.cards));
  assert.equal(s.sites[50].loose, w.sales / 12);
  assert.ok(survey(w, "清潔").some((r) => r.level === 3 && r.p === 50));
  assert.ok(removeBin(w, 36));
  assert.deepEqual(copy(w), w);
  const a = park(),
    b = park();
  for (const world of [a, b]) {
    establish(world);
    exhibit(world, "灣鱷");
    box(world, 8);
  }
  installBin(b, 50);
  run(a, 600);
  run(b, 600);
  const v = a.reviews.find((v) => v.dirty)!;
  assert.equal(stars(v), stars({ ...v, dirty: undefined }) - 1);
  assert.ok(a.funding!.donations < b.funding!.donations);
});
test("請款不足與重複操作不扣款，未收拾時禁止拆除，清理完成可拆", () => {
  const w = park();
  w.cash = 24;
  assert.ok(recruitCleaner(w));
  assert.ok(installBin(w, 50));
  assert.equal(w.cash, 24);
  const a = park();
  installBin(a, 50);
  until(a, () => a.sales > 0);
  a.open = false;
  run(a, 600);
  assert.ok(dispatch(a, 50));
  assert.ok(removeBin(a, 50));
  assert.match(edit(a, 50, "拆除"), /清潔/);
  assert.equal(recruitCleaner(a), "");
  assert.ok(recruitCleaner(a));
  until(a, () => a.cleaning!.trips >= 1);
  if (a.cleaning!.sites[50].sorted) {
    dispatch(a, 50);
    until(a, () => !a.cleaning!.sites[50].sorted);
  }
  until(a, () => a.cleaning!.staff!.p === gate);
  assert.equal(removeBin(a, 50), "");
  assert.match(edit(a, 50, "拆除"), /道路必須連通/);
  for (const p of [36, 35, 34]) assert.equal(edit(a, p, "步道"), "");
  assert.equal(edit(a, 50, "拆除"), "");
  assert.deepEqual(copy(a), a);
});
test("路網出勤、停班、掃拾、搬運與入口交付，行走與交運前後存讀一致", () => {
  const w = park();
  installBin(w, 50);
  run(w, 600);
  const s = w.cleaning!;
  assert.equal(s.sites[50].sorted, 6);
  recruitCleaner(w);
  const k = s.staff!;
  assert.equal(dispatch(w, 50), "");
  tick(w);
  assert.equal(k.job, 50);
  assert.equal(k.path.at(-1), 50);
  assert.ok(dispatch(w, 50));
  k.duty = false;
  let steps = 0;
  while (k.job !== null && steps++ < 300) {
    const at = k.p;
    tick(w);
    assert.ok(at === k.p || links(w, at).includes(k.p));
    if (k.work) assert.equal(k.p, 50);
    if (steps % 16 === 0) assert.deepEqual(copy(w), w);
  }
  assert.equal(k.loose + k.sorted, 8);
  assert.equal(k.path.at(-1), gate);
  assert.equal(s.trips, 0);
  assert.equal(price(s), 0);
  until(w, () => k.p === gate);
  assert.equal(s.trips, 0);
  const replay = copy(w);
  tick(w);
  tick(replay);
  assert.deepEqual(replay, w);
  assert.equal(s.trips, 1);
  assert.equal(s.disposed + s.recycled, 8);
  assert.equal(price(s), 5 * s.disposed + 2 * s.recycled);
  const cost = salary(s);
  run(w, 180);
  assert.equal(salary(s), cost);
  assert.equal(s.trips, 1);
  assert.equal(dispatch(w, 50), "");
  assert.ok(k.duty);
  until(w, () => s.trips >= 3);
  assert.equal(k.rest, 40);
  assert.ok(s.recycled > 0);
  assert.deepEqual(copy(w), w);
  run(w, 40);
  assert.equal(k.rest, 0);
});
test("現金流、工資、設置、處理費與預測分錄相符", () => {
  const w = park(),
    old = w.cash;
  installBin(w, 50);
  recruitCleaner(w);
  const opening = w.cash;
  const row = forecast(w).find((r) => r.fee === 25)!;
  run(w, 600);
  assert.equal(row.net, w.cash - opening);
  const report = statement(w)!;
  assert.equal(report.opening, old);
  assert.equal(report.closing, w.cash);
  assert.equal(report.unclassified, 0);
  assert.equal(report.delta("construction"), 32);
  assert.equal(report.delta("wages"), salary(w.cleaning!) + 120);
  assert.ok(report.delta("maintenance") >= price(w.cleaning!));
  assert.deepEqual(copy(w), w);
});
test("拒絕無來源垃圾、超容量、假交運、破壞路徑與尚未產生的髒污評價", () => {
  const w = park(),
    bad = (edit: (x: World) => void) => {
      const x = structuredClone(w);
      edit(x);
      assert.throws(() => copy(x));
    };
  installBin(w, 50);
  until(w, () => !!w.guests.length);
  bad((x) => (x.guests[0].visit!.dirty = true));
  run(w, 610);
  recruitCleaner(w);
  tick(w);
  until(w, () => !!w.cleaning!.staff!.path.length);
  bad((x) => x.cleaning!.sites[50].sorted++);
  bad((x) => x.cleaning!.sites[50].loose++);
  bad((x) => (x.cleaning!.staff!.path[0] = 220));
  bad((x) => x.cleaning!.staff!.work++);
  bad((x) => x.cleaning!.trips++);
  bad((x) => x.cleaning!.baseline++);
});

test("清運課程保留優先單，停班暫停，交回兩趟後進階，實際清掃時間分級", () => {
  let w = park();
  assert.ok(trainStaff(w, "清潔員"));
  run(w, 600);
  recruitCleaner(w);
  const c = () => w.cleaning!,
    k = () => c().staff!,
    skill = () => w.skills!.清潔員!;
  const sweep = (ticks: number) => {
    until(w, () => k().work === 1);
    assert.ok(trainStaff(w, "清潔員"));
    run(w, ticks - 2);
    assert.equal(k().work, ticks - 1);
    w = copy(w);
    const before = skill()?.practice;
    tick(w);
    assert.equal(k().work, 0);
    assert.ok(k().loose + k().sorted > 0);
    assert.equal(skill()?.practice, before);
    assert.ok(trainStaff(w, "清潔員"));
    w = copy(w);
    const trips = c().trips;
    until(w, () => c().trips > trips);
    w = copy(w);
  };
  assert.equal(sweepTicks(w), 18);
  assert.equal(dispatch(w, 50), "");
  const cash = w.cash;
  assert.equal(trainStaff(w, "清潔員"), "");
  assert.ok(trainStaff(w, "清潔員"));
  assert.equal(w.cash, cash - 80);
  run(w, 30);
  k().duty = false;
  run(w, 90);
  w = copy(w);
  assert.equal(skill().remaining, 50);
  assert.equal(c().priority, 50);
  k().duty = true;
  run(w, 50);
  assert.equal(sweepTicks(w), 14);
  assert.equal(trainStaff(w, "清潔員"), "實務不足");
  sweep(14);
  assert.equal(skill().practice, 1);
  assert.ok(trainStaff(w, "清潔員"));
  sweep(14);
  assert.equal(skill().practice, 2);
  assert.equal(trainStaff(w, "清潔員"), "");
  run(w, 119);
  w = copy(w);
  assert.equal(sweepTicks(w), 14);
  tick(w);
  assert.equal(sweepTicks(w), 10);
  assert.equal(trainStaff(w, "清潔員"), "已結訓");
  sweep(10);
  assert.equal(k().rest, 40);
  assert.equal(c().created, c().disposed + (c().sites[50]?.loose ?? 0));
  for (const markers of [[0], [0, 1], [0, 4], [2, 1], [-1, 2]]) {
    const broken = structuredClone(w);
    broken.skills!.清潔員!.tripsAtEntry = markers;
    assert.throws(() => copy(broken));
  }
});
test("既有交運不抵初訓實務，排休暫停課時計薪，返班續課不再扣學費", () => {
  let w = park();
  recruitCleaner(w);
  until(w, () => w.cleaning!.trips === 1);
  w = copy(w);
  assert.equal(setShift(w, "清潔員", "全天"), "");
  const poor = structuredClone(w);
  poor.cash = 79;
  assert.equal(trainStaff(poor, "清潔員"), "資金不足");
  assert.equal(poor.cash, 79);
  assert.equal(trainStaff(w, "清潔員"), "");
  run(w, 10);
  const hours = w.cleaning!.staff!.hours;
  assert.equal(pauseShift(w, "清潔員"), "");
  run(w, 30);
  w = copy(w);
  assert.equal(w.cleaning!.staff!.hours, hours);
  assert.equal(w.skills!.清潔員!.remaining, 70);
  until(w, () => w.skills!.清潔員!.rank === 1);
  assert.equal(w.cleaning!.staff!.hours, hours + 70);
  assert.equal(w.skills!.清潔員!.practice, 0);
  assert.deepEqual(w.skills!.清潔員!.tripsAtEntry, [1]);
  assert.equal(trainStaff(w, "清潔員"), "實務不足");
  assert.deepEqual(copy(w), w);
});
