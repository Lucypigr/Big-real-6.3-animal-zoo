import assert from "node:assert/strict";
import { test } from "node:test";
import { decode } from "../src/archive.ts";
import { expand } from "../src/blueprint.ts";
import { forecast } from "../src/forecast.ts";
import {
  borrow,
  dayTicks,
  emergency,
  installment,
  openLedger,
  repay,
  statement,
  terms,
} from "../src/finance.ts";
import { edit, fresh, hire, tick, upkeep, type World } from "../src/world.ts";

function run(w: World, count: number) {
  for (let i = 0; i < count; i++) tick(w);
}
function load(w: World) {
  return decode(JSON.stringify({ world: w, date: "2026-12-29" })).world;
}
function twoStages() {
  let w = fresh();
  assert.equal(expand(expand(w, 0).world!, 1).world, undefined);
  assert.equal(borrow(w, 600), "");
  for (const i of [0, 1]) w = expand(w, i).world!;
  return w;
}
test("舊檔沒有帳本仍可逐欄重播，啟用時不倒填先前支出", () => {
  const w = fresh();
  assert.equal(edit(w, 22, "步道"), "");
  run(w, dayTicks + 37);
  assert.ok(!Object.hasOwn(w, "finance"));
  assert.deepEqual(load(w), w);
  const opening = w.cash;
  openLedger(w);
  assert.equal(statement(w)?.opening, opening);
  assert.equal(statement(w)?.net, 0);
  run(w, dayTicks);
  assert.equal(statement(w, false, 1)?.delta("maintenance"), upkeep(w) * 6);
  assert.deepEqual(load(w), w);
});
test("各方案六期，還本不列支出，恰到期存讀不重扣", () => {
  for (const amount of terms) {
    let w = fresh();
    assert.equal(borrow(w, amount), "");
    const same = structuredClone(w);
    assert.ok(borrow(w, amount));
    assert.deepEqual(w, same);
    let remaining = amount;
    for (let n = 0; n < 6; n++) {
      run(w, dayTicks - 1);
      assert.equal(w.finance!.loan!.balance, remaining);
      const before = w.cash;
      tick(w);
      assert.equal(before - w.cash, amount / 6 + remaining / 50 + upkeep(w));
      remaining -= amount / 6;
      assert.equal(w.finance!.loan?.balance ?? 0, remaining);
      const after = load(w);
      assert.deepEqual(after, w);
      w = after;
    }
    assert.ok(!w.finance?.loan);
    assert.equal(w.finance?.totals.interest, (amount * 7) / 100);
    assert.equal(w.spent, 36 + (amount * 7) / 100);
    assert.equal(statement(w, true)?.net, -w.spent);
    assert.equal(w.cash, 6000 - w.spent);
    assert.ok(repay(w));
  }
});
test("主動還本可以提前結清，不收取未來各期利息", () => {
  const w = fresh();
  for (const invalid of [-1, 0, 1, 100000, NaN]) assert.ok(borrow(w, invalid));
  assert.ok(!w.finance);
  borrow(w, 1800);
  assert.ok(emergency(w));
  assert.deepEqual(installment(w.finance!.loan!), {
    principal: 300,
    interest: 36,
    total: 336,
  });
  assert.equal(repay(w), "");
  assert.equal(w.finance!.loan!.due, dayTicks * 2);
  assert.equal(repay(w, true), "");
  assert.equal(w.cash, 5934);
  assert.equal(w.finance!.totals.interest, 66);
  assert.equal(statement(w)?.delta("repayments"), 1800);
  assert.equal(statement(w)?.net, -66);
  assert.deepEqual(load(w), w);
});
test("實際借款建兩期後缺款順延，周轉僅一次，恢復營運自動扣款", () => {
  let w = twoStages();
  assert.equal(w.cash, 380);
  run(w, dayTicks);
  assert.equal(w.cash, -64);
  const prior = structuredClone(w);
  assert.ok(repay(w));
  assert.deepEqual(w, prior);
  assert.equal(emergency(w), "");
  assert.equal(w.cash, 536);
  w = load(w);
  assert.equal(w.finance!.loan!.balance, 1200);
  assert.ok(emergency(w));
  tick(w);
  assert.equal(w.finance!.loan!.balance, 1100);
  assert.equal(w.cash, 412);
  assert.equal(statement(w)?.opening, 536);
  assert.equal(statement(w, false, 1)?.closing, 536);
  assert.equal(statement(w, false, 1)?.delta("draws"), 1200);
  w.open = true;
  hire(w, true);
  w.pricing.fee = 35;
  run(w, 11 * dayTicks);
  assert.ok(!w.finance!.loan);
  const month = statement(w, true)!;
  assert.equal(month.opening, 6000);
  assert.equal(month.closing, w.cash);
  assert.equal(month.delta("wages"), 20 * 66);
  assert.equal(month.delta("interest"), 156);
  assert.equal(month.unclassified, 0);
  assert.equal(
    month.sites.reduce((n, s) => n + s.sales, 0),
    w.sales,
  );
  assert.ok(month.sites.some((s) => s.supplies > 0));
  assert.equal(
    month.sites.reduce((n, s) => n + s.supplies, 0),
    w.keeper!.delivered * 35,
  );
  assert.deepEqual(load(w), w);
});
test("試算會包含實際扣款和本金，不變更正式存檔", () => {
  const w = twoStages();
  const snapshot = structuredClone(w);
  for (const row of forecast(w)) {
    const live = structuredClone(w);
    live.open = true;
    live.pricing.fee = row.fee;
    run(live, 600);
    assert.equal(live.cash - w.cash, row.net);
    assert.equal(row.repayments, row.fee === 55 ? 0 : 100);
    if (row.fee === 55) assert.equal(row.admissions, 0);
    assert.equal(
      row.net,
      row.sales + row.tickets - row.spent - row.repayments!,
    );
  }
  assert.deepEqual(w, snapshot);
});
test("跨月保留近三十帳日和十二月，整月邊界開帳後可重載", () => {
  const w = fresh();
  run(w, 30 * dayTicks);
  openLedger(w);
  assert.deepEqual(load(w), w);
  run(w, 30 * dayTicks * 12 + 1);
  assert.equal(w.finance!.days.length, 30);
  assert.equal(w.finance!.months.length, 12);
  assert.equal(statement(w, true, 1)?.delta("maintenance"), 180);
  assert.equal(statement(w, true, 1)?.period, 13);
  assert.equal(statement(w, true)?.period, 14);
  assert.deepEqual(load(w), w);
});
test("攔截偽造本金、錯期、倒退帳本及無效地格", () => {
  const w = fresh();
  borrow(w, 600);
  run(w, 1201);
  assert.deepEqual(load(w), w);
  for (const change of [
    (x: World) => (x.finance!.loan!.balance += 100),
    (x: World) => (x.finance!.loan!.due = -1),
    (x: World) => (x.finance!.totals.interest = -5),
    (x: World) => x.finance!.days[1].tick--,
    (x: World) => (x.finance!.days[1].spent = 1e9),
    (x: World) => (x.finance!.totals.cups[225] = 1),
    (x: World) => x.cash++,
    (x: World) => (x.finance!.months = []),
    (x: World) => (x.finance!.totals.draws += 600),
  ]) {
    const bad = structuredClone(w);
    change(bad);
    assert.throws(() => load(bad));
  }
});

