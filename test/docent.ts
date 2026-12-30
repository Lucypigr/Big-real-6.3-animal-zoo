import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, gate, links, edit, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { establish, exhibit } from "../src/institute.ts";
import {
  atBase,
  liveGuide,
  toggleFinish,
  attendance,
  duty,
  planGuide,
  prepare,
  recruitGuide,
  payrollGuide,
} from "../src/docent.ts";
import { sign, box } from "../src/funding.ts";
import { statement } from "../src/finance.ts";
import { forecast } from "../src/forecast.ts";
import { upgrade, breaker } from "../src/utilities.ts";
import { alarm, startWatch } from "../src/safety.ts";
import { valley } from "../src/reserve.ts";
import { schedule, printBooks } from "../src/course.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, t: number) {
  while (t-- > 0) tick(w);
}
function until(w: World, f: () => boolean, n = 1800) {
  while (!f() && n-- > 0) tick(w);
  assert.ok(f(), JSON.stringify(w.docent));
}
function school() {
  const w = demo();
  assert.equal(establish(w), "");
  assert.equal(recruitGuide(w), "");
  assert.equal(planGuide(w, 52), "");
  return w;
}
test("舊園保留，研究站缺失、缺電或經費不足不收聘金，復電後才招募", () => {
  const w = demo();
  assert.deepEqual(reload(w), w);
  assert.ok(recruitGuide(w));
  assert.equal(w.docent, undefined);
  upgrade(w, 0);
  establish(w);
  breaker(w);
  const old = structuredClone(w);
  assert.ok(recruitGuide(w));
  assert.deepEqual(w, old);
  breaker(w);
  const poor = structuredClone(w);
  poor.cash = 99;
  assert.ok(recruitGuide(poor));
  assert.equal(poor.cash, 99);
  assert.equal(recruitGuide(w), "");
  assert.ok(recruitGuide(w));
  assert.ok(duty(w));
  assert.ok(planGuide(w, 51));
  assert.deepEqual(reload(w), w);
});
test("導覽員走到現場、隊首完成目擊才收一次費，存讀與手冊同步", () => {
  const w = school();
  assert.equal(duty(w), "");
  const s = w.docent!,
    k = s.staff;
  for (let i = 0; i < 100; i++) {
    const old = k.p;
    tick(w);
    assert.ok(k.p === old || links(w, old).includes(k.p));
    if (i === 33) {
      assert.ok(k.path.length > 0 && k.t > 0);
      assert.deepEqual(reload(w), w);
    }
  }
  assert.equal(k.p, 52);
  assert.equal(s.income, 0);
  assert.equal(s.books, 8);
  assert.ok(planGuide(w, 52));
  assert.match(edit(w, 52, "拆除"), /導覽/);
  until(w, () => w.land[52].service === 35);
  const g = w.guests.find((g) => g.id === w.land[52].queue[0])!,
    budget = g.budget;
  assert.ok(g.glimpse);
  const replay = reload(w);
  tick(w);
  tick(replay);
  assert.deepEqual(w, replay);
  assert.equal(g.budget, budget - 6);
  assert.equal(g.visit!.guided, "灣鱷");
  assert.equal(s.income, 6);
  assert.equal(s.books, 7);
  assert.equal(w.institute!.cases[0].lessons, 1);
  run(w, 350);
  assert.ok(w.reviews.some((v) => v.guided && v.learned));
  assert.equal(w.institute!.points, 1);
  assert.deepEqual(reload(w), w);
});
test("途中停課、晚到、預算不足皆不收費；公益場仍結業", () => {
  const w = school();
  duty(w);
  run(w, 100);
  const x = reload(w),
    v = x.guests.find((g) => g.id === x.land[52].queue[0])!;
  v.budget = 5;
  run(x, 10);
  assert.equal(x.docent!.income, 0);
  assert.equal(v.budget, 5);
  assert.equal(x.docent!.books, 8);
  assert.equal(duty(w), "");
  run(w, 12);
  assert.equal(attendance(w.docent!), 0);
  assert.ok(prepare(w, "教材"));
  until(w, () => atBase(w.docent!));
  assert.equal(prepare(w, "改價"), "");
  assert.equal(duty(w), "");
  until(w, () => attendance(w.docent!) > 0);
  assert.equal(w.docent!.income, 0);
  assert.deepEqual(reload(w), w);
  const late = school();
  run(late, 47);
  duty(late);
  run(late, 64);
  assert.equal(late.views, 1);
  assert.equal(late.docent!.books, 8);
});
test("進階培訓、補印、科普合約、教育捐款、預測與人事收入對帳", () => {
  const w = school();
  const s = w.docent!;
  assert.equal(prepare(w, "訓練"), "");
  assert.ok(prepare(w, "訓練"));
  duty(w);
  assert.equal(sign(w, "科普調查"), "");
  box(w, 8);
  const cash = w.cash,
    prediction = forecast(w).find((r) => r.fee === 25)!;
  run(w, 600);
  const first = statement(w)!;
  assert.equal(w.cash - cash, prediction.net);
  assert.equal(first.delta("education"), s.income);
  assert.equal(prediction.education, s.income);
  assert.equal(first.unclassified, 0);
  assert.equal(first.delta("wages"), 120 + payrollGuide(s));
  assert.equal(w.funding!.grants, 245);
  assert.ok(w.funding!.donations > 0);
  until(w, () => !s.duty && atBase(s));
  assert.equal(s.income, 48);
  assert.equal(s.books, 0);
  assert.ok(duty(w));
  const cost = w.cash;
  assert.equal(prepare(w, "教材"), "");
  assert.equal(w.cash, cost - 24);
  assert.equal(duty(w), "");
  until(w, () => s.income > 48);
  assert.deepEqual(reload(w), w);
});
test("三站輪值配合兩站觀察課，展示與手冊不重複計同次解說；警報停課後回入口", () => {
  const w = valley(false);
  establish(w);
  recruitGuide(w);
  for (const p of [98, 142, 66]) assert.equal(planGuide(w, p), "");
  assert.equal(schedule(w, 98, 142, "古今對照"), "");
  printBooks(w);
  duty(w);
  const path = new Set<number>();
  for (let i = 0; i < 1300; i++) {
    tick(w);
    const s = w.docent!;
    if (s.arrived !== undefined) path.add(s.staff.p);
    if (i % 100 === 0) assert.deepEqual(reload(w), w);
  }
  assert.deepEqual([...path], [98, 142, 66]);
  assert.ok(w.institute!.course!.completed);
  assert.ok(attendance(w.docent!));
  assert.deepEqual(reload(w), w);
  const second = school();
  exhibit(second, "灣鱷");
  duty(second);
  run(second, 200);
  assert.equal(second.institute!.cases[0].lessons, second.views);
  const alert = valley(false);
  establish(alert);
  recruitGuide(alert);
  planGuide(alert, 98);
  duty(alert);
  startWatch(alert);
  run(alert, 33);
  assert.equal(alarm(alert), "");
  tick(alert);
  assert.equal(alert.docent!.duty, false);
  until(alert, () => atBase(alert.docent!));
  assert.deepEqual(reload(alert), alert);
});
test("拒絕竄改排站、路徑、導覽收入、教材與訪客物種", () => {
  const w = school();
  duty(w);
  run(w, 30);
  const reject = (f: (x: World) => void) => {
    const x = structuredClone(w);
    f(x);
    assert.throws(() => reload(x));
  };
  reject((x) => (x.docent!.staff.path[0] = 120));
  reject((x) => x.docent!.stops.push(52));
  reject((x) => (x.docent!.arrived = 25));
  run(w, 460);
  reject((x) => x.docent!.books++);
  reject((x) => (x.docent!.income += 6));
  reject((x) => (x.reviews.find((v) => v.guided)!.guided = "赤狐"));
  reject((x) => x.docent!.taught["灣鱷"]!++);
});

