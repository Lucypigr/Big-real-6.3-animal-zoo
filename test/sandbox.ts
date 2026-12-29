import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  demo,
  edit,
  gate,
  tick,
  upkeep,
  type World,
} from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { newPark, replay } from "../src/regions.ts";
import { active } from "../src/expedition.ts";
import { protectSwitch, toggle, controls } from "../src/sandbox.ts";
import { rotate } from "../src/storage.ts";
import { box } from "../src/funding.ts";
import { borrow, repay, statement } from "../src/finance.ts";
import { forecast } from "../src/forecast.ts";
import { quoteBrush } from "../src/brush.ts";
import { estimateRoad } from "../src/roads.ts";
import { BuildHistory } from "../src/plots.ts";
import { establish, commission, duration, exhibit } from "../src/institute.ts";
import {
  applied,
  discovered,
  disciplines,
  train,
  install,
  launch,
  studyTime,
} from "../src/research.ts";
import { begin } from "../src/family.ts";
const raw = (world: World) => JSON.stringify({ world, date: "2026-12-30" });
const load = (w: World) => decode(raw(w)).world;
const run = (w: World, n: number) => {
  while (n-- > 0) tick(w);
};
const park = () => newPark("沙盒", 0, 0, 497);
test("開局選擇與重試保留設定，舊創作資金及其他模式不受影響", () => {
  const fixed = newPark("沙盒", 0, 0, 497, ["創作資金"]);
  assert.equal(fixed.cash, 1e6);
  assert.equal(fixed.finance, undefined);
  assert.ok(toggle(fixed, "創作資金"));
  assert.deepEqual(load(fixed), fixed);
  for (const w of [
    fresh(),
    newPark("生涯", 0, 0, 5),
    newPark("挑戰", 0, 0, 5),
  ]) {
    const was = structuredClone(w);
    for (const aid of controls) assert.ok(toggle(w, aid));
    assert.deepEqual(w, was);
  }
  const w = park();
  for (const aid of controls) {
    assert.equal(toggle(w, aid), "");
    assert.ok(active(w, aid));
    assert.deepEqual(load(w), w);
  }
  assert.deepEqual(replay(w), w);
  assert.equal(w.expedition!.result, undefined);
  assert.equal(w.expedition!.best, 0);
  for (const aid of controls) {
    toggle(w, aid);
    assert.ok(!active(w, aid));
    assert.deepEqual(load(w), w);
  }
});
test("無限資金完整記帳，連續支出超越固定開局額，借款本金仍須歸還", () => {
  const w = newPark("沙盒", 0, 0, 5, ["無限資金"]);
  assert.equal(box(w, 3), "");
  assert.equal(borrow(w, 600), "");
  assert.equal(repay(w, true), "");
  assert.equal(w.cash, 1006000);
  for (let i = 0; i < 11000; i++) {
    assert.equal(edit(w, 37, "茶屋"), "");
    assert.equal(edit(w, 37, "拆除"), "");
  }
  assert.ok(w.spent > 1e6);
  assert.equal(w.cash, 1006000);
  const row = forecast(w).find((r) => r.fee === 25)!;
  w.open = true;
  run(w, 600);
  assert.equal(row.net, w.cash - 1006000);
  assert.equal(row.sponsored, row.spent);
  assert.equal(w.spent, w.expedition!.backing!.paid);
  const paid = w.spent;
  tick(w);
  toggle(w, "無限資金");
  assert.equal(w.cash, 6000 + w.tickets);
  const day = statement(w, false, 1)!;
  assert.equal(day.opening, 6000);
  assert.equal(day.unclassified, 0);
  assert.equal(day.delta("sponsored"), paid);
  assert.equal(day.delta("float"), 1e6);
  assert.equal(day.net, w.tickets - paid);
  assert.equal(statement(w)!.delta("float"), -1e6);
  assert.deepEqual(load(w), w);
  for (let i = 0; i < 10; i++) {
    toggle(w, "無限資金");
    toggle(w, "無限資金");
  }
  assert.equal(w.cash, 6000 + w.tickets);
});
test("現金不足時補足週轉，關閉仍保留原負債且不補普通模式舊支出", () => {
  const w = newPark("沙盒", 0, 7, 15);
  while (w.cash >= 0) run(w, 100);
  const debt = w.cash,
    spent = w.spent;
  toggle(w, "無限資金");
  assert.equal(w.cash, 1e6);
  run(w, 100);
  assert.equal(w.cash, 1e6);
  assert.deepEqual(load(w), w);
  toggle(w, "無限資金");
  assert.equal(w.cash, debt);
  assert.equal(w.expedition!.backing!.paid, w.spent - spent);
  assert.deepEqual(load(w), w);
});
test("連續鋪路及地形筆刷在沙盒保留真實造價，撤銷重做一併恢復補貼", () => {
  const w = park();
  toggle(w, "無限資金");
  const q = estimateRoad(w, {
    tool: "步道",
    points: [gate, 52],
    width: 1,
    mode: "沿線",
  });
  assert.ok(q.world);
  const b = quoteBrush(q.world, {
    a: 34,
    b: 50,
    stroke: "抬升",
    shape: "矩形",
    level: 0,
  });
  assert.ok(b.world);
  assert.equal(b.world.cash, w.cash);
  assert.equal(b.world.spent, q.price + b.price);
  assert.equal(b.world.expedition!.backing!.paid, b.world.spent);
  const h = new BuildHistory();
  h.record(q.world, JSON.stringify(q.world), b.world);
  const prior = h.step(b.world, "undo")!;
  assert.deepEqual(prior, q.world);
  assert.deepEqual(h.step(prior, "redo"), b.world);
  assert.deepEqual(load(b.world), b.world);
});
test("成果試用套用六科效益，保留原有專案門檻、成果與啟動工時", () => {
  const w = demo();
  w.expedition = park().expedition;
  assert.equal(establish(w), "");
  assert.equal(install(w), "");
  assert.equal(exhibit(w, "灣鱷"), "");
  assert.equal(train(w, "自然教育員"), "");
  run(w, 250);
  const before = upkeep(w);
  toggle(w, "成果試用");
  assert.ok(upkeep(w) < before);
  for (const t of disciplines) {
    assert.ok(applied(w, t));
    assert.equal(discovered(w, t), false);
  }
  assert.ok(launch(w, "醫療"));
  assert.equal(duration(w, "楔齒龍", "培育"), 113);
  assert.equal(launch(w, "生態"), "");
  assert.equal(w.research!.current!.duration, 120);
  delete w.research!.current!.accelerated;
  toggle(w, "快速研究");
  assert.equal(studyTime(w, "生態"), 60);
  run(w, 60);
  assert.ok(w.research!.current);
  assert.deepEqual(load(w), w);
  run(w, 60);
  assert.ok(discovered(w, "生態"));
  toggle(w, "成果試用");
  assert.ok(applied(w, "生態"));
  assert.ok(!applied(w, "遺傳"));
  assert.equal(duration(w, "楔齒龍", "培育"), 75);
  assert.equal(commission(w, "赤狐", "救援"), "");
  toggle(w, "快速研究");
  assert.equal(duration(w, "赤狐", "救援"), 90);
  assert.equal(w.institute!.current!.due, w.time + 45);
  assert.deepEqual(load(w), w);
});
test("風險與天氣即時切換，飢渴、繁殖、疾病及安全各自獨立", () => {
  const w = park();
  edit(w, 37, "赤狐");
  toggle(w, "福利保護");
  toggle(w, "自然陣雨");
  toggle(w, "節育");
  assert.match(begin(w, 1, 2), /節育/);
  toggle(w, "節育");
  assert.doesNotMatch(begin(w, 1, 2), /節育/);
  run(w, 1800);
  assert.ok(w.rainUntil);
  assert.equal(w.animals[0].health, 100);
  assert.equal(w.animals[0].hunger, 100);
  toggle(w, "自然陣雨");
  toggle(w, "福利保護");
  run(w, 1800);
  assert.ok(!w.rainUntil);
  assert.ok(w.animals[0].health < 100);
  assert.deepEqual(load(w), w);
});
test("切換失敗不得進園，沙盒間重試不輪替原旅程，跨園讀取另存上一版", () => {
  const career = newPark("生涯", 0, 1, 8),
    w = park(),
    next = replay(w);
  const slots = new Map<string, string>();
  const store = {
    getItem: (k: string) => slots.get(k) ?? null,
    setItem: (k: string, v: string) => {
      slots.set(k, v);
    },
  };
  const save = (world: World) => (k: string) => {
    rotate(store, k, raw(world));
    return true;
  };
  assert.ok(!protectSwitch(career, w, () => false));
  assert.ok(!protectSwitch(career, w, (k) => k !== "沙盒前"));
  assert.equal(slots.size, 0);
  assert.ok(protectSwitch(career, w, save(career)));
  for (let i = 0; i < 3; i++) assert.ok(protectSwitch(w, next, save(w)));
  assert.deepEqual(decode(slots.get("沙盒前")!).world, career);
  assert.ok(!slots.has("沙盒前.bak"));
  const challenge = newPark("挑戰", 3, 1, 84);
  assert.ok(protectSwitch(challenge, next, save(challenge)));
  assert.deepEqual(decode(slots.get("沙盒前.bak")!).world, career);
  assert.deepEqual(decode(slots.get("沙盒前")!).world, challenge);
});
test("拒絕偽造沙盒資金、模式、歷史帳及未授權開關", () => {
  const w = park();
  toggle(w, "無限資金");
  run(w, 640);
  for (const change of [
    (s: World) => (s.expedition!.rules = []),
    (s: World) => (s.expedition!.mode = "生涯"),
    (s: World) => s.expedition!.backing!.paid++,
    (s: World) => (s.finance!.days[1].float = 7),
    (s: World) => delete s.expedition!.backing,
    (s: World) => s.expedition!.rules.push("無限資金"),
  ]) {
    const corrupt = structuredClone(w);
    change(corrupt);
    assert.throws(() => load(corrupt));
  }
});