import { cashStudy, rotationOptions, remaining, horizon, policies, prepare, projectCash, type CashRow } from "../src/cashStudy.ts";
import { demo } from "../src/world.ts";
import { toggleClerk } from "../src/gift.ts";
import { enableCleaning, recruitCleaner, installBin } from "../src/cleaning.ts";
import { newPark } from "../src/regions.ts";
import { toggle } from "../src/sandbox.ts";

test("十日比較從目前票價起算，只有可負擔的整批方案，套用不快進",()=>{
  const w=demo();
  assert.equal(edit(w,36,"禮品店"),"");
  assert.equal(toggleClerk(w,36),"");
  assert.equal(enableCleaning(w),"");
  assert.equal(recruitCleaner(w),"");
  w.pricing.fee=35;
  const before=structuredClone(w);
  const plan=policies(w,35).at(-1)!;
  assert.deepEqual(plan,{fee:35,bins:[36,50],shops:[36]});
  const draft=prepare(w,plan)!;
  assert.equal(draft.cash,w.cash-64);
  assert.equal(draft.time,w.time);
  assert.equal(draft.land[36].gift!.open,false);
  assert.equal(draft.cleaning!.installed,2);
  assert.deepEqual(load(draft),draft);
  assert.deepEqual(w,before);
  assert.equal(prepare(draft,plan),undefined);
  const low=structuredClone(w);
  low.cash=63;
  assert.ok(policies(low,35).every(p=>!p.bins.length));
  assert.equal(prepare(low,plan),undefined);
  assert.equal(installBin(low,36),"");
  assert.equal(prepare(low,plan),undefined);
  assert.equal(low.cash,31);
  const rows:CashRow[]=[];
  cashStudy(w,row=>rows.push(row));
  assert.equal(rows[0].plan.fee,35);
  assert.equal(new Set(rows.map(r=>JSON.stringify(r.plan))).size,rows.length);
  assert.ok(rows.length>=7 && rows.length<=10);
  const more=remaining(w,rows);
  assert.equal(rows.length+more.length,16);
  assert.ok(more.every(plan=>!rows.some(r=>JSON.stringify(r.plan)===JSON.stringify(plan))));
  assert.deepEqual(w,before);
  const row=rows.find(r=>r.plan.fee===35 && r.plan.bins.length && r.plan.shops.length)!;
  const live=load(draft);
  for(const balance of row.days){
    run(live,dayTicks);
    assert.equal(live.cash,balance);
  }
  assert.equal(row.income,live.tickets-w.tickets+live.sales-w.sales);
  assert.equal(row.out,live.spent-w.spent);
  assert.equal(row.gifts,0);
  const high=rows.find(r=>r.plan.fee===55)!;
  assert.equal(high.tickets,0);
  assert.ok(high.refused>0 && high.first!==null && high.low<0);
});

