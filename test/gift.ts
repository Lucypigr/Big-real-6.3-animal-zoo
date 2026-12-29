import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, edit, fresh, hire, tick, type World } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { statement, openLedger } from "../src/finance.ts";
import { forecast } from "../src/forecast.ts";
import { dispatch, recruit } from "../src/personnel.ts";
import { upgrade, breaker } from "../src/utilities.ts";
import { startWatch, alarm } from "../src/safety.ts";
import {
  affordable,
  damage,
  toggleClerk,
  changeProduct,
  issue,
  repairGift,
} from "../src/gift.ts";
import { trace, quote, decodeDrawing } from "../src/plots.ts";

const save = (world: World) =>
  decode(JSON.stringify({ date: "2026-12-30", world })).world;
function run(w: World, t: number) {
  while (t-- > 0) tick(w);
}
function until(w: World, f: () => boolean, n = 2100) {
  while (n-- > 0 && !f()) {
    tick(w);
    assert.ok(w.land[36].queue.length <= 3);
  }
  assert.ok(f(), JSON.stringify([w.time, w.land[36], w.retail]));
}
function shop() {
  const w = demo();
  assert.equal(edit(w, 36, "禮品店"), "");
  assert.equal(toggleClerk(w, 36), "");
  return w;
}
test("茶飲與禮品獨立結算，收銀中重載只扣款一次，跨日對帳及預測不回寫", () => {
  let w = shop();
  until(w, () => w.land[36].service === 25);
  assert.equal(w.retail!.income, 0);
  assert.equal(w.land[36].stock, 10);
  const first = w.land[36].queue[0],
    buyer = w.guests.find((g) => g.id === first)!;
  assert.equal(buyer.visit!.tea, true);
  assert.equal(buyer.budget, 33);
  assert.ok(changeProduct(w, 36, "動物木雕"));
  const expected = structuredClone(w);
  tick(expected);
  w = save(w);
  tick(w);
  assert.deepEqual(w, expected);
  assert.equal(w.land[36].stock, 9);
  assert.equal(w.retail!.income, 15);
  const after = w.guests.find((g) => g.id === first)!;
  assert.equal(after.budget, 18);
  assert.equal(after.visit!.gift, "棲地明信片");
  run(w, 601 - w.time);
  w = save(w);
  assert.equal(statement(w, false, 1)!.delta("gifts"), w.retail!.income);
  assert.equal(statement(w, false, 1)!.closing, statement(w)!.opening);
  assert.equal(statement(w)!.closing, w.cash);
  assert.equal(w.cash, 6000 + w.tickets + w.sales + w.retail!.income - w.spent);
  assert.equal(w.retail!.wages, 48);
  const prior = structuredClone(w);
  const predicted = forecast(w).find((row) => row.fee === 25)!;
  assert.deepEqual(prior, w);
  run(w, 600);
  assert.equal(predicted.gifts, w.retail!.income - prior.retail!.income);
  assert.equal(predicted.net, w.cash - prior.cash);
  assert.ok(w.reviews.some((v) => v.gift));
});
test("有觀賞紀錄與預算才購物，木雕另有偏好條件，解說提高購物意願", () => {
  const w = shop(),
    s = w.land[36].gift!;
  until(w, () => w.guests.some((g) => !!g.visit?.views));
  const g = structuredClone(w.guests.find((g) => !!g.visit?.views)!);
  g.visit!.favorite = false;
  g.budget = 15;
  assert.ok(affordable(g, s));
  g.budget = 14;
  assert.ok(!affordable(g, s));
  g.budget = 45;
  s.product = "動物木雕";
  assert.ok(!affordable(g, s));
  g.visit!.learned = true;
  assert.ok(affordable(g, s));
  g.visit!.gift = s.product;
  assert.ok(!affordable(g, s));
  delete g.visit!.gift;
  g.visit!.views = 0;
  assert.ok(!affordable(g, s));
});
test("未聘、斷電與休店不收款，顧客可沿道路改去另一間店，拒絕拆除使用中設施", () => {
  let w = shop();
  assert.equal(upgrade(w, 0), "");
  assert.equal(edit(w, 38, "禮品店"), "");
  assert.equal(issue(w, 38), "待招募");
  breaker(w);
  run(w, 260);
  assert.equal(issue(w, 36), "水電中斷");
  assert.equal(w.retail!.income, 0);
  breaker(w);
  until(w, () => w.land[36].service === 8);
  assert.ok(edit(w, 36, "拆除"));
  const id = w.land[36].queue[0];
  const incoming = w.guests.filter((g) => g.goal === 36).map((g) => g.id);
  assert.equal(toggleClerk(w, 38), "");
  assert.equal(toggleClerk(w, 36), "");
  tick(w);
  w = save(w);
  const g = w.guests.find((g) => g.id === id)!;
  assert.equal(g.goal, 38);
  assert.equal(g.redirected, true);
  assert.ok(g.path.length);
  assert.equal(w.land[36].stock, 10);
  assert.equal(w.land[36].service, 0);
  until(w, () => !!g.visit?.gift);
  assert.equal(w.retail!.income, 15);
  assert.equal(w.retail!.redirects, incoming.length);
  for (const guest of incoming.filter((n) => n !== id)) {
    const next = w.guests.find((g) => g.id === guest)!;
    assert.equal(next.goal, 38);
    assert.ok(next.redirected);
  }
  assert.equal(w.land[38].stock, 9);
});
test("缺貨後人工補貨，耗損停業後維護員接管，檢修後恢復營收", () => {
  let w = shop();
  hire(w, false);
  until(w, () => issue(w, 36) === "缺貨");
  assert.equal(w.retail!.income, 150);
  run(w, 130);
  assert.equal(w.retail!.income, 150);
  assert.equal(edit(w, 36, "補料"), "");
  hire(w, true);
  until(w, () => issue(w, 36) === "故障");
  assert.equal(w.retail!.income, 180);
  assert.equal(recruit(w), "");
  assert.equal(damage(w, 36), 12);
  assert.ok(repairGift(w, 36));
  assert.equal(dispatch(w, 36), "");
  w = save(w);
  until(w, () => w.personnel!.repairs > 0);
  assert.equal(w.personnel!.stock, 2);
  until(w, () => w.retail!.income > 180);
  assert.deepEqual(save(w), w);
});
test("外包復業、復班不重扣招募費、營收在拆除後保留，舊帳無禮品欄位可還原", () => {
  let w = demo();
  openLedger(w);
  run(w, 601);
  assert.deepEqual(save(w), w);
  assert.equal(edit(w, 36, "禮品店"), "");
  assert.equal(toggleClerk(w, 36), "");
  until(
    w,
    () => issue(w, 36) === "故障" && !w.guests.some((g) => g.goal === 36),
  );
  const cash = w.cash;
  assert.equal(repairGift(w, 36), "");
  assert.ok(repairGift(w, 36));
  toggleClerk(w, 36);
  changeProduct(w, 36, "動物木雕");
  toggleClerk(w, 36);
  assert.equal(w.cash, cash - 40);
  until(w, () => w.retail!.carvings > 0);
  w.open = false;
  toggleClerk(w, 36);
  until(w, () => !w.guests.length && w.keeper?.job !== 36);
  const r = w.retail!.income;
  assert.equal(edit(w, 36, "拆除"), "");
  w = save(w);
  assert.deepEqual(w.retail!.sites, []);
  assert.equal(w.retail!.income, r);
  assert.equal(statement(w)!.closing, w.cash);
});
test("緊急疏散取消排隊，偽造收據、排隊與計薪存檔拒收", () => {
  const w = shop();
  until(w, () => w.land[36].service === 12);
  for (const mutate of [
    (v: World) => v.retail!.hours++,
    (v: World) => v.retail!.income++,
    (v: World) => v.retail!.cards++,
    (v: World) => v.land[36].gift!.wear++,
    (v: World) => (v.land[36].service = 26),
    (v: World) => v.retail!.sites.push(36),
    (v: World) => delete v.land[36].gift,
    (v: World) => (v.finance!.days[0].gifts = 9999),
    (v: World) => Reflect.set(v.land[36].gift!, "product", "未知"),
  ]) {
    const v = structuredClone(w);
    mutate(v);
    assert.throws(() => save(v));
  }
  assert.equal(startWatch(w), "");
  assert.equal(alarm(w), "");
  assert.deepEqual(w.land[36].queue, []);
  assert.equal(w.land[36].service, 0);
  run(w, 20);
  assert.equal(save(w).retail!.income, 0);
});
test("藍圖複製只帶建物，不複製薪資、員工、庫存和營收履歷", () => {
  const w = shop();
  until(w, () => w.retail!.income > 0);
  const d = decodeDrawing(
    JSON.stringify(trace(w, 36, 36, "森谷禮舖", "建造室")),
  );
  const result = quote(fresh(), d, 6);
  assert.ok(result.world);
  const copied = save(result.world);
  assert.equal(copied.land[6].type, "禮品店");
  assert.equal(copied.land[6].stock, 10);
  assert.equal(copied.retail!.income, 0);
  assert.equal(copied.retail!.wages, 0);
  assert.equal(copied.retail!.hires, 0);
  assert.equal(issue(copied, 6), "待招募");
  assert.equal(result.cost, 320);
});
