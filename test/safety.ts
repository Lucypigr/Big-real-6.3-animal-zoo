import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/archive.ts";
import { expand, coalForest, foxDens } from "../src/blueprint.ts";
import { borrow, openLedger } from "../src/finance.ts";
import { feedback, stars } from "../src/reviews.ts";
import {
  startWatch,
  dispatch,
  alarm,
  sensors,
  evacuating,
} from "../src/safety.ts";
import { layLine, operate } from "../src/transport.ts";
import {
  fresh,
  edit,
  gate,
  hire,
  links,
  tick,
  type World,
} from "../src/world.ts";

const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
function park(fox = false) {
  const w = expand(fresh(), 0, false, fox ? foxDens : coalForest).world!;
  hire(w, true);
  w.open = true;
  openLedger(w);
  assert.equal(startWatch(w), "");
  return w;
}
test("保全需經同意才到職，無適用門不清場，未雇用的舊園維持原狀", () => {
  const w = fresh();
  w.open = true;
  run(w, 300);
  assert.equal("watch" in load(w), false);
  assert.ok(alarm(w));
  const cash = w.cash;
  w.cash = 89;
  assert.ok(startWatch(w));
  assert.equal(w.cash, 89);
  w.cash = cash;
  assert.equal(startWatch(w), "");
  assert.ok(startWatch(w));
  assert.equal(w.cash, cash - 90);
  const copy = structuredClone(w);
  assert.ok(alarm(w));
  assert.deepEqual(w, copy);
});
test("實際步行巡查降低風險，暫停巡查、監測器和持續值勤各有成本及效果", () => {
  const w = park(),
    s = w.watch!;
  run(w, 201);
  assert.ok(s.officer.t > 0);
  assert.equal(s.officer.p, gate);
  assert.match(edit(w, s.officer.path[0], "拆除")!, /保全/);
  assert.equal(load(w).watch!.officer.t, s.officer.t);
  run(w, 98);
  assert.equal(s.rounds, 1);
  assert.equal(s.risk, 0);
  s.patrol = false;
  run(w, 701);
  assert.equal(s.rounds, 1);
  assert.ok(s.risk >= 16);
  const risk = s.risk;
  assert.equal(sensors(w), "");
  assert.ok(sensors(w));
  assert.equal(s.risk, Math.max(risk - 25, 0));
  const control = structuredClone(w);
  control.watch!.monitor = false;
  run(w, 200);
  run(control, 200);
  assert.ok(s.risk < control.watch!.risk);
  assert.equal(load(w).finance!.totals.safety, 90 + 150 + 12 * 8);
});
test("封園演練逐段存讀，實際跨門引導和檢修，清空服務佇列並恢復售票", () => {
  let w = park();
  run(w, 400);
  w.watch!.auto = false;
  const tickets = w.tickets,
    sales = w.sales,
    visitors = w.guests.length;
  assert.ok(visitors > 0);
  const steps = w.guests.map((g) => [g.p, g.t, g.t ? g.path[0] : 0]);
  assert.equal(alarm(w), "");
  assert.deepEqual(
    w.guests.map((g) => [g.p, g.t, g.t ? g.path[0] : 0]),
    steps,
  );
  assert.ok(alarm(w));
  assert.equal(w.open, false);
  assert.ok(w.land.every((c) => !c.service && !c.queue.length));
  assert.ok(w.guests.every((g) => g.goal === gate && g.phase === 2));
  const e = w.watch!.incident!;
  assert.match(edit(w, e.door, "拆除")!, /救援/);
  assert.equal(dispatch(w), "");
  assert.ok(dispatch(w));
  const phases = new Set<string>(),
    positions: number[] = [];
  for (let t = 0; t < 1100 && evacuating(w); t++) {
    const stage = w.watch!.incident!.stage;
    if (!phases.has(stage)) {
      phases.add(stage);
      w = load(w);
      const replay = load(w);
      const other = structuredClone(w);
      tick(replay);
      tick(other);
      assert.deepEqual(replay, other);
    }
    const a = w.animals.find((a) => a.id === e.id)!,
      guard = w.watch!.officer;
    const from = a.p,
      p = guard.p;
    if (a.p === e.outside) assert.equal(w.guests.length, 0);
    tick(w);
    if (a.p !== from) {
      assert.ok(links(w, from).includes(a.p));
      positions.push(a.p);
    }
    if (guard.p !== p) assert.ok(links(w, p).includes(guard.p));
  }
  assert.deepEqual(
    [...phases],
    ["清場", "越界", "隔離", "引導", "檢修", "返回"],
  );
  assert.deepEqual(
    positions.slice(positions.indexOf(e.door), positions.indexOf(e.door) + 4),
    [e.door, e.outside, e.door, e.inside],
  );
  const s = w.watch!;
  assert.equal(s.drills, 1);
  assert.equal(s.accidents, 0);
  assert.equal(s.officer.p, gate);
  assert.equal(s.report!.count, visitors);
  assert.equal(s.report!.cost, 110);
  assert.equal(
    w.finance!.totals.safety,
    90 + 110 + 8 * Math.floor(w.time / 100),
  );
  assert.equal(w.sales, sales);
  assert.equal(w.tickets, tickets);
  assert.equal(
    w.reviews.filter((v) => v.evacuated && stars(v) <= 2).length,
    visitors,
  );
  assert.match(feedback(w.reviews), /緊急離園/);
  assert.equal(load(w).open, false);
  w.open = true;
  run(w, 200);
  assert.ok(w.tickets > tickets);
});
test("失巡導致自然事故，無人應答自動派員，雙狐園完成復原", () => {
  const w = park(true),
    s = w.watch!;
  s.patrol = s.auto = false;
  for (let i = 0; i < 6000 && !evacuating(w); i++) tick(w);
  assert.equal(s.incident!.drill, false);
  assert.equal(s.risk, 100);
  run(w, 298);
  assert.equal(s.incident!.responding, false);
  run(w, 2);
  assert.equal(s.incident!.responding, true);
  run(w, 900);
  assert.equal(load(w).watch!.accidents, 1);
  assert.equal(s.drills, 0);
  assert.equal(w.open, false);
});
test("接駁車在途中停駛，乘客保留步進位置，不扣未完成車資，結案後可復駛", () => {
  let w = park();
  borrow(w, 3600);
  w = expand(w, 1, false, coalForest).world!;
  assert.equal(layLine(w, 22, 67), "");
  assert.equal(operate(w), "");
  for (
    let i = 0;
    i < 900 &&
    !w.guests.some((g) => g.t && w.transport!.line!.onboard.includes(g.id));
    i++
  )
    tick(w);
  const line = w.transport!.line!,
    id = line.onboard[0],
    g = w.guests.find((g) => g.id === id)!;
  const spot = [g.p, g.t, g.path[0]];
  const income = w.transport!.income;
  assert.equal(alarm(w), "");
  assert.equal(line.mode, "停駛");
  assert.ok(operate(w));
  assert.deepEqual(line.onboard, []);
  assert.deepEqual([g.p, g.t, g.path[0]], spot);
  w = load(w);
  run(w, 900);
  assert.equal(w.transport!.income, income);
  assert.equal(w.guests.length, 0);
  assert.equal(operate(w), "");
  assert.ok(load(w).transport!.line);
});
test("拒絕跨格巡查、虛假救援目標、成本或階段及非法開園存檔", () => {
  const w = park();
  run(w, 220);
  assert.equal(alarm(w), "");
  const bad = [
    (u: World) => {
      u.watch!.officer.path = [222];
    },
    (u: World) => {
      u.watch!.incident!.id = 999999;
    },
    (u: World) => {
      u.watch!.incident!.cost = 45;
    },
    (u: World) => {
      u.watch!.incident!.stage = "隔離";
    },
    (u: World) => {
      u.open = true;
    },
  ];
  for (const alter of bad) {
    const broken = structuredClone(w);
    alter(broken);
    assert.throws(() => load(broken), /存檔格式/);
  }
  assert.equal(load(w).watch!.incident!.stage, "清場");
});