test("十天日帳從開帳、日界、日中與跨月起算，排除貸款本金",()=>{
  const w=fresh();
  openLedger(w);
  assert.equal(borrow(w,600),"");
  for(const t of [0,600,631,17999,18005]){
    run(w,t-w.time);
    const trial=structuredClone(w);
    const r=projectCash(w,policies(w,w.pricing.fee)[0]);
    assert.equal(r.days.length,10);
    run(trial,horizon);
    assert.equal(r.income,0);
    assert.equal(r.end,trial.cash);
    assert.equal(r.credit,(trial.finance!.loan?.balance??0)-(w.finance!.loan?.balance??0));
    assert.equal(w.time,t);
  }
});
test("沙盒補貼獨立列出，未算成營運收入",()=>{
  const w=newPark("沙盒",0,0,497);
  assert.equal(toggle(w,"無限資金"),"");
  assert.equal(edit(w,22,"步道"),"");
  const r=projectCash(w,policies(w,25)[0]);
  assert.equal(r.income,0);
  assert.equal(r.support,r.out);
  assert.equal(r.end,w.cash);
  assert.equal(r.health,null);
});

test("班次比較不重算既有班表，驗證早班食臺缺料與最低健康",()=>{
  const w=demo();
  openLedger(w);
  const current=policies(w,35)[0];
  const shifts=rotationOptions(w,current,[]);
  assert.deepEqual(shifts.map(r=>r.shift),["全天","早班","晚班"]);
  const row=projectCash(w,shifts[1]);
  assert.equal(rotationOptions(w,current,[row]).length,2);
  assert.equal(rotationOptions(w,shifts[1],[]).length,0);
  assert.equal(w.shifts,undefined);
  const live=load(prepare(w,shifts[1])!);
  assert.equal(live.shifts!.補給員!.shift,"早班");
  assert.equal(rotationOptions(live,current,[]).length,2);
  let empty=0,health=100;
  for(let i=0;i<horizon;i++){
    tick(live);
    empty+=live.land.filter(c=>c.type==="食臺" && !c.stock).length;
    for(const a of live.animals)health=Math.min(health,a.health);
  }
  assert.equal(live.cash,row.end);
  assert.equal(row.health,health);
  assert.equal(row.empty,empty);
  const park=fresh();
  openLedger(park);
  assert.deepEqual(rotationOptions(park,current,[]),[]);
  assert.equal(prepare(park,shifts[1]),undefined);
});

