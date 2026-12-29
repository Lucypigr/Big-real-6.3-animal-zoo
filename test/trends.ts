import test from "node:test";
import assert from "node:assert/strict";
import { demo, fresh, tick, hire, type World } from "../src/world.ts";
import { lifetime, observe, rollTrends, timeline } from "../src/trends.ts";
import { decode } from "../src/archive.ts";
import { found, remit, visit } from "../src/federation.ts";
import { setPolicy } from "../src/alliance.ts";
import { establish, commission, duration } from "../src/institute.ts";
import { borrow, openLedger, statement } from "../src/finance.ts";
import { newPark, replay } from "../src/regions.ts";
import { expand } from "../src/blueprint.ts";
import { promote } from "../src/marketing.ts";
import { stars } from "../src/reviews.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, ticks: number) {
  while (ticks-- > 0) tick(w);
}
test("舊園無新欄位，期中啟用不回填，實收含促銷，離園評價不重複", () => {
  const w = demo();
  run(w, 130);
  assert.ok(!("trends" in load(w)));
  const before = w.tickets;
  observe(w);
  assert.equal(promote(w, "灣鱷", 10), "");
  run(w, 470);
  const d = timeline(w)[0];
  assert.equal(d.from, 130);
  assert.equal(d.to, 600);
  assert.equal(d.tickets, w.tickets - before);
  assert.ok(d.entered > 0 && d.tickets < d.entered * 25);
  assert.equal(d.left, w.reviews.filter((r) => r.left > 130).length);
  assert.equal(
    d.stars,
    w.reviews.filter((r) => r.left > 130).reduce((v, r) => v + stars(r), 0),
  );
  const r = load(w);
  for (const x of [w, r]) {
    x.pricing.fee = 55;
    run(x, 600);
    assert.ok(timeline(x)[1].prices[3].lost);
    assert.equal(lifetime(x).tickets, x.tickets - before);
    assert.equal(timeline(x, true)[0].net, lifetime(x).net);
  }
  assert.deepEqual(r, w);
  assert.deepEqual(load(w), w);
});
test("跨園只推進當前園區；借貸、互助撥款均不冒充營業收支，新分園跟隨啟用", () => {
  const w = demo();
  assert.equal(found(w, 3), "");
  observe(w);
  const peer = w.peers![0];
  assert.equal(remit(w, peer, "資金"), "");
  assert.equal(borrow(w, 600), "");
  assert.equal(lifetime(w).net, 0);
  assert.equal(lifetime(peer).net, 0);
  run(w, 600);
  assert.equal(peer.time, 0);
  const r = visit(load(w), 1)!;
  run(r, 620);
  assert.equal(r.peers![0].time, 600);
  assert.equal(timeline(r)[0].net, statement(r, false, 1)!.net);
  assert.equal(found(r, 5), "");
  assert.ok(r.peers!.find((p) => p.district!.id === 2)!.trends);
  assert.deepEqual(load(r), r);
});
test("增援只計成功委託，標準工時取同園同案，改政策不溯及既往", () => {
  const w = fresh();
  found(w, 3);
  establish(w);
  observe(w);
  const regular = duration(w, "赤狐", "救援");
  setPolicy(w, "救護增援");
  assert.equal(commission(w, "赤狐", "救援"), "");
  assert.ok(commission(w, "赤狐", "救援"));
  setPolicy(w, "考察增援");
  const r = lifetime(w);
  assert.equal(r.rescue, 1);
  assert.equal(r.field, 0);
  assert.equal(r.saved, regular - w.institute!.current!.due!);
  assert.equal(r.net, -80);
  assert.deepEqual(load(w), w);
});
test("生涯第一章真實通關並換章，重玩時保留既有摘要，拒絕竄改舊成績", () => {
  const w = newPark("生涯", 0, 0, 42);
  observe(w);
  const game = expand(w, 0, false).world!;
  hire(game, true);
  game.open = true;
  game.pricing.fee = 35;
  for (let i = 0; i < 2400 && !game.expedition!.result; i++) tick(game);
  assert.equal(game.expedition!.result, "過關");
  const next = replay(load(game), true);
  const retry = replay(load(next));
  assert.deepEqual(retry.trends!.chapters[0].record, lifetime(game));
  assert.deepEqual(load(retry), retry);
  retry.trends!.chapters[0].score++;
  assert.throws(() => load(retry));
});
test("一整月權威日結與月帳相符，拒絕竄改票券及重複日期", () => {
  const w = fresh();
  openLedger(w);
  observe(w);
  run(w, 18001);
  assert.equal(timeline(w, true)[0].net, statement(w, true, 1)!.net);
  assert.equal(timeline(w).length, 31);
  assert.deepEqual(load(w), w);
  const altered = load(w);
  altered.trends!.months[0].net++;
  assert.throws(() => load(altered));
  const z = load(w);
  z.trends!.day.prices[0].paid++;
  assert.throws(() => load(z));
  w.trends!.days[1] = w.trends!.days[0];
  assert.throws(() => load(w));
});
test("以空白日界輸入檢查三年後保留 60 日、24 月，終身統計未隨舊月移除", () => {
  const w = fresh();
  observe(w);
  for (let i = 1; i <= 1080; i++) {
    w.time = 600 * i;
    rollTrends(w);
  }
  assert.equal(w.trends!.days.length, 60);
  assert.equal(w.trends!.months.length, 24);
  assert.equal(w.trends!.months[0].from, 360 * 600);
  assert.equal(lifetime(w).from, 0);
  assert.deepEqual(load(w), w);
});