test("飛行動物跨門須清場，從空中重載保留去回方向，誘回後才結案", async () => {
  const { demo, catalog } = await import("../src/world.ts");
  const { rescueFlight } = await import("../src/safety.ts");
  const { flightArc } = await import("../src/flight.ts");
  for (const name of Object.keys(catalog) as (keyof typeof catalog)[]) {
    if (catalog[name].domain !== "飛行") continue;
    const w = demo(name);
    assert.equal(startWatch(w), "");
    run(w, 400);
    const visitors = w.guests.length;
    assert.ok(visitors);
    assert.equal(alarm(w), "");
    const stages = new Set<string>();
    let restored: World | undefined;
    for (let i = 0; i < 900 && w.watch!.incident; i++) {
      const e = w.watch!.incident;
      const a = w.animals.find((b) => b.id === e.id)!;
      const crossed = rescueFlight(w, a);
      if (crossed !== undefined) {
        assert.equal(w.guests.length, 0);
        assert.equal(a.path.at(-1), e.stage === "越界" ? e.outside : e.inside);
        if (a.p === e.door && a.t === 0) {
          assert.equal(crossed, 1);
          assert.equal(flightArc(a.t, 2, crossed).lift, 1);
          stages.add(e.stage);
          restored = load(w);
          const forged = structuredClone(w);
          forged.animals.find((b) => b.id === a.id)!.path = [
            e.stage === "越界" ? e.inside : e.outside,
          ];
          assert.throws(() => load(forged));
          const plain = structuredClone(w);
          delete plain.watch;
          assert.throws(() => load(plain));
        }
      }
      tick(w);
      if (restored) {
        tick(restored);
        if (i % 39 === 0) assert.deepEqual(restored, w);
      }
    }
    assert.deepEqual([...stages], ["越界", "引導"]);
    assert.deepEqual(restored, w);
    assert.equal(w.watch!.report!.cost, 110);
    assert.equal(w.watch!.report!.count, visitors);
    assert.equal(w.open, false);
    w.open = true;
    const tickets = w.tickets;
    run(w, 250);
    assert.ok(w.tickets > tickets);
  }
});
test("飛行門內坡差阻止起飛，平整後可由實際失巡觸發警報", async () => {
  const { demo } = await import("../src/world.ts");
  const w = demo("黑鳶");
  assert.equal(startWatch(w), "");
  assert.equal(edit(w, 79, "升高"), "");
  const before = structuredClone(w);
  assert.ok(alarm(w));
  assert.deepEqual(w, before);
  assert.equal(edit(w, 79, "降低"), "");
  w.watch!.patrol = false;
  w.watch!.risk = 99;
  run(w, 100);
  for (let i = 0; i < 600 && !w.watch!.incident; i++) tick(w);
  assert.equal(w.watch!.incident!.drill, false);
  for (let i = 0; i < 1000 && w.watch!.incident; i++) tick(w);
  assert.equal(load(w).watch!.accidents, 1);
});