import { setTeaPrice, teaRoute, teaRevenue, totalCups } from "../src/tea.ts";
test("三種單價：實際消費、杯數、垃圾、日帳與分店收入守恆", () => {
  const demand = [];
  for (const price of [8, 12, 16] as const) {
    const w = demo(),
      p = w.land.findIndex((c) => c.type === "茶屋");
    assert.equal(enableCleaning(w), "");
    assert.equal(setTeaPrice(w, p, price), "");
    run(w, 700);
    const cups = w.land[p].cups!;
    demand.push(cups);
    assert.ok(cups > 0);
    assert.equal(totalCups(w), cups);
    assert.equal(w.sales, price * cups);
    assert.equal(teaRevenue(w.land[p]), w.sales);
    assert.equal(w.cleaning!.created, cups);
    const daily = [statement(w, false, 1)!, statement(w)!];
    assert.equal(
      daily.reduce((n, r) => n + r.delta("sales"), 0),
      w.sales,
    );
    assert.equal(
      daily.flatMap((r) => r.sites).reduce((n, r) => n + r.sales, 0),
      w.sales,
    );
    assert.deepEqual(load(w), w);
    if (price === 12) assert.equal(w.teaMix, undefined);
  }
  assert.ok(demand[2] < demand[1]);
});
test("低價在途客保價、排隊讀檔與再調價，僅完成服務時扣款一次", () => {
  const w = demo(),
    p = w.land.findIndex((c) => c.type === "茶屋");
  setTeaPrice(w, p, 8);
  while (!w.guests.some((g) => g.phase === 1 && g.goal === p) && w.time < 500)
    tick(w);
  const buyer = w.guests.find((g) => g.phase === 1 && g.goal === p)!;
  assert.ok(buyer.path.length);
  const cash = w.cash,
    budget = buyer.budget,
    stock = w.land[p].stock;
  setTeaPrice(w, p, 12);
  setTeaPrice(w, p, 16);
  assert.equal(w.cash, cash);
  assert.equal(buyer.teaOffer!.cap, 8);
  const other = load(w);
  while (!w.sales && w.time < 650) {
    tick(w);
    tick(other);
  }
  assert.equal(w.sales, 8);
  assert.equal(buyer.budget, budget - 8);
  assert.equal(w.land[p].stock, stock - 1);
  assert.deepEqual(w, other);
  assert.deepEqual(load(w), w);
  const bad = structuredClone(w);
  bad.land[p].teaMix!.low++;
  assert.throws(() => load(bad));
  w.teaMix!.high++;
  assert.throws(() => load(w));
});
test("雙店分流比較實際單價、缺貨與購買上限，無效選擇不寫入", () => {
  const w = fresh();
  for (const p of [6, 8]) assert.equal(edit(w, p, "茶屋"), "");
  const before = structuredClone(w);
  assert.ok(setTeaPrice(w, 7, 8));
  assert.ok(setTeaPrice(w, 6, 9 as 8));
  assert.deepEqual(w, before);
  assert.deepEqual(teaRoute(w, 7), [6]);
  setTeaPrice(w, 8, 8);
  assert.deepEqual(teaRoute(w, 7), [8]);
  w.land[8].stock = 0;
  assert.deepEqual(teaRoute(w, 7), [6]);
  setTeaPrice(w, 6, 16);
  const g = { id: 1, budget: 15 } as World["guests"][number];
  assert.equal(teaRoute(w, 7, false, g), null);
  g.budget = 16;
  assert.deepEqual(teaRoute(w, 7, false, g), [6]);
  g.id = 3;
  assert.equal(teaRoute(w, 7, false, g), null);
});
test("拆掉折扣店後全園保留歷史杯數與金額，同址重建恢復原價", () => {
  const w = demo();
  assert.equal(edit(w, 6, "茶屋"), "");
  setTeaPrice(w, 6, 8);
  setTeaPrice(w, 50, 16);
  run(w, 550);
  w.open = false;
  run(w, 550);
  const cups = totalCups(w),
    sales = w.sales;
  assert.ok(w.land[6].cups! > 0);
  assert.equal(edit(w, 6, "拆除"), "");
  const again = load(w);
  assert.equal(totalCups(again), cups);
  assert.equal(again.sales, sales);
  assert.equal(edit(again, 6, "茶屋"), "");
  assert.equal(again.land[6].teaPrice, undefined);
  assert.equal(teaRevenue(again.land[6]), 0);
  assert.deepEqual(load(again), again);
});