test("末堂延時只完成當下隊首，存讀不重收，後排不可接續延時", () => {
  const regular = school(),
    w = school();
  assert.equal(toggleFinish(w), "");
  duty(regular);
  duty(w);
  assert.ok(toggleFinish(w));
  run(regular, 232);
  run(w, 232);
  assert.equal(w.land[52].service, 19);
  const id = w.land[52].queue[0],
    before = w.docent!.income,
    books = w.docent!.books;
  run(regular, 17);
  assert.equal(regular.docent!.income, before);
  assert.equal(regular.docent!.books, books);
  tick(w);
  assert.deepEqual(w.docent!.extension, { guest: id, until: 249 });
  assert.equal(liveGuide(w, 52), false);
  assert.equal(liveGuide(w, 52, id), true);
  for (const e of [
    { guest: id + 1, until: 249 },
    { guest: id, until: 251 },
    { guest: id, until: 233 },
  ]) {
    const bad = structuredClone(w);
    bad.docent!.extension = e;
    assert.throws(() => reload(bad));
  }
  const restored = reload(w);
  run(w, 16);
  run(restored, 16);
  assert.deepEqual(restored, w);
  assert.equal(w.docent!.income, before + 6);
  assert.equal(w.docent!.books, books - 1);
  assert.equal(w.guests.find((g) => g.id === id)!.visit!.guided, "灣鱷");
  assert.notEqual(w.land[52].queue[0], id);
  const after = reload(w);
  tick(after);
  assert.equal(after.docent!.extension, undefined);
  assert.equal(after.docent!.circuits, 1);
  assert.equal(after.docent!.income, before + 6);
  assert.deepEqual(reload(after), after);
});
test("末堂公益場停講無扣書，返站可改回準時離站", () => {
  const w = school();
  prepare(w, "改價");
  toggleFinish(w);
  duty(w);
  until(w, () => !!w.docent!.extension);
  const books = w.docent!.books,
    completed = reload(w);
  run(completed, 16);
  assert.equal(completed.docent!.income, 0);
  assert.equal(completed.docent!.books, books - 1);
  assert.equal(duty(w), "");
  assert.equal(w.docent!.extension, undefined);
  assert.ok(toggleFinish(w));
  until(w, () => atBase(w.docent!));
  assert.equal(w.docent!.books, books);
  assert.equal(toggleFinish(w), "");
  assert.equal(w.docent!.finish, undefined);
  assert.deepEqual(reload(w), w);
});

test("末堂遇警報立即撤課，保留教材並沿路返站", () => {
  const w = school();
  toggleFinish(w);
  duty(w);
  startWatch(w);
  until(w, () => !!w.docent!.extension);
  const { books, income } = w.docent!;
  assert.equal(alarm(w), "");
  tick(w);
  assert.equal(w.docent!.duty, false);
  assert.equal(w.docent!.extension, undefined);
  assert.ok(w.docent!.staff.path.length);
  until(w, () => atBase(w.docent!));
  assert.equal(w.docent!.books, books);
  assert.equal(w.docent!.income, income);
  assert.deepEqual(reload(w), w);
});