import { projectTea } from "../src/teaStudy.ts";
test("茶價試算與真實一天的分店分流、庫存、收入和期末現金逐筆一致", () => {
  const w = demo();
  assert.equal(edit(w, 6, "茶屋"), "");
  const before = structuredClone(w);
  for (const price of [8, 12, 16] as const) {
    const row = projectTea(w, 50, price);
    assert.deepEqual(w, before);
    const real = load(w);
    assert.equal(setTeaPrice(real, 50, price), "");
    run(real, dayTicks);
    assert.equal(row.end, real.cash);
    assert.equal(row.revenue, real.sales - w.sales);
    for (const d of row.details) {
      const c = real.land[d.p];
      assert.equal(d.cups, c.cups ?? 0);
      assert.equal(d.revenue, teaRevenue(c));
      assert.equal(d.stock, c.stock);
    }
    if (price === 16) {
      assert.ok(row.details[1].refused > 0);
      assert.ok(row.details[0].cups > 0);
    } else assert.equal(row.details[1].refused, 0);
    assert.deepEqual(load(real), real);
  }
});
test("茶價試算不把斷貨或休園當價格拒絕，不可套用到入口", () => {
  const w = demo();
  w.staff = false;
  w.keeper = null;
  w.land[50].stock = 0;
  const empty = projectTea(w, 50, 16);
  assert.equal(empty.details[0].empty, dayTicks);
  assert.equal(empty.details[0].refused, 0);
  assert.equal(empty.cups, 0);
  w.land[50].stock = 10;
  w.open = false;
  const closed = projectTea(w, 50, 16);
  assert.equal(closed.details[0].refused, 0);
  assert.equal(closed.revenue, 0);
  assert.throws(() => projectTea(w, 7, 12));
});
test("漲價試算保留在途折扣，不重算開店前的歷史收入", () => {
  const w = demo();
  setTeaPrice(w, 50, 8);
  while (
    (!w.sales || !w.guests.some((g) => g.phase === 1 && g.goal === 50)) &&
    w.time < 500
  )
    tick(w);
  assert.ok(
    w.sales > 0 && w.guests.some((g) => g.phase === 1 && g.goal === 50),
  );
  const row = projectTea(w, 50, 16);
  const real = load(w);
  setTeaPrice(real, 50, 16);
  run(real, dayTicks);
  assert.equal(row.revenue, real.sales - w.sales);
  assert.ok(row.revenue < 16 * row.cups);
});

test("茶屋跨三日試算不重置庫存或在途報價，各日收入與缺貨逐格相符",()=>{
 const w=demo();
 assert.equal(edit(w,6,"茶屋"),"");
 run(w,235);
 const raw=JSON.stringify(w),row=projectTea(w,50,16,3);
 assert.equal(JSON.stringify(w),raw);
 assert.equal(setTeaPrice(w,50,16),"");
 assert.equal(row.daily.length,3);
 for(const day of row.daily){
  const before=w.sales,own=teaRevenue(w.land[50]),cups=(w.land[6].cups??0)+(w.land[50].cups??0);
  let empty=0;
  for(let i=0;i<dayTicks;i++){tick(w);if(!w.land[50].stock)empty++}
  assert.deepEqual(day,{revenue:w.sales-before,own:teaRevenue(w.land[50])-own,cups:(w.land[6].cups??0)+(w.land[50].cups??0)-cups,empty,end:w.cash});
 }
 assert.equal(row.daily.reduce((n,d)=>n+d.revenue,0),row.revenue);
 assert.equal(row.daily.reduce((n,d)=>n+d.empty,0),row.details.find(d=>d.p===50)!.empty);
});
