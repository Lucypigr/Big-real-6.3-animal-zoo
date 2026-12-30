import { toggleDepot } from "../src/depot.ts";
import { pondPlan } from "../src/pondPlan.ts";
import { isAirBreather, pelagic } from "../src/ichthyosaurs.ts";
import { isSkate } from "../src/skates.ts";
import { isBenthos } from "../src/catsharks.ts";
import { isPercid } from "../src/school.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick, edit, gate, N } from "../src/world.ts";
test("有收入、消耗、飲水，存檔重播一致", () => {
  const w = demo();
  let drink = false,
    eat = false;
  for (let i = 0; i < 1500; i++) {
    tick(w);
    drink ||= w.animals.some((a) => a.action === "飲水");
    eat ||= w.animals.some((a) => a.action === "進食");
  }
  assert.ok(drink && eat && w.sales && w.views);
  assert.equal(w.cash, 6000 + w.tickets + w.sales - w.spent);
  const v = structuredClone(w);
  for (let i = 0; i < 100; i++) {
    tick(v);
    tick(w);
  }
  assert.deepEqual(v, w);
});
test("拒絕切斷入口且不扣款", () => {
  const w = demo(),
    old = structuredClone(w);
  assert.ok(edit(w, gate + N, "拆除"));
  assert.deepEqual(w, old);
});
import { decode } from "../src/archive.ts";
test("可攜存檔拒絕損壞資料、重複個體、未知版本", () => {
  const w = demo();
  for (let i = 0; i < 350; i++) tick(w);
  const raw = () =>
    JSON.stringify({ date: new Date().toISOString(), world: w });
  assert.deepEqual(decode(raw()).world, w);
  assert.throws(() => decode(raw().slice(0, -1)));
  w.version = 2;
  assert.throws(() => decode(raw()));
  w.version = 1;
  w.animals[1].id = w.animals[0].id;
  assert.throws(() => decode(raw()));
});
test("多種子連續營運，收支守恆、容量及預約一致", () => {
  for (const seed of [497, 20261228, 4294967295]) {
    const w = demo();
    w.seed = seed;
    for (let i = 0; i < 18000; i++) {
      tick(w);
      if (i % 50 === 0) {
        assert.equal(w.cash, 6000 + w.tickets + w.sales - w.spent);
        const cells = new Set<number>();
        for (const a of w.animals) {
          assert.ok(!cells.has(a.p));
          cells.add(a.p);
          if (a.t > 0) {
            assert.ok(!cells.has(a.path[0]));
            cells.add(a.path[0]);
          }
          assert.ok(["池塘", "草地", "食臺"].includes(w.land[a.p].type));
        }
        assert.ok(w.land.every((c) => c.queue.length <= 6 && c.stock >= 0));
        const snapshot = JSON.stringify({
          date: new Date().toISOString(),
          world: w,
        });
        assert.equal(decode(snapshot).world.time, i + 1);
      }
    }
    w.open = false;
    for (let i = 0; i < 750; i++) tick(w);
    assert.equal(w.guests.length, 0);
    assert.equal(w.land.flatMap((c) => c.queue).length, 0);
    assert.ok(w.sales > 0);
  }
});
test("無給養受傷後，可治療及補料。資金不足不得改動狀態", () => {
  const w = demo();
  w.staff = false;
  w.open = false;
  for (const c of w.land) if (c.type === "食臺") c.stock = 0;
  for (let i = 0; i < 700; i++) tick(w);
  const a = w.animals[0];
  assert.ok(a.health < 100);
  assert.equal(edit(w, a.p, "治療"), "");
  assert.equal(a.health, 100);
  const p = w.land.findIndex((c) => c.type === "食臺");
  assert.equal(edit(w, p, "補料"), "");
  assert.equal(w.land[p].stock, 10);
  w.cash = 0;
  const old = structuredClone(w);
  assert.ok(edit(w, p, "補料"));
  assert.deepEqual(w, old);
});
test("異齒龍只在岸邊飲水，拒絕未隔離的肉食動物引進", () => {
  const w = demo("異齒龍");
  assert.equal(w.animals.length, 2);
  assert.ok(edit(w, 7 + 7 * N, "異齒龍"));
  assert.ok(edit(w, 4 + 5 * N, "灣鱷"));
  assert.equal(edit(w, 0, "灣鱷"), "");
  let shore = false;
  for (let i = 0; i < 1600; i++) {
    tick(w);
    for (const a of w.animals.filter((a) => a.species === "異齒龍")) {
      assert.notEqual(w.land[a.p].type, "池塘");
      if (a.action === "飲水" && a.thirst < 5) shore = true;
    }
  }
  assert.ok(shore);
});
import { clearSight, fresh, route } from "../src/world.ts";
test("樹木遮擋與地形跨區更新，不沿用編輯前的通路", () => {
  const w = fresh();
  const p = 4 + N * 4;
  assert.ok(clearSight(w, p, p + 2));
  assert.equal(edit(w, p + 1, "林木"), "");
  assert.equal(clearSight(w, p, p + 2), false);
  assert.equal(edit(w, p + 1, "拆除"), "");
  assert.deepEqual(
    route(w, p, true, (d) => d === p + 1),
    [p + 1],
  );
  for (let i = 0; i < 2; i++) assert.equal(edit(w, p + 1, "升高"), "");
  assert.equal(
    route(w, p, true, (d) => d === p + 1),
    null,
  );
  assert.equal(edit(w, p + 1, "降低"), "");
  assert.deepEqual(
    route(w, p, true, (d) => d === p + 1),
    [p + 1],
  );
});
test("禁止拆除隔離不同肉食物種的最後圍欄", () => {
  const w = demo("異齒龍");
  assert.equal(edit(w, 0, "灣鱷"), "");
  const before = structuredClone(w);
  assert.ok(edit(w, 3 + N * 6, "拆除"));
  assert.deepEqual(w, before);
});
import { ParkClock } from "../src/clock.ts";
test("低幀率與長停頓保留所有前景 tick，暫停和切換園區不重播", () => {
  const clock = new ParkClock(0);
  let n = 0;
  const run = (now: number, rate = 1) => clock.advance(now, rate, () => n++);
  assert.equal(run(1530), 0.3);
  assert.equal(n, 15);
  run(11530, 0);
  assert.equal(n, 15);
  run(14530, 4);
  assert.equal(n, 95);
  assert.equal(run(14530), 0.3);
  assert.equal(n, 135);
  clock.reset(40000);
  assert.equal(run(40050), 0.5);
  assert.equal(n, 135);
});

import { guide } from "../src/guide.ts";
test("建園指引判斷實際連通，不用設施總數推論，也不影響亂數", () => {
  const w = fresh();
  assert.ok(!guide(w).some(([done]) => done));
  assert.equal(edit(w, 52, "觀景臺"), "");
  assert.equal(guide(w)[0][0], false);
  for (const p of [22, 37]) assert.equal(edit(w, p, "步道"), "");
  assert.equal(guide(w)[0][0], true);
  const ready = demo();
  for (let i = 0; i < 500; i++) tick(ready);
  const before = structuredClone(ready);
  assert.ok(guide(ready).every(([done]) => done));
  assert.deepEqual(ready, before);
});
test("缺一段圍欄而能走到地圖邊界時，指引保留棲地待辦", () => {
  const w = demo();
  assert.equal(guide(w)[2][0], true);
  assert.equal(edit(w, 3 + 6 * N, "拆除"), "");
  assert.equal(guide(w)[2][0], false);
});

import { level } from "../src/detail.ts";
test("相機跨越細節距離時保留回差，近觀才升級完整模型", () => {
  assert.equal(level(4, undefined, true), "");
  assert.equal(level(4.72, "", true), "");
  assert.equal(level(4.72, "-mid", true), "-mid");
  assert.equal(level(10, "-far", true), "-far");
  assert.equal(level(10, "-mid", true), "-mid");
  assert.equal(level(12, "-mid", true), "-far");
});
test("進食保存接近方向，舊版可缺此欄，不能指定不相鄰位置", () => {
  const w = demo(),
    a = w.animals[0];
  for (let i = 0; i < 800 && a.action !== "進食"; i++) tick(w);
  assert.equal(a.action, "進食");
  assert.notEqual(a.arrivalFrom, undefined);
  const raw = () =>
    JSON.stringify({ world: w, date: new Date().toISOString() });
  assert.deepEqual(decode(raw()).world, w);
  delete a.arrivalFrom;
  assert.deepEqual(decode(raw()).world, w);
  a.arrivalFrom = a.p;
  assert.throws(() => decode(raw()));
});

import { near } from "../src/world.ts";
test("錦鯉限同高水域，岸邊實際進食後才消耗一份，未完成不可拆臺", () => {
  const w = fresh(),
    p = 6 * N + 6;
  assert.ok(edit(w, p, "錦鯉"));
  assert.equal(edit(w, p, "池塘"), "");
  assert.ok(edit(w, p, "錦鯉"));
  assert.equal(edit(w, p + 1, "池塘"), "");
  assert.equal(edit(w, p + 2, "食臺"), "");
  assert.equal(edit(w, p, "錦鯉"), "");
  assert.ok(edit(w, p + 1, "拆除"));
  const a = w.animals[0];
  for (let i = 0; i < 40; i++) tick(w);
  assert.equal(w.land[p + 2].stock, 10);
  assert.ok(a.hunger > 64);
  for (let i = 0; i < 10; i++) tick(w);
  assert.equal(a.p, p + 1);
  assert.equal(a.mealSource, p + 2);
  assert.equal(w.land[p + 2].stock, 9);
  assert.ok(edit(w, p + 2, "拆除"));
  const raw = () =>
    JSON.stringify({ world: w, date: new Date().toISOString() });
  const copy = decode(raw()).world;
  a.p = p + 2;
  assert.throws(() => decode(raw()));
  a.p = p + 1;
  for (let i = 0; i < 150; i++) {
    tick(w);
    tick(copy);
  }
  assert.deepEqual(copy, w);
});
test("三尾錦鯉在雙岸補給下的三組種子長測，驗證水域、排隊、健康和入帳", () => {
  for (const seed of [497, 20261228, 4294967295]) {
    const w = demo("錦鯉");
    w.seed = seed;
    const meals = new Set<number>();
    for (let i = 0; i < 18000; i++) {
      tick(w);
      const occupied = new Set<number>();
      for (const a of w.animals) {
        assert.equal(w.land[a.p].type, "池塘");
        assert.ok(
          a.path.every(
            (n) => w.land[n].type === "池塘" && w.land[n].h === w.land[a.p].h,
          ),
        );
        assert.ok(!occupied.has(a.p));
        occupied.add(a.p);
        if (a.mealSource !== undefined) {
          assert.ok(near(a.p).includes(a.mealSource));
          assert.equal(a.action, "進食");
          meals.add(a.id);
        }
        assert.equal(a.health, 100);
      }
    }
    assert.equal(meals.size, 3);
    assert.ok(w.sales > 0 && w.views > 0);
    assert.equal(w.cash, 6000 + w.tickets + w.sales - w.spent);
  }
});
test("岸邊缺料不會憑空解決飢餓，補料後恢復", () => {
  const w = demo("錦鯉");
  w.staff = false;
  for (const l of w.land) if (l.type === "食臺") l.stock = 0;
  for (let i = 0; i < 600; i++) tick(w);
  assert.ok(w.animals.every((a) => a.hunger > 90 && a.health < 100));
  for (const [i, l] of w.land.entries())
    if (l.type === "食臺") assert.equal(edit(w, i, "補料"), "");
  for (let i = 0; i < 400; i++) tick(w);
  assert.ok(w.animals.every((a) => a.hunger < 45));
});
test("保留空水道，防止引進或拆除後全池無法移動", () => {
  const w = fresh();
  for (const p of [80, 81, 82]) assert.equal(edit(w, p, "池塘"), "");
  assert.equal(edit(w, 80, "錦鯉"), "");
  assert.equal(edit(w, 81, "錦鯉"), "");
  const before = structuredClone(w);
  assert.ok(edit(w, 82, "錦鯉"));
  assert.ok(edit(w, 82, "拆除"));
  assert.deepEqual(w, before);
});
test("單岸補給不因排隊挨餓，兩個角落各自連跑三組種子", () => {
  for (const station of [5 + 5 * N, 9 + 7 * N]) {
    for (const seed of [497, 20261228, 4294967295]) {
      const w = demo("錦鯉");
      w.seed = seed;
      assert.equal(edit(w, station, "拆除"), "");
      const meals = new Map(w.animals.map((a) => [a.id, 0]));
      for (let i = 0; i < 18000; i++) {
        tick(w);
        const cells = new Set<number>();
        for (const a of w.animals) {
          assert.equal(
            a.health,
            100,
            JSON.stringify([station, seed, i, a.id, a.hunger]),
          );
          for (const p of a.t > 0 ? [a.p, a.path[0]] : [a.p]) {
            assert.ok(!cells.has(p));
            cells.add(p);
          }
          if (a.action === "進食" && a.timer === 35) {
            assert.ok(
              a.mealSource !== undefined && near(a.p).includes(a.mealSource),
            );
            assert.equal(w.land[a.mealSource].type, "食臺");
            meals.set(a.id, meals.get(a.id)! + 1);
          }
        }
      }
      for (const n of meals.values()) assert.ok(n >= 30);
    }
  }
});

import { forestFloor, pitch, rim, step, terrain } from "../src/terrain.ts";
test("外圍地表不跨進池底，平地只保留頂面與外緣", () => {
  const { land } = fresh(),
    g = terrain(land);
  const faces = Object.values(g).flatMap((m) => m.cells);
  assert.equal(faces.length, N * N + 4 * N);
  assert.equal(new Set(faces).size, N * N);
  const floor = forestFloor();
  let area = 0;
  for (let j = 0; j < floor.positions.length; j += 12) {
    const [a, , c, , , , b, , d] = floor.positions.slice(j);
    const edge = (N * pitch) / 2;
    assert.ok(b <= -edge || a >= edge || d <= -edge || c >= edge);
    area += (b - a) * (d - c);
  }
  assert.equal(area, 200 ** 2 - (pitch * N) ** 2);
});
test("最高岸壁直達最低池底，外緣低池封口，每對三角形映回同一格", () => {
  const { land } = fresh();
  land[0].type = "池塘";
  land[0].h = -3;
  land[1].h = 3;
  const g = terrain(land),
    bottom = -3 * step - 1.32;
  assert.ok(bottom < rim);
  assert.deepEqual(g.bed.cells, [0, 0, 0]);
  assert.equal(Math.max(...g.bed.positions.filter((_, i) => i % 3 === 1)), rim);
  for (const m of Object.values(g)) {
    assert.equal(m.cells.length * 6, m.indices.length);
    for (let i = 0; i < m.cells.length; i++) {
      const p = m.positions.slice(12 * i, 12 * i + 12);
      const n = m.normals.slice(12 * i, 12 * i + 3);
      const u = p.slice(3, 6).map((v, k) => v - p[k]),
        v = p.slice(9, 12).map((v, k) => v - p[k]);
      const cross = [
        v[1] * u[2] - v[2] * u[1],
        v[2] * u[0] - v[0] * u[2],
        v[0] * u[1] - v[1] * u[0],
      ];
      assert.ok(cross.reduce((sum, val, j) => sum + val * n[j], 0) > 0);
      if (m.cells[i] === 1 && n[0] === -1) {
        assert.equal(p[1], 3 * step);
        assert.ok(Math.abs(p[10] - bottom) < 1e-8);
      }
    }
  }
});

import { angleDelta, steering, waterDepth } from "../src/motion.ts";
test("轉彎依模擬時間，跳幀仍取同一方向與位置，暫停時不多踏步", () => {
  for (const [water, speed] of [
    [false, 0.28],
    [false, 0.37],
    [true, 0.235],
  ] as const) {
    const fine = steering(),
      coarse = steering();
    const start = 3.04,
      end = -1.7;
    fine(0, start, 1, water, speed);
    coarse(0, start, 1, water, speed);
    let prev = 0;
    for (let i = 0; i <= Math.ceil(300 / speed / 10); i++) {
      const t = i / 3,
        progress = Math.min(1, (t * speed) / 10);
      const r = fine(1 + t, end, progress, water, speed);
      assert.ok(r.travel >= prev && r.travel <= progress + 1e-8);
      prev = r.travel;
      if (i % 6 === 3) {
        const other = coarse(1 + t, end, progress, water, speed);
        for (const key of ["travel", "heading", "bend"] as const)
          assert.ok(Math.abs(other[key] - r[key]) < 1e-8);
        const again = coarse(1 + t, end, progress, water, speed);
        assert.equal(again.turn, 0);
        assert.equal(again.heading, other.heading);
      }
    }
    assert.equal(prev, 1);
    assert.ok(
      Math.abs(angleDelta(fine(120, end, 1, water, speed).heading, end)) < 1e-8,
    );
  }
});
test("水陸過渡在岸線內下沉，反向出水對稱且不超過游泳深度", () => {
  for (let i = 0; i <= 100; i++) {
    const t = i / 100,
      d = waterDepth(false, true, t);
    assert.ok(Math.abs(d - waterDepth(true, false, 1 - t)) < 1e-8);
    assert.ok(d >= 0 && d <= 0.26);
    if (i <= 50) assert.equal(d, 0);
    if (i >= 84) assert.equal(d, 0.26);
  }
  assert.equal(waterDepth(true, true, 0.1), 0.26);
  assert.equal(waterDepth(false, false, 0.6), 0);
});

import { hire, supply, links, toolCost } from "../src/world.ts";
function journey() {
  const w = fresh();
  edit(w, 52, "食臺");
  hire(w, true);
  w.land[52].stock = 0;
  assert.equal(supply(w, 52), "");
  tick(w);
  return w;
}
const unpack = (w: unknown) =>
  decode(JSON.stringify({ date: "2026-12-29", world: w })).world;
test("抵達食臺並完成卸貨才扣款，途中讀檔只交貨一次", () => {
  const w = journey(),
    balance = w.cash;
  assert.equal(w.keeper!.job, 52);
  assert.ok(supply(w, 52));
  const restored = unpack(w);
  for (let i = 0; i < 60; i++) {
    if (!w.keeper!.delivered) {
      assert.equal(w.cash, balance);
      assert.equal(w.land[52].stock, 0);
      if (w.keeper!.work) assert.ok(links(w, 52).includes(w.keeper!.p));
    }
    tick(w);
    tick(restored);
  }
  assert.equal(w.keeper!.delivered, 1);
  assert.equal(w.land[52].stock, 10);
  assert.equal(w.cash, balance - 35);
  assert.deepEqual(w, restored);
});
test("補給員返程、玩家先補料與撤單不重複結帳", () => {
  for (const op of ["撤單", "補料", "拆除"] as const) {
    const w = journey(),
      balance = w.cash;
    if (op === "撤單") hire(w, false);
    else assert.equal(edit(w, 52, op), "");
    for (let i = 0; i < 90; i++) tick(w);
    assert.equal(
      w.cash,
      balance - (op === "補料" ? 35 : op === "拆除" ? 10 : 0),
    );
    assert.equal(w.keeper?.delivered ?? 0, 0);
    if (op === "撤單") assert.equal(w.keeper, null);
  }
});
test("工作門隔離動物、遊客並保留唯一返程，派工優先於缺貨", () => {
  const w = fresh();
  for (let i = 0; i < N; i++) edit(w, i + N, "圍欄");
  edit(w, 67, "食臺");
  hire(w, true);
  assert.match(supply(w, 67), /工作門/);
  assert.equal(edit(w, 22, "工作門"), "");
  for (const a of [true, false])
    assert.equal(
      route(w, 37, a, (d) => d === 22),
      null,
    );
  edit(w, 6, "茶屋");
  w.land[6].stock = 0;
  assert.equal(supply(w, 67), "");
  tick(w);
  assert.equal(w.keeper!.job, 67);
  for (let i = 0; i < 37; i++) tick(w);
  assert.equal(edit(w, 22, "拆除"), "");
  assert.match(edit(w, 22, "圍欄"), /返程/);
  for (let i = 0; i < 145; i++) tick(w);
  assert.equal(w.land[67].stock, 20);
  assert.equal(w.land[6].stock, 10);
});
test("舊園保留圍欄和帳本，新存檔拒絕瞬移路線、越界任務與遠端卸貨", () => {
  const { keeper, ...old } = demo();
  old.land[64].type = "圍欄";
  const { keeper: k, ...rest } = unpack(old);
  assert.deepEqual(rest, old);
  assert.equal(k?.p, gate);
  for (const bad of [
    { path: [86] },
    { job: 225 },
    { work: 8 },
    { requested: 52 },
    { id: 1 },
  ]) {
    const w = journey();
    Object.assign(w.keeper!, bad);
    assert.throws(() => unpack(w));
  }
});

import { banks, shoreline, terrace } from "../src/bank.ts";
test("L 形池岸共邊水線連續，斜角與高差保留岸坡", () => {
  const { land } = fresh();
  for (const p of [111, 112, 126]) land[p].type = "池塘";
  const a = shoreline(land, 111),
    b = shoreline(land, 112);
  for (let j = -6; j <= 6; j++) assert.equal(a(1.5, j / 4), b(-1.5, j / 4));
  assert.equal(a(1.5, 1.5), 0);
  assert.equal(a(1.25, 1.25), Math.SQRT1_2 * 0.5);
  assert.ok(a(1.5, 0) > 1);
  land[112].h = 1;
  assert.equal(shoreline(land, 111)(1.5, 0), 0);
  assert.equal(shoreline(land, 112)(-1.5, 0), 0);
  land[14].type = land[15].type = "池塘";
  assert.equal(shoreline(land, 14)(1.5, 0), 0);
});
test("碎石坡不封住深池中央，拆掉水格後不殘留，繪製不改存檔", () => {
  const { land } = fresh();
  for (const p of [111, 112, 113]) {
    land[p].type = "池塘";
    land[p].h = -3;
  }
  const prev = structuredClone(land);
  const { positions, indices, colors, uvs } = banks(land);
  assert.ok(indices.length > 0);
  assert.equal(colors.length / 4, positions.length / 3);
  assert.equal(uvs.length / 2, positions.length / 3);
  assert.ok(indices.every((i) => i >= 0 && i < positions.length / 3));
  for (let i = 0; i < positions.length; i += 3) {
    // The short ends at x = ±4.5 are banks as well.
    const edgeDistance = Math.min(
      4.5 - Math.abs(positions[i]),
      1.5 - Math.abs(positions[i + 2]),
    );
    assert.ok(edgeDistance >= 0 && edgeDistance <= 1);
    assert.ok(positions[i + 1] < -1.3);
  }
  assert.deepEqual(land, prev);
  land[112].type = "草地";
  const after = banks(land).positions;
  for (let i = 0; i < after.length; i += 3)
    assert.ok(Math.abs(after[i]) >= 1.5);
});
test("碎石坡在水下接入池底，岸邊食臺前保留取食深度", () => {
  const { land } = fresh();
  land[112].type = "池塘";
  land[111].type = "食臺";
  const { positions } = banks(land);
  let channel = false,
    bed = 0;
  for (let i = 0; i < positions.length; i += 3) {
    const [a, y, b] = positions.slice(i, i + 3);
    const d = 1.5 - Math.max(Math.abs(a), Math.abs(b));
    if (d >= 0.75) {
      assert.ok(y < -1.32);
      bed++;
    }
    if (a === -1.25 && b === 0) {
      assert.ok(y <= -0.3);
      channel = true;
    }
  }
  assert.ok(channel && bed > 0);
});

test("四足動物取走一份，補貨與重載保留原盤位，吞嚥後清除", () => {
  for (const species of ["異齒龍", "灣鱷"] as const) {
    const w = demo(species),
      a = w.animals[0];
    while (a.action !== "進食" && w.time < 500) tick(w);
    assert.equal(a.action, "進食");
    const tray = w.land[a.p],
      slot = tray.stock;
    assert.equal(slot, a.mealPortion);
    assert.equal(a.timer, 35);
    assert.equal(edit(w, a.p, "補料"), "");
    for (let i = 0; i < 14; i++) tick(w);
    assert.equal(a.mealPortion, slot);
    const loaded = unpack(w);
    assert.deepEqual(w, loaded);
    const old = structuredClone(w);
    delete old.animals[0].mealPortion;
    assert.deepEqual(unpack(old), old);
    for (const bad of [-1, 20, 2.45]) {
      old.animals[0].mealPortion = bad;
      assert.throws(() => unpack(old));
    }
    for (let i = 0; i < 22; i++) {
      tick(w);
      tick(loaded);
    }
    assert.equal(tray.stock, slot + 10);
    assert.equal(a.mealPortion, undefined);
    assert.deepEqual(w, loaded);
  }
});

test("高池接到低地，共邊兩側的岸坡降幅一致", () => {
  const { land } = fresh();
  const p = 112;
  for (const n of [p, p + 1]) {
    land[n].type = "池塘";
    land[n].h = 1;
  }
  land[p - N + 1].h = -1;
  const drop = terrace(land, p),
    other = terrace(land, p + 1);
  assert.equal(drop(0, -1.5), step);
  assert.equal(drop(0, -1.25), step / 2);
  assert.equal(drop(0, -1), 0);
  assert.equal(drop(1.5, 0), 0);
  for (let i = 0; i <= 12; i++)
    assert.equal(drop(1.5, -1.5 + i / 4), other(-1.5, -1.5 + i / 4));
  const { positions } = banks(land);
  const rim = positions.findIndex(
    (v, i) => i % 3 === 0 && v === 0 && positions[i + 2] === -1.5,
  );
  assert(rim >= 0);
  assert.equal(positions[rim + 1], 0);
});

import {
  encounters,
  behaviour,
  recognitionTicks,
  restTicks,
} from "../src/encounters.ts";
function roundTrip(w: ReturnType<typeof fresh>) {
  return decode(JSON.stringify({ world: w, date: new Date(0).toISOString() }))
    .world;
}
test("三種動物逐步補回體力，休息中載入不重複恢復，舊版滿體力不溢出", () => {
  for (const species of ["灣鱷", "異齒龍", "錦鯉"] as const) {
    const w = demo(species),
      a = w.animals[0];
    while (w.time < 2000 && a.action !== "休息") tick(w);
    assert.equal(a.timer, restTicks);
    const start = a.energy;
    assert(start < 20);
    for (let i = 0; i < restTicks / 2; i++) tick(w);
    assert(Math.abs(a.energy - (start + 100) / 2) < 1e-8);
    const copy = roundTrip(w),
      old = roundTrip(w);
    old.animals[0].energy = 100;
    for (let i = 0; i < restTicks / 2; i++) {
      tick(w);
      tick(copy);
      tick(old);
    }
    assert.equal(a.energy, 100);
    assert.equal(old.animals[0].energy, 100);
    assert.deepEqual(a.journal.at(-1), {
      kind: "休息",
      at: w.time,
      value: start,
    });
    assert.equal(a.restEnergy, undefined);
    assert.deepEqual(w, copy);
  }
});
test("尚未到達、不同物種、不同高度、正在進食及休息都不記成互動", () => {
  const w = demo(),
    [a, b] = w.animals;
  a.action = "社交";
  b.action = "巡遊";
  a.p = 81;
  b.p = 83;
  b.path = [82];
  b.t = 0.4;
  w.time = 1;
  encounters(w);
  assert(!a.contact);
  assert.equal(behaviour(a), "等待同伴");
  b.path = [];
  b.t = 0;
  b.p = 82;
  for (const action of ["休息", "進食", "覓食", "飲水"]) {
    b.action = action;
    encounters(w);
    assert(!a.contact);
  }
  b.action = "巡遊";
  b.species = "異齒龍";
  encounters(w);
  assert(!a.contact);
  b.species = a.species;
  w.land[b.p].h = 1;
  encounters(w);
  assert(!a.contact);
  w.land[b.p].h = 0;
  for (let i = 0; i < recognitionTicks - 1; i++) {
    w.time++;
    encounters(w);
  }
  assert(!a.memory);
  assert.equal(behaviour(a), "互動中 · 同伴 2");
  b.p = 83;
  w.time++;
  encounters(w);
  assert(!a.contact && !b.contact && !b.memory);
});
test("自然接觸十個 tick 雙方只記一次，中途讀檔保持同伴，拒絕失效連結", () => {
  for (const name of ["異齒龍", "灣鱷", "錦鯉"] as const) {
    const w = demo(name),
      a = w.animals[0];
    while (w.time < 1000 && (!a.contact || w.time - a.contact.since !== 8))
      tick(w);
    assert(a.contact);
    assert.equal(a.memory, undefined);
    const b = w.animals.find((c) => c.id === a.contact!.peer)!;
    const prior = b.memory?.count ?? 0;
    const copy = roundTrip(w);
    tick(w);
    tick(copy);
    assert.deepEqual(w, copy);
    assert.deepEqual(a.memory, { peer: b.id, at: w.time, count: 1 });
    assert.deepEqual(a.journal.at(-1), {
      kind: "互動",
      at: w.time,
      value: b.id,
    });
    assert.deepEqual(b.journal.at(-1), {
      kind: "互動",
      at: w.time,
      value: a.id,
    });
    assert.deepEqual(b.memory, { peer: a.id, at: w.time, count: prior + 1 });
    const invalid = roundTrip(w);
    delete invalid.animals[0].contact;
    assert.throws(() => roundTrip(invalid));
    const broken = roundTrip(w);
    broken.animals[0].memory!.peer = 999;
    assert.throws(() => roundTrip(broken));
    const after = roundTrip(w);
    for (let i = 0; i < 4; i++) {
      tick(w);
      tick(after);
    }
    assert.deepEqual(w, after);
    assert.equal(w.animals[0].memory?.count, 1);
  }
});

import { Matrix, Vector3 } from "@babylonjs/core";
import { enclosed } from "../src/visibility.ts";
test("只有視錐四角都落在園內，且眼睛高於地表時才省略遠景", () => {
  const down = (x: number, aspect: number, low: number, high = 0) => {
    const eye = new Vector3(x, 5, 0);
    const view = Matrix.LookAtLH(eye, new Vector3(x, 0, 2), Vector3.Up());
    const proj = Matrix.PerspectiveFovLH(0.8, aspect, 0.06, 300);
    return enclosed(eye, view.multiply(proj), low, high);
  };
  assert(down(0, 1.6, -1.4));
  assert(down(0, 0.46, -1.4));
  assert(!down(0, 1.6, -1.4, 4.95));
  assert(!down(22, 1.6, -1.4));
  assert(!down(23, 1.6, -1.4));
  assert(down(17, 1.6, 0));
  assert(!down(17, 1.6, -3));
  assert(!down(17, 2.3, 0));
  const eye = new Vector3(0, 4, 0);
  assert(
    !enclosed(
      eye,
      Matrix.LookAtLH(eye, new Vector3(0, 4, 5), Vector3.Up()).multiply(
        Matrix.PerspectiveFovLH(0.8, 1.6, 0.06, 300),
      ),
      -1.4,
      0,
    ),
  );
});

import { partner, shoal, pairCamera } from "../src/observe.ts";
test("同框優先實際回應者，沒有回應時取同種最近個體，平手用穩定 ID", () => {
  const w = demo("錦鯉");
  const [a, b, c] = w.animals;
  Object.assign(a, { p: 82, path: [], t: 0 });
  Object.assign(b, { p: 81, path: [], t: 0 });
  Object.assign(c, { p: 83, path: [], t: 0 });
  assert.equal(partner(a, [c, b, a])?.id, Math.min(b.id, c.id));
  c.p = 84;
  assert.equal(partner(a, w.animals), b);
  a.contact = { peer: c.id, since: 1 };
  assert.equal(partner(a, w.animals), c);
  delete a.contact;
  b.path = [80];
  b.t = 0.7;
  c.path = [83];
  c.t = 0.5;
  assert.equal(partner(a, w.animals), c);
  assert.equal(partner(a, [a, { ...b, species: "灣鱷" }]), undefined);
});

import salmonids from "../src/salmonids.json" with { type: "json" };
for (const name of Object.keys(salmonids) as (keyof typeof salmonids)[]) {
  test(name + " 入池、逐尾餵食、進食中存讀和營收", () => {
    const w = demo(name);
    assert.equal(w.animals.length, 3);
    const fed = new Set();
    for (let i = 0; i < 2200; i++) {
      tick(w);
      for (const a of w.animals) {
        assert.equal(a.species, name);
        assert.equal(w.land[a.p].type, "池塘");
        assert.equal(a.health, 100);
        if (a.mealSource !== undefined && !fed.has(a.id)) {
          const copy = decode(
            JSON.stringify({ date: "2026-12-29", world: w }),
          ).world;
          const next = structuredClone(w);
          for (let t = 0; t < 22; t++) {
            tick(next);
            tick(copy);
          }
          assert.deepEqual(copy, next);
          fed.add(a.id);
        }
      }
    }
    assert.equal(fed.size, 3);
    assert.ok(w.sales && w.views);
    assert.equal(w.cash, 6000 + w.tickets + w.sales - w.spent);
  });
}

import birds from "../src/raptors.json" with { type: "json" };
import { flightFrame, flightProgress, runway } from "../src/flight.ts";
for (const species of Object.keys(birds) as (keyof typeof birds)[]) {
  test(species + " 飛行中存讀、阻止封路、降落後覓食飲水與休息", () => {
    const w = demo(species),
      states = new Set(),
      stages = new Set();
    assert.equal(w.animals.length, 2);
    let saved = false;
    for (let i = 0; i < 2200; i++) {
      tick(w);
      for (const a of w.animals) {
        assert.ok(["草地", "食臺"].includes(w.land[a.p].type));
        assert.ok(a.health > 90);
        states.add(a.action);
        if (
          a.t > 0 &&
          w.land[a.p].type === "草地" &&
          w.land[a.path[0]].type === "草地"
        ) {
          stages.add(flightFrame(flightProgress(a, a.t)).label);
          if (!saved && a.t > 0.4) {
            const old = structuredClone(w);
            assert.ok(edit(w, a.path[0], "圍欄"));
            assert.deepEqual(w, old);
            const copy = decode(
              JSON.stringify({ date: "2026-12-29", world: w }),
            ).world;
            for (let j = 0; j < 80; j++) {
              tick(copy);
              tick(old);
            }
            assert.deepEqual(copy, old);
            saved = true;
          }
        }
      }
    }
    assert.ok(saved && w.views && w.sales);
    assert.deepEqual(stages, new Set(["起飛", "振翅", "滑翔", "降落"]));
    for (const name of ["飲水", "進食", "休息"]) assert.ok(states.has(name));
  });
}

import { growth, nursery } from "../src/growth.ts";
import { catalog, type Species } from "../src/world.ts";
test("舊檔仍是成體，拒絕異常的育成起點", () => {
  const w = demo();
  const read = () =>
    decode(JSON.stringify({ date: "2026-12-29", world: w })).world;
  assert.deepEqual(read(), w);
  assert.equal(growth(read().animals[0], w.time).stage, "成年");
  for (const bad of [1, -2, 0.1, NaN]) {
    w.animals[0].rearedSince = bad;
    assert.throws(read, /存檔格式無效/);
  }
});
test("新引進的幼體由當下開始發育，與同種成體獨立計算需求", () => {
  const w = demo("灣鱷");
  for (let i = 0; i < 150; i++) tick(w);
  const p = w.land.findIndex(
    (c, i) =>
      i >= 80 &&
      i <= 84 &&
      c.type === "草地" &&
      !w.animals.some((a) => a.p === i || a.path[0] === i),
  );
  const funds = w.cash;
  assert.equal(edit(w, p, "灣鱷", true), "");
  const young = w.animals.at(-1)!;
  assert.equal(young.rearedSince, 150);
  assert.equal(w.cash, funds - catalog.灣鱷.cost);
  assert.equal(growth(young, w.time).remaining, 1);
  const adult = structuredClone(w);
  delete adult.animals.at(-1)!.rearedSince;
  tick(w);
  tick(adult);
  assert.ok(young.hunger > adult.animals.at(-1)!.hunger);
  assert.equal(w.animals[0].hunger, adult.animals[0].hunger);
});
for (const species of Object.keys(catalog) as (keyof typeof catalog)[]) {
  test(species + " 幼體至成年，跨期存讀與成體同園", () => {
    const w = demo(species, true);
    const a = w.animals[0],
      limit = nursery[species].minutes * 600;
    assert.equal(growth(a, 0).stage, "幼年");
    assert.equal(growth(w.animals[1], 0).stage, "成年");
    const actions = new Set();
    for (let i = 0; i < limit; i++) {
      tick(w);
      assert.ok(a.health > 90);
      actions.add(a.action);
      if (w.time === Math.ceil(limit * 0.52) || w.time === limit) {
        const stage = growth(a, w.time).stage;
        assert.notEqual(stage, growth(a, w.time - 1).stage);
        assert.equal(
          a.journal.filter((e) => e.kind === stage && e.at === w.time).length,
          1,
        );
        assert.ok(a.journal.length <= 12);
      }
      if (i === Math.floor(limit * 0.7)) {
        const copy = decode(
          JSON.stringify({ date: "2026-12-29", world: w }),
        ).world;
        assert.deepEqual(growth(copy.animals[0], copy.time), growth(a, w.time));
        assert.equal(growth(a, w.time).stage, "亞成年");
        const reference = structuredClone(w);
        for (let j = 0; j < 90; j++) {
          tick(reference);
          tick(copy);
        }
        assert.deepEqual(copy, reference);
      }
    }
    assert.equal(growth(a, limit - 1).stage, "亞成年");
    assert.equal(growth(a, w.time).stage, "成年");
    assert.equal(growth(a, w.time).scale, 1);
    assert.ok(actions.has("進食") && actions.has("休息") && w.sales > 0);
  });
}

for (const species of Object.keys(birds) as (keyof typeof birds)[]) {
  test(species + " 三格一趟，越界仍在飛行，落點不得編輯或重複占用", () => {
    const w = demo(species, true),
      a = w.animals[0];
    const save = () =>
      decode(JSON.stringify({ date: "2026-12-29", world: w })).world;
    const phases = new Set<string>();
    let prior = -1,
      boundaries = 0;
    for (let i = 0; i < 100; i++) {
      tick(w);
      if (!a.passage) continue;
      assert.equal(a.passage.length, 3);
      const progress = flightProgress(a, a.t);
      assert.ok(progress > prior);
      prior = progress;
      phases.add(flightFrame(progress).label);
      if (a.t === 0) {
        boundaries++;
        const copy = save(),
          old = structuredClone(w);
        for (let j = 0; j < 120; j++) {
          tick(copy);
          tick(old);
        }
        assert.deepEqual(copy, old);
      }
      if (i === 33) {
        const before = structuredClone(w);
        for (const tool of ["圍欄", "升高", species] as const)
          assert.ok(edit(w, a.path[2], tool));
        assert.deepEqual(w, before);
        assert.equal(runway(w, a, new Map([[a.path[1], 50]])), 1);
        const length = a.passage.length;
        a.passage.length = 4;
        assert.throws(save);
        a.passage.length = length;
      }
    }
    assert.equal(boundaries, 2);
    assert.deepEqual([...phases], ["起飛", "振翅", "滑翔", "降落"]);
    assert.equal(a.passage, undefined);
  });
}

import { valley } from "../src/reserve.ts";
test("三棲谷地共享補給，三站實際觀賞、跨站存讀與閉園疏散", () => {
  for (const seed of [497, 123, 876]) {
    const w = valley(true);
    w.seed = seed;
    const jobs = new Set<number>(),
      decks = w.land.flatMap((c, p) => (c.type === "觀景臺" ? [p] : []));
    const serviced = w.land.flatMap((c, p) =>
      ["食臺", "茶屋"].includes(c.type) ? [p] : [],
    );
    let copy: typeof w | undefined;
    for (let t = 0; t < 12000; t++) {
      tick(w);
      if (copy && t < 500) tick(copy);
      const k = w.keeper!;
      if (k.work && k.job !== null) jobs.add(k.job);
      if (
        !copy &&
        w.guests.some((g) => g.phase === 0 && g.seen && g.firstDeck !== g.goal)
      ) {
        copy = decode(JSON.stringify({ date: "2026-12-29", world: w })).world;
      }
      if (t === 499) assert.deepEqual(copy, w);
      if (t % 50 === 0) {
        assert.ok(w.cash >= 0 && w.animals.every((a) => a.health > 90));
        assert.equal(w.cash, 6000 + w.sales + w.tickets - w.spent);
        assert.equal(
          w.views,
          decks.reduce((sum, p) => sum + (w.land[p].sightings ?? 0), 0),
        );
        for (const d of decks)
          assert.ok(
            w.guests.filter((g) => g.phase === 0 && g.goal === d).length <= 6,
          );
      }
    }
    assert.ok(w.views > w.tickets / 25 && w.sales > 0);
    assert.ok(decks.every((d) => w.land[d].sightings));
    assert.deepEqual(jobs, new Set(serviced));
    assert.ok(guide(w).every(([done]) => done));
    w.open = false;
    const tickets = w.tickets;
    for (let i = 0; i < 1500; i++) tick(w);
    assert.equal(w.tickets, tickets);
    assert.equal(w.guests.length, 0);
    assert.ok(w.land.every((c) => !c.queue.length));
  }
});
test("首站未見動物不計數，改道後只收一次門票，舊客無偏好也能讀檔", () => {
  const w = valley();
  for (let i = 0; i < 26; i++) tick(w);
  w.open = false;
  const g = w.guests[0];
  assert.equal(w.guests.length, 1);
  delete g.interest;
  const save = () =>
    decode(JSON.stringify({ date: "2026-12-29", world: w })).world;
  assert.deepEqual(save(), w);
  const first = g.goal;
  for (let i = 0; i < 250 && g.wait === 0; i++) tick(w);
  assert.ok(g.wait);
  const animals = w.animals;
  w.animals = animals.filter((a) => a.species === "錦鯉");
  assert.equal(first, 142);
  for (let i = 0; i < 40 && g.firstDeck === undefined; i++) tick(w);
  assert.equal(g.firstDeck, first);
  assert.equal(g.goal, 98);
  assert.equal(g.phase, 0);
  assert.equal(w.views, 0);
  assert.equal(w.land[first].sightings, undefined);
  w.animals = animals;
  w.land[first].sightings = 1;
  assert.throws(save);
  delete w.land[first].sightings;
  for (let t = 0; t < 500; t++) tick(w);
  assert.equal(w.views, 1);
  assert.equal(w.tickets, 25);
  assert.equal(w.guests.length, 0);
});

import { inlet } from "../src/bank.ts";
import { marsh } from "../src/marsh.ts";
test("單格池塘四角抬出水面，四向飲水口保持淹水，合併後沒有中間土埂", () => {
  const { land } = fresh();
  const p = 112;
  land[p].type = "池塘";
  const sample = inlet(land, p);
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) {
      const corner = sample(i * 1.25, j * 1.25);
      assert.ok(corner.height > corner.water && corner.margin < 0);
    }
    for (const f of [sample(i * 1.25, 0), sample(0, i * 1.25)])
      assert.ok(f.water > f.height);
  }
  for (const q of [p + 1, p + N]) land[q].type = "池塘";
  land[p - N].type = "食臺";
  const left = inlet(land, p),
    right = inlet(land, p + 1),
    back = inlet(land, p + N);
  for (let k = -6; k <= 6; k++) {
    const v = k / 4;
    assert.deepEqual(left(1.5, v), right(-1.5, v));
    assert.deepEqual(left(v, 1.5), back(v, -1.5));
  }
  assert.ok(left(1.5, 0).height < -1.32);
  assert.ok(left(0, -1.25).height <= -0.3);
});
test("濕地植物網格為可重現的局部批次，移除池塘不留舊株", () => {
  const { land } = fresh();
  land[112].type = "池塘";
  const initial = structuredClone(land);
  const g = marsh(land);
  assert.ok(g.indices.length > 0);
  assert.equal(g.colors.length / 4, g.positions.length / 3);
  assert.ok(g.indices.every((i) => i >= 0 && i < g.positions.length / 3));
  assert.ok(g.positions.every(Number.isFinite));
  assert.equal(g.ends.at(-1), g.indices.length);
  assert.ok(
    g.ends.every((end, i) => end % 3 === 0 && end > (g.ends[i - 1] ?? 0)),
  );
  assert.deepEqual(land, initial);
  land[224].type = "池塘";
  const other = marsh(land);
  assert.deepEqual(other.positions.slice(0, g.positions.length), g.positions);
  land[224].type = "草地";
  assert.deepEqual(marsh(land), g);
  land[112].type = "草地";
  assert.equal(marsh(land).positions.length, 0);
});

import { coast, contour } from "../src/coast.ts";
import { center } from "../src/terrain.ts";
test("曲岸和岸壁共用取樣點，雙面索引可選格，不翻面或移動飲水通道", () => {
  const { land } = fresh();
  for (const p of [111, 112, 113, 127, 128, 142]) land[p].type = "池塘";
  const { shift } = coast(land);
  assert.notDeepEqual(shift(-4.5, -1.5), [-4.5, -1.5]);
  for (const a of [-1.5, -1.25, 0, 1.25, 1.5]) {
    assert.deepEqual(shift(a, 0), [a, 0]);
    assert.deepEqual(shift(0, a), [0, a]);
  }
  const vertices = new Set<string>();
  for (const group of Object.values(terrain(land))) {
    const g = contour(group, shift);
    assert.equal(g.cells.length * 6, g.indices.length);
    assert.deepEqual(new Set(g.cells), new Set(group.cells));
    for (let i = 0; i < g.indices.length; i += 3) {
      const [a, b, c] = g.indices.slice(i, i + 3).map((k) => 3 * k);
      const pos = g.positions;
      if (g.normals[a + 1] === 0) continue;
      assert.ok(
        (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]) >
          (pos[c] - pos[a]) * (pos[b + 2] - pos[a + 2]),
      );
    }
    if (group.cells.includes(111)) continue;
    for (let i = 0; i < g.positions.length; i += 3)
      if (g.positions[i + 1] === 0)
        vertices.add([g.positions[i], g.positions[i + 2]].join());
  }
  for (let i = 0; i <= 12; i++)
    assert.ok(vertices.has(shift(center(6) + i / 4 - 1.5, -1.5).join()));
});

import { railSides } from "../src/pavilion.ts";
test("觀景臺欄杆保留可通行的出入口，轉向、園界和改建不留舊缺口", () => {
  const w = valley();
  for (const [p, dx, dz] of [
    [66, 1, 0],
    [98, -1, 0],
    [142, 0, -1],
  ]) {
    const sides = railSides(w, p);
    assert.ok(!sides.some(([i, j]) => i === dx && j === dz));
    assert.ok(sides.some(([i, j]) => i === -dx && j === -dz));
  }
  const end = 142;
  assert.ok(railSides(w, end).some(([i]) => i === 1));
  assert.equal(edit(w, end + 1, "步道"), "");
  assert.ok(!railSides(w, end).some(([i]) => i === 1));
  assert.equal(edit(w, end + 1, "拆除"), "");
  assert.ok(railSides(w, end).some(([i]) => i === 1));
  const edge = valley();
  assert.deepEqual(railSides(edge, 0), [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]);
});

import { crowdStep, initialWalk } from "../src/crowd.ts";
test("相同舊偏移的迎面遊客沿相反動線通過，排隊前進不跳格", () => {
  const w = valley(true);
  const samples: number[] = [];
  let advances = 0;
  for (let i = 1; i <= 720; i++) {
    const first = w.land[21].queue[0];
    tick(w);
    if (
      first !== undefined &&
      w.land[21].queue.length &&
      w.land[21].queue[0] !== first
    )
      advances++;
    for (const g of w.guests) {
      const a = g.walk!;
      assert.ok(Math.hypot(a.x - a.px, a.z - a.pz) < 0.4);
    }
    if (i >= 603 && i <= 613) {
      const a = w.guests.find((g) => g.id === 14)!.walk!;
      const b = w.guests.find((g) => g.id === 24)!.walk!;
      assert.ok(Math.abs(a.x - b.x) > 0.6);
      samples.push(a.z - b.z);
    }
  }
  assert.ok(samples[0] * samples.at(-1)! < 0);
  assert.ok(advances > 0);
});
test("舊遊客存檔能接續，僅重新安排站位不影響入帳，無效座標拒讀", () => {
  const w = valley(true);
  for (let t = 0; t < 480; t++) tick(w);
  for (const g of w.guests) delete g.walk;
  const save = () => JSON.stringify({ world: w, date: "2026-12-29" });
  const raw = save();
  const clone = decode(raw).world;
  for (const g of w.guests) assert.ok(Number.isFinite(initialWalk(w, g).x));
  assert.equal(save(), raw);
  crowdStep(w);
  const strip = () =>
    JSON.stringify({ world: w, date: "2026-12-29" }, (k, v) =>
      k === "walk" ? undefined : v,
    );
  assert.equal(strip(), raw);
  for (let t = 0; t < 220; t++) {
    tick(w);
    tick(clone);
  }
  for (const g of clone.guests) delete g.walk;
  assert.deepEqual(JSON.parse(strip()).world, clone);
  assert.deepEqual(decode(save()).world, w);
  const a = w.guests[0].walk!;
  a.x += 80;
  assert.throws(() => decode(save()));
  a.x -= 80;
  a.pz = NaN;
  assert.throws(() => decode(save()));
});

import { trayRise } from "../src/motion.ts";
test("猛禽走向食臺先貼地，靠近臺緣才抬升，抵達保留啄食高度", () => {
  for (const gap of [3, 2, 1, 0.5, 0.4]) assert.equal(trayRise(gap), 0);
  const approach = [0.4, 0.3, 0.2, 0.1, 0].map(trayRise);
  assert.ok(approach.every((v, i) => i === 0 || v > approach[i - 1]));
  assert.equal(approach.at(-1), 0.1);
});

import { expand, nextPhase } from "../src/blueprint.ts";
test("分期施工只扣清單成本，衝突、缺款、重複操作都不動原園", () => {
  const w = fresh();
  const built = expand(w, 0).world!;
  assert.equal(built.cash, 2500);
  assert.equal(nextPhase(built)?.index, 1);
  const snapshot = structuredClone(built);
  assert.match(expand(built, 1).error!, /資金不足/);
  assert.ok(expand(built, 0).error);
  assert.deepEqual(built, snapshot);
  w.land[58].h = 1;
  const before = structuredClone(w);
  assert.ok(expand(w, 0).error);
  assert.deepEqual(w, before);
});
test("同池會讓出岔道給排頭錦鯉取食", () => {
  const w = expand(fresh(), 0).world!;
  const [lead, other] = w.animals;
  lead.p = 48;
  other.p = 49;
  lead.hunger = 80;
  other.hunger = 37;
  for (let i = 0; i < 160; i++) tick(w);
  assert.ok(lead.hunger < 40);
});
test("拒絕高票價不扣款不佔編號，降價恢復入園，舊檔沿用原價", () => {
  const w = demo();
  const { cash, next } = w;
  const raw = () =>
    JSON.stringify({ date: new Date().toISOString(), world: w });
  const old = JSON.parse(raw());
  delete old.world.pricing;
  assert.deepEqual(decode(JSON.stringify(old)).world.pricing, {
    fee: 25,
    declined: 0,
  });
  w.pricing.fee = 55;
  for (let i = 0; i < 26; i++) tick(w);
  assert.equal(w.pricing.declined, 1);
  assert.equal(w.cash, cash);
  assert.equal(w.next, next);
  w.pricing.fee = 25;
  for (let i = 0; i < 26; i++) tick(w);
  assert.equal(w.guests[0].budget, 45);
  assert.equal(w.tickets, 25);
  w.pricing.fee = 55;
  tick(w);
  assert.equal(w.guests[0].budget, 45);
  Object.assign(w.pricing, { fee: 999 });
  assert.throws(() => decode(raw()));
});

import estates from "../src/estate.json" with { type: "json" };
import { habitats, margins } from "../src/habitat.ts";
test("八區沿圍欄生成，移動後重建維持分區、遠近索引和地表，不改存檔", () => {
  const w = decode(
    JSON.stringify({ date: "2026-12-29", world: estates[0] }),
  ).world;
  const snapshot = structuredClone(w);
  function renderMargins() {
    const zones = habitats(w);
    const m = marsh(w.land);
    const start = m.indices.length;
    const data = margins(w, zones, m);
    return { zones, m, data, start };
  }
  const { zones, m, data, start } = renderMargins();
  assert.deepEqual(w, snapshot);
  assert.equal(new Set(zones.values()).size, 8);
  assert.equal(m.colors.length * 3, m.positions.length * 4);
  assert.ok(m.positions.every(Number.isFinite));
  const total = m.positions.length / 3;
  assert.ok(m.indices.every((i) => i >= 0 && i < total));
  let far = 0;
  for (const [id, indices] of data.distant) {
    const full = new Set(m.indices.slice(m.ends[id - 1] ?? 0, m.ends[id]));
    assert.ok(indices.every((i) => full.has(i)));
    assert.equal(indices.length % 3, 0);
    far += indices.length;
  }
  assert.ok(far > 0 && far < (m.indices.length - start) / 4);
  for (let i = 0; i < 250; i++) tick(w);
  assert.ok(w.animals.some((a, i) => a.p !== snapshot.animals[i].p));
  const moved = renderMargins();
  assert.deepEqual(moved.m, m);
  assert.deepEqual(moved.data, data);
});
test("移除圍欄後清掉邊坡植栽，工作門、食臺、步道與高差邊界保持暢通", () => {
  const w = fresh();
  const a = demo().animals[0];
  a.p = 80;
  w.animals.push(a);
  const count = () => margins(w, habitats(w), marsh(w.land)).patches.length;
  w.land[81].type = "圍欄";
  assert.ok(count() > 0);
  w.land[81].h = 2;
  assert.equal(count(), 0);
  w.land[81].h = 0;
  for (const type of ["步道", "工作門", "食臺", "草地"] as const) {
    w.land[81].type = type;
    assert.equal(count(), 0);
  }
});

import { flank } from "../src/motion.ts";
test("單體追蹤起始鏡位看見側身及頭部，取較靠近園內的一側", () => {
  for (let yaw = -Math.PI; yaw <= Math.PI; yaw += 0.13) {
    const facing = Math.PI - yaw;
    const selected = flank(yaw, 18, -14);
    const other = 2 * facing - selected;
    const away = (alpha: number) => 18 * Math.cos(alpha) - 14 * Math.sin(alpha);
    assert.ok(Math.cos(selected - facing) > 0.2);
    assert.ok(Math.abs(Math.sin(selected - facing)) > 0.94);
    assert.ok(away(selected) <= away(other) + 1e-8);
  }
});

import { projectBank } from "../src/bank.ts";
import {
  bowWave,
  contactPulse,
  waterSheet,
  openWater,
  wakeVertices,
  wakeIndices,
  wetProgress,
} from "../src/wake.ts";
test("實際曲岸投射保留三角形，所有陡坡的碎石紋理面積至少保留原面的 57%", () => {
  const w = decode(
    JSON.stringify({ date: "2026-12-29", world: estates[0] }),
  ).world;
  const bank = banks(w.land, true);
  coast(w.land).warp(bank.positions);
  const g = projectBank(
    bank,
    bank.positions.map(() => 0),
  );
  assert.equal(g.indices.length, bank.indices.length);
  const p = g.positions,
    uv = g.uvs;
  let slopes = 0;
  for (let k = 0; k < g.indices.length; k += 3) {
    const [i, j, l] = g.indices.slice(k, k + 3);
    const [a, b, c] = [i, j, l].map((i) => 3 * i);
    const u = p[b] - p[a],
      v = p[b + 1] - p[a + 1],
      r = p[b + 2] - p[a + 2],
      x = p[c] - p[a],
      y = p[c + 1] - p[a + 1],
      z = p[c + 2] - p[a + 2];
    const face = Math.hypot(v * z - r * y, r * x - u * z, u * y - v * x);
    assert.ok(u * z - r * x > 0);
    if (u * z - r * x < 0.45 * face) slopes++;
    const area =
      Math.abs(
        (uv[2 * j] - uv[2 * i]) * (uv[2 * l + 1] - uv[2 * i + 1]) -
          (uv[2 * j + 1] - uv[2 * i + 1]) * (uv[2 * l] - uv[2 * i]),
      ) * 225;
    assert.ok(area > face * 0.57);
  }
  assert.ok(slopes > 0);
});
test("水波沿開放水面移動，暫停不變，離水後消失", () => {
  const { land } = fresh();
  land[112].type = "池塘";
  land[113].type = "池塘";
  const margins = new Map([112, 113].map((p) => [p, inlet(land, p)] as const));
  assert.ok(openWater(land, margins, 1.5, 0));
  assert.equal(openWater(land, margins, -1.48, 0), undefined);
  assert.equal(openWater(land, margins, 0, 3), undefined);
  const run = (time: number, y = -0.26) => {
    const positions = new Float32Array(wakeVertices * 3),
      colors = new Float32Array(wakeVertices * 4);
    const visible = bowWave(
      land,
      margins,
      0,
      y,
      0,
      0,
      1,
      time,
      positions,
      colors,
    );
    return { positions, colors, visible };
  };
  const w = run(32);
  assert.ok(w.visible);
  assert.deepEqual(w, run(32));
  assert.notDeepEqual(w.positions, run(33).positions);
  assert.ok(!run(32, 0).visible);
  assert.ok(wakeIndices().every((i) => i >= 0 && i < wakeVertices));
  for (let i = 0; i < wakeVertices; i++)
    if (w.colors[4 * i + 3]) {
      const surface = openWater(
        land,
        margins,
        w.positions[i * 3],
        w.positions[i * 3 + 2],
      );
      assert.ok(
        surface &&
          Math.abs(surface.height + 0.014 - w.positions[i * 3 + 1]) < 1e-5,
      );
    }
});
test("接近食臺時按身體到水格中心的距離上岸，離開食臺時反向對稱", () => {
  for (const d of [0, 0.45, 0.93, 1.2, 1.5, 1.62]) {
    const exit = waterDepth(true, false, wetProgress(true, false, d));
    assert.ok(
      Math.abs(exit - waterDepth(false, true, wetProgress(false, true, d))) <
        1e-6,
    );
    if (d < 1) assert.ok(exit > 0.1);
    if (d >= 1.5) assert.equal(exit, 0);
  }
});

import { meadow } from "../src/meadow.ts";
test("植被按格重建，水面、食臺及遊客道路不長草，地形升高後草根貼地", () => {
  const w = fresh();
  for (const c of w.land) c.type = "步道";
  w.land[111].type = "食臺";
  w.land[113].type = "池塘";
  const zones = new Map([[112, "灣鱷" as const]]);
  const build = () => meadow(w.land, zones, coast(w.land).shift);
  assert.equal(build().positions.length, 0);
  w.land[112].type = "草地";
  w.land[112].h = 2;
  const snapshot = structuredClone(w),
    first = build();
  assert.deepEqual(w, snapshot);
  assert.deepEqual(first.ends, [first.indices.length]);
  assert.ok(first.indices.length > 0);
  assert.ok(
    first.indices.every((i) => i >= 0 && i < first.positions.length / 3),
  );
  for (let i = 0; i < first.positions.length; i += 15) {
    assert.ok(
      Math.abs(first.positions[i]) < 1.5 &&
        Math.abs(first.positions[i + 2]) < 1.5,
    );
    assert.ok(
      first.positions[i + 1] < 2 * step && first.positions[i + 13] > 2 * step,
    );
  }
  w.land[0].type = "林木";
  const second = build();
  assert.equal(second.ends.length, 2);
  assert.deepEqual(
    second.positions.slice(-first.positions.length),
    first.positions,
  );
  assert.deepEqual(second.colors.slice(-first.colors.length), first.colors);
});

import { care } from "../src/care.ts";
test("全物種個體檢查沿用取食規則，找出空臺且不改變世界，補料後實際進食", () => {
  for (const species of Object.keys(catalog) as (keyof typeof catalog)[]) {
    const w = demo(species),
      a = w.animals[0];
    w.staff = false;
    for (const t of w.land) if (t.type === "食臺") t.stock = 0;
    const snapshot = structuredClone(w);
    const info = care(w, a);
    assert.ok(info.tray !== undefined && info.water && info.peers > 0, species);
    assert.match(info.summary, /食臺已空/);
    assert.deepEqual(w, snapshot);
    const before = w.cash;
    assert.equal(edit(w, info.tray, "補料"), "");
    assert.equal(w.cash, before - 35);
    assert.equal(care(w, a).stock, 10);
    while (w.time < 500 && a.action !== "進食") tick(w);
    assert.equal(a.action, "進食", species);
    assert.ok(w.land[info.tray].stock < 10);
    assert.equal(a.hunger, 0);
  }
});
test("不同移動域遵守岸邊高度與隔離，不能借用圍欄另一邊的飲水點或食臺", () => {
  for (const species of ["黑鳶", "異齒龍", "灣鱷", "錦鯉"] as const) {
    const w = demo(species),
      a = w.animals[0];
    w.animals = [a];
    a.p = 112;
    for (const c of w.land) {
      c.type = "圍欄";
      c.h = 0;
      c.stock = 0;
    }
    const fish = species === "錦鯉";
    w.land[112].type = fish ? "池塘" : "草地";
    w.land[114].type = "食臺";
    w.land[114].stock = 5;
    w.land[111].type = "池塘";
    w.land[111].h = 1;
    assert.equal(care(w, a).water, species !== "黑鳶");
    assert.equal(care(w, a).tray, undefined);
    w.land[113].type = fish ? "池塘" : "草地";
    assert.equal(care(w, a).tray, 114);
  }
});

test("舊園不補造歷史，全物種進食與扣料逐筆相符，水生無飲水紀錄", () => {
  const legacy = structuredClone(estates[0]);
  for (const a of legacy.animals) {
    delete a.journal;
    delete a.restEnergy;
  }
  const w = roundTrip(legacy);
  assert.ok(w.animals.every((a) => a.journal === undefined));
  const stock = () =>
    w.land.reduce((n, c) => n + (c.type === "食臺" ? c.stock : 0), 0);
  let eaten = 0;
  hire(w, false);
  for (let i = 0; i < 800; i++) {
    const before = stock();
    tick(w);
    const meals = w.animals.filter((a) =>
      a.journal?.some((e) => e.at === w.time && e.kind === "進食"),
    );
    assert.equal(meals.length, before - stock());
    for (const a of meals) assert.equal(a.hunger, 0);
    eaten += meals.length;
  }
  assert.ok(eaten > 0);
  for (const a of w.animals) {
    assert.ok(
      a.journal?.some((e) => e.kind === "進食"),
      a.species,
    );
    assert.equal(
      a.journal.some((e) => e.kind === "飲水"),
      catalog[a.species].domain !== "水生",
      a.species,
    );
  }
  assert.deepEqual(roundTrip(w), w);
});
test("治療失敗不寫入，保留最近十二筆，拒絕歷史倒序與偽造資料", () => {
  const w = demo("錦鯉"),
    a = w.animals[0];
  assert.ok(edit(w, a.p, "治療"));
  assert.equal(a.journal, undefined);
  for (let i = 1; i <= 14; i++) {
    w.time++;
    a.health = i;
    assert.ok(!edit(w, a.p, "治療"));
  }
  assert.deepEqual(
    a.journal.map((e) => e.value),
    Array.from({ length: 12 }, (_, i) => i + 3),
  );
  assert.deepEqual(roundTrip(w), w);
  for (const bad of [
    { at: 15 },
    { at: 1 },
    { value: 101 },
    { kind: "飲水" },
    { kind: "成年" },
    { kind: "<script>" },
    { kind: "互動", value: a.id },
  ]) {
    const copy = structuredClone(w);
    Object.assign(copy.animals[0].journal[1], bad);
    assert.throws(() => roundTrip(copy));
  }
  a.journal.push(a.journal.at(-1));
  assert.throws(() => roundTrip(w));
});

import { NullEngine, Scene, Mesh, Plane, VertexData } from "@babylonjs/core";
import { blocks } from "../src/visibility.ts";
test("植栽批次依鏡頭切換，橫跨邊界者保留，陰影模式還原鏡頭外葉叢", () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    const mesh = new Mesh("marsh", scene);
    const geometry = new VertexData();
    geometry.positions = [
      -3, 0, 0, -2, 0, 0, -2, 1, 0, -1, 0, 0, 1, 0, 0, 1, 1, 0, 2, 0, 0, 3, 0,
      0, 3, 1, 0,
    ];
    geometry.indices = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    geometry.applyToMesh(mesh);
    const trim = blocks(mesh, [3, 6, 9]);
    const count = () => mesh.subMeshes[0].indexCount;
    const right = [new Plane(1, 0, 0, 0)],
      left = [new Plane(-1, 0, 0, 0)];
    assert.ok(trim(right, false));
    assert.equal(count(), 6);
    assert.equal(trim(right, false), undefined);
    assert.ok(trim(left, false));
    assert.equal(count(), 6);
    trim(left, false, (lo, hi) => hi.x > 0);
    assert.equal(count(), 3);
    trim(null, false);
    assert.equal(count(), 9);
    trim([new Plane(1, 0, 0, -4)], false);
    assert.equal(count(), 0);
    trim(null, true);
    assert.equal(count(), 9);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import { assess, patrol, improve, suggest, targets } from "../src/welfare.ts";
test("全物種選址不扣款，確認只扣一次，施工後動物到站進食飲水且存讀一致", () => {
  for (const sp of Object.keys(catalog) as (keyof typeof catalog)[]) {
    const w = fresh(),
      fish = catalog[sp].domain === "水生";
    if (fish)
      for (let p = 111; p <= 114; p++) assert.equal(edit(w, p, "池塘"), "");
    assert.equal(edit(w, 112, sp, true), "");
    const a = w.animals[0];
    assert.equal(
      assess(w, a).required,
      Math.ceil(targets[sp].area * nursery[sp].size),
    );
    // Feeding station plus the connected swim length (one drinking cell for land animals).
    const ponds = fish ? 0 : Math.max(1, targets[sp].pool);
    const beforeWorks = w.cash;
    for (let i = 0; i < 1 + ponds; i++) {
      const before = structuredClone(w),
        plan = suggest(w, a);
      assert.ok(plan, sp);
      assert.deepEqual(w, before);
      assert.equal(improve(w, plan), "");
      assert.equal(w.cash, before.cash - (plan.kind === "池塘" ? 80 : 90));
      const done = structuredClone(w);
      assert.ok(improve(w, plan));
      assert.deepEqual(w, done);
    }
    assert.equal(w.cash, beforeWorks - 90 - ponds * 80);
    if (targets[sp].pool) assert.equal(assess(w,a).connectedWater, targets[sp].pool);
    assert.equal(assess(w, a).missing, undefined);
    for (let i = 0; i < 200; i++) tick(w);
    assert.ok(
      a.journal?.some((e) => e.kind === "進食"),
      sp,
    );
    assert.equal(
      a.journal?.some((e) => e.kind === "飲水"),
      !fish,
      sp,
    );
    assert.equal(assess(w, a).info.stock, 9);
    assert.deepEqual(roundTrip(w), w);
  }
});
test("施工前餘額不足或選址被占用時保留原狀", () => {
  const w = fresh();
  edit(w, 112, "灣鱷");
  const plan = suggest(w, w.animals[0])!;
  assert.equal(plan.kind, "池塘");
  w.cash = 79;
  let snapshot = structuredClone(w);
  assert.ok(improve(w, plan));
  assert.deepEqual(w, snapshot);
  w.cash = 5000;
  assert.equal(edit(w, plan.tile, "灣鱷"), "");
  snapshot = structuredClone(w);
  assert.ok(improve(w, plan));
  assert.deepEqual(w, snapshot);
});
test("灣鱷兩座分離池塘不合計泳道，巡查先列缺料個體", () => {
  const w = fresh();
  edit(w, 112, "灣鱷");
  edit(w, 111, "池塘");
  edit(w, 113, "池塘");
  edit(w, 97, "食臺");
  for (const i of [9, 12, 25, 26]) assert.equal(edit(w, i, "圍欄"), "");
  assert.equal(edit(w, 10, "池塘"), "");
  assert.equal(edit(w, 11, "池塘"), "");
  assert.equal(edit(w, 10, "虹鱒"), "");
  const before = structuredClone(w);
  const [fish, croc] = patrol(w);
  assert.equal(fish.species, "虹鱒");
  assert.equal(croc.wet, 2);
  assert.equal(croc.connectedWater, 1);
  assert.equal(croc.missing, "池塘");
  assert.deepEqual(w, before);
});
test("猛禽起降不跨轉角、高低差或地圖換行", () => {
  const w = fresh();
  edit(w, 112, "哈斯特鷹");
  for (const [i, t] of w.land.entries())
    if (![112, 113, 114, 129, 115].includes(i)) t.type = "圍欄";
  const line = () => assess(w, w.animals[0]).line;
  assert.equal(line(), 4);
  w.land[115].h = 1;
  assert.equal(line(), 3);
  w.animals[0].p = 119;
  for (let i = 118; i <= 121; i++) w.land[i].type = "草地";
  assert.equal(line(), 2);
});

import { acoustic, soundEvents, type Cue } from "../src/soundscape.ts";
import { sample } from "../src/foley.ts";
test("聲源隨鏡頭旋轉換邊，距離及中間建物衰減", () => {
  const w = fresh(),
    cam = { target: { x: 0, z: 0 }, alpha: -Math.PI / 2, radius: 3 };
  const near = acoustic(w, 113, cam),
    far = acoustic(w, 115, cam);
  assert.ok(near.gain > far.gain && near.pan > 0);
  assert.ok(acoustic(w, 115, { ...cam, alpha: Math.PI / 2 }).pan < 0);
  assert.ok(acoustic(w, 115, { ...cam, radius: 55 }).gain < far.gain);
  edit(w, 114, "林木");
  assert.ok(acoustic(w, 115, cam).gain < far.gain);
});
test("行動音效觀察器不改世界，同一 tick 不重播，茶屋收款與音效對應", () => {
  for (const species of ["灣鱷", "錦鯉", "異齒龍", "黑鳶"] as const) {
    const w = demo(species),
      baseline = structuredClone(w),
      observe = soundEvents(),
      counts = new Map<Cue, number>();
    for (let i = 0; i < 1200; i++) {
      tick(w);
      tick(baseline);
      observe(w, (key, p) => {
        if (key === "cup") assert.equal(w.land[p].type, "茶屋");
        counts.set(key, (counts.get(key) ?? 0) + 1);
      });
      observe(w, () => assert.fail("重播"));
    }
    assert.equal(counts.get("cup")! * 12, w.sales);
    assert.ok(
      counts.has(
        species === "黑鳶" ? "wing" : species === "錦鯉" ? "splash" : "step",
      ),
    );
    if (species === "灣鱷") assert.ok(counts.has("splash"));
    assert.equal(counts.has("sip"), species !== "錦鯉");
    assert.equal(counts.has("bite"), species !== "錦鯉");
    assert.deepEqual(w, baseline);
  }
});
test("九種音效雙取樣率振幅有效且無削波，風雨循環兩端歸零", () => {
  for (const rate of [44100, 48000]) {
    for (const kind of [
      "wind",
      "rain",
      "step",
      "splash",
      "bite",
      "cup",
      "build",
      "sip",
      "wing",
    ] as const) {
      const d = sample(kind, rate);
      const peak = d.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      assert.ok(peak > 0.05 && peak < 1, kind);
      if (kind === "wind" || kind === "rain")
        assert.ok(d[0] === 0 && d.at(-1) === 0);
    }
  }
});

import { portrait, portraitFov, flightRadius } from "../src/portrait.ts";
import { readFileSync } from "node:fs";
test("猛禽直向側拍依投影縮短距離，旋轉和橫向仍保有翼展空間", () => {
  for (const profile of Object.values(catalog)) {
    if (!("span" in profile)) continue;
    for (const growth of [0.62, 1]) {
      const span = profile.span * growth,
        fov = 0.8;
      const wide = (span * 0.89) / Math.sin(fov / 2);
      for (const aspect of [390 / 844, 0.6, 0.75, 1]) {
        let prev = Number.POSITIVE_INFINITY;
        for (let i = 0; i <= 90; i++) {
          const theta = (i * Math.PI) / 180;
          const distance = flightRadius(span, aspect, fov, theta);
          assert.ok(distance <= prev + 1e-10 && distance >= wide - 1e-10);
          assert.ok(
            distance * aspect * Math.sin(fov / 2) >=
              span * 0.5 * Math.abs(Math.cos(theta)),
          );
          assert.ok(
            Math.abs(
              distance - flightRadius(span, aspect, fov, theta + Math.PI),
            ) < 1e-10,
          );
          if (aspect === 1) assert.ok(Math.abs(distance - wide) < 1e-10);
          prev = distance;
        }
        if (aspect < 0.5) assert.ok(prev < (0.65 * wide) / aspect);
      }
    }
  }
});
test("特寫焦點落在全物種各級 GLB 頭骨權重包圍盒內", () => {
  for (const name of Object.keys(catalog) as (keyof typeof catalog)[]) {
    const shot = portrait(name);
    for (const suffix of ["", "-mid", "-far"]) {
      const file = catalog[name].asset + suffix + ".glb";
      const data = readFileSync(new URL("../public/" + file, import.meta.url));
      const size = data.readUInt32LE(12);
      const g = JSON.parse(data.subarray(20, 20 + size).toString());
      const head = g.skins[0].joints.findIndex(
        (i: number) => g.nodes[i].name === "head",
      );
      assert.ok(head >= 0, file);
      const attr = g.meshes[0].primitives[0].attributes;
      function field(key: string, channels: number) {
        const a = g.accessors[attr[key]],
          v = g.bufferViews[a.bufferView];
        const offset = 28 + size + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
        const bytes = key === "JOINTS_0" ? 1 : 4;
        assert.equal(a.componentType, bytes === 1 ? 5121 : 5126);
        return (i: number, j: number) => {
          const start =
            offset + i * (v.byteStride ?? channels * bytes) + j * bytes;
          return bytes === 1 ? data.readUInt8(start) : data.readFloatLE(start);
        };
      }
      const joint = field("JOINTS_0", 4),
        weight = field("WEIGHTS_0", 4),
        pos = field("POSITION", 3);
      const lo = [Infinity, Infinity, Infinity],
        hi = lo.map((x) => -x);
      for (let i = 0; i < g.accessors[attr.POSITION].count; i++)
        for (let j = 0; j < 4; j++) {
          if (joint(i, j) !== head || weight(i, j) < 0.75) continue;
          for (let k = 0; k < 3; k++) {
            const v = pos(i, k);
            lo[k] = Math.min(lo[k], v);
            hi[k] = Math.max(hi[k], v);
          }
        }
      for (const [i, value] of shot.point.asArray().entries()) {
        assert.ok(
          value > lo[i] && value < hi[i],
          file + " axis " + i + " " + [lo[i], value, hi[i]],
        );
      }
    }
  }
});
test("直向特寫保留相同的短邊取景範圍", () => {
  const baseline = Math.tan(portraitFov(844 / 390) / 2);
  for (const aspect of [390 / 844, 0.6, 0.8, 1]) {
    assert.ok(
      Math.abs(aspect * Math.tan(portraitFov(aspect) / 2) - baseline) < 0.00001,
    );
  }
});

import {
  begin,
  cancel,
  condition,
  related,
  incubation,
  sex,
  energyCost,
} from "../src/family.ts";

test("全物種實際配對、孵育重載及幼體獨立進食至成年，無重複孵化", () => {
  for (const sp of Object.keys(catalog) as (keyof typeof catalog)[]) {
    const w = demo(sp),
      n = w.animals.length;
    if (sp === "草魚") {
      assert.match(begin(w, 1, 2), /擴充 1 格/);
      assert.equal(edit(w, 9 + 8 * N, "池塘"), "");
    }
    if (isAirBreather(sp) && pelagic[sp].space.area * (n + 1) > 19) {
      const gap = pelagic[sp].space.area * (n + 1) - 19;
      assert.ok(begin(w, 1, 2).includes("擴充 " + gap + " 格"), sp);
      if (gap === 1) {
        assert.equal(edit(w, 9 + 8 * N, "池塘"), "");
      } else {
        // Larger adults need a paid extension. Earn the difference in the live park.
        assert.equal(toggleDepot(w), "");
        const cost = gap * toolCost("池塘");
        while (w.cash < cost && w.time < 1200) tick(w);
        const plan = pondPlan(w, 1);
        assert.ok(plan.next, sp + plan.issue);
        assert.equal(plan.cells.length, gap);
        assert.equal(w.cash - plan.next.cash, cost);
        Object.assign(w, plan.next);
      }
    }
    if (isBenthos(sp)) {
      assert.match(begin(w, 1, 2), /擴充/);
      // Extend the twelve-cell pool to the nineteen-cell nursery footprint.
      for (const p of [141, 142, 143, 95, 110, 125, 140])
        assert.equal(edit(w, p, "池塘"), "");
      if (isSkate(sp) || sp === "鏈紋貓鯊") assert.equal(edit(w, 4 + 8 * N, "食臺"), "");
    }
    if (Object.hasOwn(salmonids, sp) || isPercid(sp)) {
      assert.match(begin(w, 1, 2), /擴充/);
      // Leave one tray cut off from the keeper to exercise second-row yielding.
      for (const p of [99, 100, 115, 126, 127, 128, 129])
        assert.equal(edit(w, p, "池塘"), "");
    }
    const [dam, sire] = w.animals;
    assert.equal(begin(w, 2, 1), "");
    assert.ok(begin(w, 1, 2));
    for (let i = 0; i < 2000 && dam.brood?.laid === undefined; i++) tick(w);
    assert.ok(dam.brood?.laid, sp);
    assert.equal(dam.contact?.peer, sire.id);
    assert.equal(cancel(w, 1), false);
    const saved = roundTrip(w);
    for (let i = 0; i < incubation[sp] * 10; i++) {
      tick(w);
      tick(saved);
    }
    assert.deepEqual(saved, w);
    assert.equal(w.animals.length, n + 1, sp);
    const child = w.animals[n];
    assert.equal(child.rearedSince, w.time);
    assert.equal(child.parents?.dam, 1);
    assert.equal(child.parents?.sire, 2);
    assert.equal(growth(child, w.time).stage, "幼年");
    assert.equal(new Set(w.animals.map((a) => a.p)).size, n + 1);
    let meals = 0,
      drinks = 0;
    for (let i = 0; i < nursery[sp].minutes * 600; i++) {
      tick(w);
      const entry = child.journal?.at(-1);
      if (entry?.at === w.time) {
        if (entry.kind === "進食") meals++;
        if (entry.kind === "飲水") drinks++;
      }
    }
    assert.ok(meals > 1, sp);
    assert.equal(drinks > 0, catalog[sp].domain !== "水生");
    assert.equal(child.health, 100, sp);
    assert.equal(growth(child, w.time).stage, "成年");
    assert.equal(w.animals.length, n + 1);
    assert.equal(w.cash, 6000 + w.tickets + w.sales - w.spent);
    assert.ok(w.sales > 0);
    assert.match(condition(w, child, sex(child) === "雄" ? dam : sire), /血親/);
    assert.deepEqual(roundTrip(w), w);
  }
});
test("取消配對、未成年、同一性別及先祖鏈不允許配對", () => {
  const w = demo("黑鳶");
  const initial = structuredClone(w);
  assert.equal(begin(w, 1, 2), "");
  assert.ok(cancel(w, 1));
  assert.deepEqual(w, initial);
  assert.equal(edit(w, 82, "黑鳶", false, "雌"), "");
  assert.equal(sex(w.animals[2]), "雌");
  assert.match(begin(w, 1, 3), /雌雄/);
  assert.equal(begin(w, 1, 2), "");
  assert.ok(begin(w, 3, 2));
  assert.match(begin(demo("灣鱷", true), 1, 2), /成年/);
  const other = demo("錦鯉");
  assert.equal(begin(other, 1, 2), "");
  const invalid = structuredClone(other);
  invalid.animals[2].brood = { sire: 2, elapsed: 0, started: 0 };
  assert.throws(() => roundTrip(invalid));
});
test("孵育缺料會暫停，補料可恢復，損壞的進度、家譜與遺傳值拒載", () => {
  const w = demo("異齒龍");
  assert.equal(begin(w, 1, 2), "");
  const dam = w.animals[0];
  while (w.time < 900 && dam.brood?.laid === undefined) tick(w);
  assert.ok(dam.brood?.laid);
  const broken = structuredClone(w);
  broken.animals[0].brood!.elapsed = 2;
  assert.throws(() => roundTrip(broken));
  const tray = w.land.findIndex((t) => t.type === "食臺");
  w.land[tray].stock = 0;
  for (let i = 0; i < 10; i++) tick(w);
  assert.equal(dam.brood.elapsed, 0);
  assert.equal(edit(w, tray, "補料"), "");
  for (let i = 0; i < incubation.異齒龍 * 10; i++) tick(w);
  const child = w.animals[2];
  assert.ok(child.parents);
  assert.ok(related(w, child, dam));
  assert.equal(energyCost(child), 1 + (50 - child.parents.vigor) / 500);
  for (const patch of [
    { dam: child.id },
    { sire: 123456 },
    { vigor: child.parents.vigor + 1 },
  ]) {
    const copy = structuredClone(w);
    Object.assign(copy.animals[2].parents!, patch);
    assert.throws(() => roundTrip(copy));
  }
});
test("同池兩對不能重複預留幼體空間，取消後釋出", () => {
  const w = demo("錦鯉");
  assert.equal(edit(w, 83, "錦鯉", false, "雄"), "");
  assert.equal(edit(w, 99, "池塘"), "");
  assert.equal(begin(w, 1, 2), "");
  assert.match(begin(w, 3, 4), /擴充/);
  assert.ok(cancel(w, 1));
  assert.equal(begin(w, 3, 4), "");
  assert.deepEqual(roundTrip(w), w);
  const old = demo("異齒龍");
  assert.equal(edit(old, 83, "異齒龍", false, "雄"), "");
  assert.equal(sex(roundTrip(old).animals[2]), "雄");
});
test("分流食臺保留幼體空間、縮短路程，父母分站進食，讀檔後幼體仍能取食", () => {
  const w = demo("異齒龍"),
    a = w.animals[0];
  assert.equal(begin(w, 1, 2), "");
  const old = assess(w, a),
    initial = structuredClone(w);
  assert.equal(old.reserved, 18);
  assert.equal(old.coverage.longest, 9);
  const plan = suggest(w, a)!;
  assert.deepEqual(w, initial);
  assert.equal(improve(w, plan), "");
  const report = assess(w, a);
  assert.equal(report.coverage.longest, 5);
  assert.equal(report.coverage.route.length, 6);
  assert.ok(report.space >= report.reserved);
  assert.equal(report.distribute, false);
  assert.equal(w.cash, initial.cash - 90);
  const loaded = roundTrip(w);
  assert.ok(improve(w, plan));
  assert.deepEqual(w, loaded);
  const fed = new Set<number>();
  let childFed = false;
  for (let i = 0; i < 6000; i++) {
    const stock = loaded.land[plan.tile].stock;
    tick(loaded);
    for (const b of loaded.animals) {
      const e = b.journal?.at(-1);
      if (e?.at !== loaded.time || e.kind !== "進食") continue;
      assert.equal(loaded.land[b.p].type, "食臺");
      if (b.p === plan.tile) {
        assert.equal(stock - loaded.land[plan.tile].stock, 1);
        fed.add(b.id);
      }
      if (b.parents) childFed = true;
    }
  }
  assert.ok(fed.has(1) && fed.has(2) && childFed);
});
test("取消繁育後分流提案失效，施工前資金不足也不得扣款", () => {
  const w = demo("異齒龍");
  assert.equal(begin(w, 1, 2), "");
  const plan = suggest(w, w.animals[0])!;
  const poor = structuredClone(w);
  poor.cash = 89;
  assert.ok(cancel(w, 1));
  for (const park of [poor, w]) {
    const previous = structuredClone(park);
    assert.equal(suggest(park, park.animals[0]), undefined);
    assert.ok(improve(park, plan));
    assert.deepEqual(park, previous);
  }
});

import { pattern, pigmentLabel, tint } from "../src/pigment.ts";
import { coat } from "../src/markings.ts";
test("八物種的體色不消耗模擬亂數，依家系穩定傳承，與陣列順序無關", () => {
  for (const species of Object.keys(catalog) as (keyof typeof catalog)[]) {
    const w = demo(species);
    const [dam, sire] = w.animals;
    const other = { ...dam, id: 3 };
    const child = {
      ...dam,
      id: 4,
      parents: { dam: other.id, sire: sire.id, vigor: 50 },
      rearedSince: 321,
    };
    const grand = {
      ...dam,
      id: 5,
      parents: { dam: child.id, sire: sire.id, vigor: 50 },
      rearedSince: 9650,
    };
    w.animals = [dam, sire, other, child, grand];
    const original = structuredClone(w);
    assert.equal(
      new Set(w.animals.slice(0, 3).map((a) => pigmentLabel(w, a))).size,
      3,
    );
    assert.equal(pattern(w, child), 0);
    assert.notEqual(pattern(w, grand), 2);
    assert.deepEqual(w, original);
    const saved = structuredClone(w);
    saved.animals.reverse();
    for (const a of saved.animals)
      assert.equal(pattern(saved, a), pattern(w, a));
  }
});
test("實際孵化後讀檔保有體色，親代與子代有對應記錄", () => {
  const w = demo("異齒龍");
  assert.equal(begin(w, 1, 2), "");
  for (let i = 0; i < 1500 && w.animals.length === 2; i++) tick(w);
  const loaded = roundTrip(w);
  assert.ok(loaded.animals[2].parents);
  assert.deepEqual(
    loaded.animals.map((a) => pigmentLabel(loaded, a)),
    w.animals.map((a) => pigmentLabel(w, a)),
  );
  assert.notEqual(pattern(loaded, loaded.animals[2]), 2);
});
test("同種同齡同體色共用網格，切換年齡後不污染原始頂點或其他個體", () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    const source = new Mesh("coat", scene),
      g = new VertexData();
    g.positions = [0, 0.44, 0.15, 0.15, 0.45, 0.12, 0.2, 0.41, 0.23];
    g.colors = [0.3, 0.2, 0.1, 1, 0.25, 0.2, 0.1, 1, 0.23, 0.1, 0.1, 1];
    g.indices = [0, 1, 2];
    g.applyToMesh(source);
    const initial = [...source.getVerticesData("color")!];
    const one = source.clone("one"),
      two = source.clone("two");
    const first = coat(one, "灣鱷", 1),
      second = coat(two, "灣鱷", 1);
    first(1);
    second(1);
    const young = one.geometry!;
    assert.equal(young, two.geometry);
    first(0.35);
    assert.notEqual(one.geometry, two.geometry);
    assert.ok(!young.isDisposed());
    second(0);
    assert.ok(young.isDisposed());
    first(0);
    assert.equal(one.geometry, two.geometry);
    assert.notDeepEqual([...one.getVerticesData("color")!], initial);
    assert.deepEqual([...source.getVerticesData("color")!], initial);
    assert.deepEqual(
      tint("灣鱷", 1, 1.13, 0.35, 0, 0.01, 0.02, 0.03),
      [0.01, 0.02, 0.03],
    );
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

test("體色使用四通道 16 位元，遠距 RGB 補不透明，跨齡重建不釋放共用骨架緩衝", () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    const source = new Mesh("coarse", scene),
      data = new VertexData();
    data.positions = [0, 0.22, 0.1, 0.12, 0.35, 0.2, 0.18, 0.41, 0.12];
    data.indices = [0, 1, 2];
    data.applyToMesh(source);
    source.setVerticesData(
      "color",
      new Float32Array([0.4, 0.36, 0.23, 0.4, 0.5, 0.4, 0.32, 0.24, 0.7]),
      false,
      3,
    );
    const position = source.getVertexBuffer("position")!;
    for (let pass = 0; pass < 3; pass++) {
      const mesh = source.clone("animal");
      const update = coat(mesh, "灣鱷", 2);
      for (const phase of [1, 0.3, 0]) {
        update(phase);
        const view = mesh.getVertexBuffer("position")!,
          color = mesh.getVertexBuffer("color")!;
        assert.notEqual(view, position);
        assert.equal(view.getWrapperBuffer(), position.getWrapperBuffer());
        assert.equal(mesh.getIndices(), source.getIndices());
        assert.ok(color.normalized);
        assert.equal(color.byteStride, 8);
        assert.ok(color.getData() instanceof Uint16Array);
        const rgb = mesh.getVerticesData("color")!;
        assert.equal(rgb.length, 12);
        for (const i of [3, 7, 11]) assert.equal(rgb[i], 1);
      }
      mesh.dispose();
      assert.ok(
        !position.isDisposed && !position.getWrapperBuffer().isDisposed,
      );
      assert.equal(scene.geometries.length, 1);
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import { tread } from "../src/tread.ts";
test("草葉只更新受力區，暫停不回彈，離開後依模擬時間恢復原頂點", () => {
  const w = fresh();
  const m = meadow(w.land, new Map([[112, "灣鱷"]]), coast(w.land).shift);
  const g = tread(m.positions, m.ends, m.cells);
  const id = m.cells.indexOf(112);
  const a = (m.ends[id - 1] / 9) * 15,
    b = (m.ends[id] / 9) * 15;
  const press = () =>
    g.touch(m.positions[a + 6], 0.04, m.positions[a + 8], 0.35);
  const spans: number[][] = [];
  const send = (a: number, b: number) => spans.push([a, b]);
  assert.equal(g.advance(0, send), 0);
  press();
  assert.equal(g.advance(1, send), (b - a) * 4);
  assert.deepEqual(spans, [[a, b]]);
  const flat = g.live[a + 13];
  assert.ok(flat < m.positions[a + 13] * 0.3);
  assert.deepEqual(g.live.slice(0, a + 6), m.positions.slice(0, a + 6));
  assert.deepEqual(g.live.slice(b), m.positions.slice(b));
  assert.equal(g.advance(1, send), 0);
  assert.equal(g.live[a + 13], flat);
  g.advance(4, send);
  assert.ok(flat < g.live[a + 13] && g.live[a + 13] < m.positions[a + 13]);
  g.advance(35, send);
  assert.deepEqual(g.live, m.positions);
  assert.equal(g.advance(36, send), 0);
});
test("飛越草地與跨層地形不會壓草，重疊腳印依最大壓力合成", () => {
  const w = fresh();
  const m = meadow(w.land, new Map(), coast(w.land).shift);
  const g = tread(m.positions, m.ends, m.cells);
  const x = m.positions[6],
    z = m.positions[8];
  const send = () => {};
  for (const height of [0.52, -0.52, 1.9]) {
    g.touch(x, height, z, 0.4);
    assert.equal(g.advance(1, send), 0);
  }
  g.touch(x, 0.06, z, 0.35);
  g.advance(2, send);
  const snapshot = g.live.slice();
  g.touch(x, 0.16, z, 0.35);
  g.touch(x, 0.06, z, 0.35);
  assert.equal(g.advance(3, send), 0);
  assert.deepEqual(g.live, snapshot);
  g.advance(0, send);
  assert.deepEqual(g.live, m.positions);
});

import { deckScope } from "../src/deckScope.ts";
import { ArcRotateCamera } from "@babylonjs/core";
test("觀景臺旋轉、選擇下一隻和望遠變焦不移動視點或改動園區", () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    const w = decode(
      JSON.stringify({ date: "2026-12-29", world: estates[0] }),
    ).world;
    const snapshot = structuredClone(w);
    const cam = new ArcRotateCamera("觀景臺", 1, 1, 8, Vector3.Zero(), scene);
    const base = new Vector3(-3, 0.52, -12),
      fish = new Vector3(-9, 0.13, -12);
    const scope = deckScope(cam, 51, base, fish);
    const check = () => {
      scope.update();
      cam.getViewMatrix(true);
      assert.ok(
        Vector3.Distance(cam.position, new Vector3(-3, 2.32, -12)) < 1e-5,
      );
    };
    scope.select(w);
    check();
    const first = scope.id,
      fov = cam.fov;
    assert.ok(first && fov < 0.4);
    cam.radius *= 0.76;
    check();
    assert.ok(cam.fov < fov);
    const zoom = cam.fov;
    scope.mark.z += 1.3;
    check();
    assert.equal(cam.fov, zoom);
    scope.select(w, true);
    check();
    assert.notEqual(scope.id, first);
    cam.alpha += 1.5;
    check();
    assert.equal(scope.automatic, false);
    const direction = cam.alpha;
    scope.mark.z += 2;
    check();
    assert.equal(cam.alpha, direction);
    scope.select(w, true);
    check();
    assert.ok(scope.automatic);
    assert.deepEqual(w, snapshot);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
test("觀景臺空景等待、動物進出及遮擋都依既有視線規則", () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    const w = demo("異齒龍");
    w.animals.length = 1;
    const a = w.animals[0];
    const cam = new ArcRotateCamera("視野", 1, 1, 8, Vector3.Zero(), scene);
    const scope = deckScope(cam, 52, Vector3.Zero(), new Vector3(0, 0, 6));
    a.p = 142;
    scope.select(w);
    assert.equal(scope.id, 0);
    a.p = 82;
    scope.sync(w);
    assert.equal(scope.id, a.id);
    w.land[67].type = "林木";
    scope.sync(w);
    assert.equal(scope.id, 0);
    w.land[67].type = "圍欄";
    scope.sync(w);
    assert.equal(scope.id, a.id);
    a.p = 142;
    scope.sync(w);
    assert.equal(scope.id, 0);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import { sediment } from "../src/bank.ts";
test("沉積坡延伸至深水，保留取食口與高池堤頂，魚池中心不堆高", () => {
  const { land } = fresh();
  const p = 112;
  land[p].type = "池塘";
  land[p - 1].type = "食臺";
  const sample = inlet(land, p);
  for (const u of [-1.5, -1.25, -1]) {
    const site = sample(u, 0);
    assert.equal(sediment(site), site.height);
  }
  const profile = [1, 0.75, 0.5, 0.25, 0].map((u) => sediment(sample(u, 0)));
  assert.ok(profile[1] > -1 && profile[1] < -0.7);
  assert.ok(profile[2] < profile[1] && profile[2] > -1.32);
  assert.ok(profile[3] < -1.32 && profile[3] === profile[4]);
  land[p].h++;
  const crest = inlet(land, p)(1, 0.75);
  assert.ok(crest.toe > 0);
  assert.equal(sediment(crest), crest.height);
});

test("相接水池共用岸坡頂點，合併後不重疊，拆池後恢復原岸", () => {
  const { land } = fresh();
  land[112].type = "池塘";
  const initial = banks(land, true);
  land[113].type = "池塘";
  const g = banks(land, true);
  const vertices = new Set<string>();
  let joins = 0;
  for (let i = 0; i < g.positions.length; i += 3) {
    const key = g.positions.slice(i, i + 3).join(",");
    assert.ok(!vertices.has(key));
    vertices.add(key);
    if (g.positions[i] === 1.5) {
      const adjacent = g.indices
        .flatMap((id, k) =>
          id === i / 3 ? g.indices.slice(k - (k % 3), k - (k % 3) + 3) : [],
        )
        .map((j) => g.positions[3 * j]);
      if (Math.min(...adjacent) < 1.5 && Math.max(...adjacent) > 1.5) joins++;
    }
  }
  assert.ok(joins >= 2);
  land[113].type = "草地";
  assert.deepEqual(banks(land, true), initial);
});

import { closure } from "../src/repose.ts";
test("休息時五種有眼瞼的動物閉眼，魚保持睜眼，眨眼跟隨模擬時間和個體", () => {
  for (const species of Object.keys(catalog) as (keyof typeof catalog)[]) {
    const fish = catalog[species].domain === "水生";
    const sample = (id: number) =>
      Array.from({ length: 1200 }, (_, i) => closure(species, id, i / 10, 0));
    const first = sample(1);
    assert.deepEqual(first, sample(1));
    assert.equal(closure(species, 1, 123, 1), fish ? 0 : 1);
    if (fish) assert.ok(first.every((v) => v === 0));
    else {
      assert.ok(first.some((v) => v > 0.98) && first.some((v) => v === 0));
      assert.notDeepEqual(first, sample(2));
      assert.ok(
        first.every(
          (v, i) =>
            v >= 0 && v <= 1 && (!i || Math.abs(v - first[i - 1]) < 0.17),
        ),
      );
    }
  }
});

import { stance, peckReach } from "../src/peck.ts";
import { traySlot } from "../src/provisions.ts";
test("猛禽沿四個方向接近二十個盤位，成幼體都能在臺面內對準口糧", () => {
  for (const c of Object.values(catalog)) {
    if (!("span" in c)) continue;
    for (const young of [0, 1])
      for (let side = 0; side < 4; side++)
        for (let i = 0; i < 20; i++) {
          const size = young ? 0.79 : 1;
          const a = c.length * 0.42 * size * (1 + 0.08 * young),
            r = (c.span / 3.5) * size * (0.578 - 0.045 * young);
          const yaw = (side * Math.PI) / 2;
          const { dx, dz, turn } = stance(i, yaw, a, r);
          const x = a * Math.cos(yaw) + dx,
            z = -a * Math.sin(yaw) + dz;
          const slot = traySlot(i);
          assert.ok(Math.abs(x) < 0.54 && Math.abs(z) < 0.31);
          assert.ok(
            Math.hypot(
              x - r * Math.cos(yaw + turn) - slot.x,
              z + r * Math.sin(yaw + turn) - slot.z,
            ) < 1e-6,
          );
        }
  }
});
const flyers = (Object.keys(catalog) as (keyof typeof catalog)[])
  .filter(s => catalog[s].domain === "飛行");
test("翼龍與猛禽依實際頭身比對準四方向二十盤位，足部留在臺內", () => {
  for (const s of flyers)
    for (const young of [0, .5, 1])
      for (let side = 0; side < 4; side++)
        for (let i = 0; i < 20; i++) {
          const size = 1 - (1 - nursery[s].size) * young;
          const approach = catalog[s].length * .42 * size * (1 + .08 * young);
          const reach = peckReach(s, size, young);
          const yaw = side * Math.PI / 2;
          const { dx, dz, turn } = stance(i, yaw, approach, reach);
          const x = approach * Math.cos(yaw) + dx;
          const z = -approach * Math.sin(yaw) + dz;
          const slot = traySlot(i);
          assert.ok(Math.abs(x) < .54 && Math.abs(z) < .31, s + " " + i);
          assert.ok(Math.hypot(x - reach * Math.cos(yaw+turn) - slot.x,
            z + reach * Math.sin(yaw+turn) - slot.z) < 1e-6);
        }
});
test("猛禽與翼龍在取食中補料、讀檔後保留原份數與原盤位，不會重複扣料", () => {
  for (const s of flyers) {
    const w = demo(s),
      a = w.animals[0];
    while (w.time < 500 && a.action !== "進食") tick(w);
    assert.equal(a.action, "進食");
    const p = a.p,
      slot = w.land[p].stock;
    assert.equal(a.mealPortion, slot);
    edit(w, p, "補料");
    assert.equal(w.land[p].stock, slot + 10);
    const resumed = decode(
      JSON.stringify({ world: w, date: "2026-12-29" }),
    ).world;
    for (let k = 0; k < 35; k++) {
      assert.equal(resumed.animals[0].mealPortion, slot);
      tick(w);
      tick(resumed);
    }
    assert.deepEqual(resumed, w);
    assert.equal(w.land[p].stock, slot + 10);
  }
});

import { teaLoad, teaRoute, teaReport } from "../src/tea.ts";
function twoCounters() {
  const w = fresh();
  for (const p of [6, 8]) assert.equal(edit(w, p, "茶屋"), "");
  return w;
}
test("茶屋計入在途時間及已服務進度，隊首不會被重複計算", () => {
  const w = twoCounters();
  const customer = {
    id: w.next++,
    p: gate,
    path: [6],
    t: 0.5,
    budget: 45,
    phase: 1,
    wait: 0,
    goal: 6,
  };
  w.guests.push(customer);
  assert.deepEqual(teaLoad(w, 6).arrivals, [8]);
  assert.deepEqual(teaRoute(w, gate), [8]);
  customer.path = [];
  customer.p = 6;
  customer.t = 0;
  w.land[6].queue.push(customer.id);
  w.land[6].service = 34;
  assert.deepEqual(teaLoad(w, 6), {
    queued: 1,
    backlog: 2,
    arrivals: [],
    spare: 9,
  });
  assert.deepEqual(teaRoute(w, gate), [6]);
  w.land[6].stock = 1;
  assert.deepEqual(teaRoute(w, gate), [8]);
  w.land[8].stock = 0;
  assert.equal(teaReport(w, 8).status, "缺貨");
  assert.equal(teaRoute(w, gate, true), null);
});
test("抵達缺貨茶屋只改道一次，途中重載不會多扣費或重複改道", () => {
  const w = twoCounters();
  w.land[6].stock = 0;
  w.guests.push({
    id: w.next++,
    p: 6,
    path: [],
    t: 0,
    budget: 45,
    phase: 1,
    wait: 0,
    goal: 6,
  });
  tick(w);
  const g = w.guests[0];
  assert.ok(g.redirected);
  assert.deepEqual(g.path, [gate, 8]);
  assert.equal(w.sales, 0);
  const copy = unpack(w);
  const soldOut = unpack(w);
  soldOut.land[8].stock = 0;
  soldOut.land[6].stock = 10;
  for (let i = 0; i < 120; i++) {
    tick(w);
    tick(copy);
    tick(soldOut);
  }
  assert.deepEqual(w, copy);
  assert.equal(w.guests.length, 0);
  assert.equal(w.land[8].cups, 1);
  assert.equal(w.land[8].stock, 9);
  assert.equal(w.sales, 12);
  assert.equal(g.budget, 33);
  assert.equal(soldOut.guests.length, 0);
  assert.equal(soldOut.sales, 0);
  assert.equal(soldOut.land[6].stock, 10);
});
test("舊園區不追溯各店銷量，拒絕錯誤杯數、錯誤位置及超額收入", () => {
  const old = unpack(estates[0]);
  assert.ok(old.sales > 0 && old.land[6].cups === undefined);
  assert.deepEqual(unpack(old), old);
  for (const cups of [-1, 0.5, old.sales / 12 + 1]) {
    old.land[6].cups = cups;
    assert.throws(() => unpack(old));
  }
  old.land[6].cups = 1;
  old.land[gate].cups = 1;
  assert.throws(() => unpack(old));
});
function anticipateTea() {
  const w = twoCounters();
  hire(w, true);
  w.time = 9;
  w.open = true;
  w.land[6].stock = 4;
  for (let i = 0; i < 2; i++)
    w.guests.push({
      id: w.next++,
      p: gate,
      path: [6],
      t: 0,
      budget: 45,
      phase: 1,
      wait: 0,
      goal: 6,
    });
  return w;
}
test("茶屋預計剩兩份才提前出發，實際卸貨才扣款，途中可重載", () => {
  const w = anticipateTea();
  const balance = w.cash;
  tick(w);
  assert.equal(w.keeper!.job, 6);
  assert.equal(w.cash, balance);
  const v = unpack(w);
  for (let i = 0; i < 10; i++) {
    tick(w);
    tick(v);
  }
  assert.deepEqual(w, v);
  assert.equal(w.land[6].stock, 14);
  assert.equal(w.cash, balance - 35);
});
test("提前補茶不搶低庫存食臺，閉園、餘款不足或需求不足時不預購", () => {
  for (const mode of ["食臺", "閉園", "餘款", "需求"]) {
    const w = anticipateTea();
    if (mode === "食臺") {
      assert.equal(edit(w, 52, "食臺"), "");
      w.land[52].stock = 2;
    } else if (mode === "閉園") w.open = false;
    else if (mode === "餘款") w.cash = 69;
    else w.land[6].stock++;
    tick(w);
    assert.equal(w.keeper!.job, mode === "食臺" ? 52 : null, mode);
  }
});

import { audience, notice, followGaze } from "../src/attention.ts";
test("觀景臺共用視線，僅隊首引起注意，遮擋及第二站已看過的物種不計", () => {
  const w = demo("錦鯉");
  const deck = w.land[52];
  const guest = (id: number) => ({
    id,
    p: 52,
    path: [],
    t: 0,
    phase: 0,
    goal: 52,
    budget: 45,
    wait: 10,
  });
  w.guests = [guest(77), guest(76)];
  deck.queue = [76, 77];
  deck.service = 14;
  const first = w.animals[0];
  const before = structuredClone(w);
  const { subjects, watchers } = audience(w);
  assert.equal(subjects.size, 2);
  assert.equal(watchers.get(first.id)?.id, 76);
  const pos = { x: center(7), y: -0.4, z: center(5) };
  const gaze = notice(w, first, w.guests[1], pos, 0, 0);
  assert.ok(gaze && gaze.turn < 0 && gaze.pitch > 0);
  assert.deepEqual(w, before);
  w.guests[1].seen = "錦鯉";
  assert.equal(audience(w).watchers.size, 0);
  w.land[67].type = "林木";
  w.animals.length = 1;
  assert.equal(audience(w).subjects.size, 0);
});
test("全物種回望限角，休息、攝食、飲水或同伴交流不受干擾", () => {
  const w = demo(),
    a = w.animals[0];
  const g = {
    id: 76,
    p: 52,
    path: [],
    t: 0,
    phase: 0,
    goal: 52,
    budget: 45,
    wait: 10,
  };
  const sample = () =>
    notice(w, a, g, { x: center(7), y: 0, z: center(5) }, 0, 0);
  for (const sp of Object.keys(catalog) as (keyof typeof catalog)[]) {
    a.species = sp;
    a.action = "巡遊";
    w.land[52].service = 14;
    const r = sample();
    if (["歐羅巴龍","馬扎爾龍","阿馬加龍"].includes(sp)) {
      // The adult eyes are above this platform, the hatchling eyes below.
      assert.ok(r && r.turn < 0 && r.pitch < 0);
      const juvenile = notice(w,a,g,{x:center(7),y:0,z:center(5)},0,0,.395);
      assert.ok(juvenile && juvenile.turn === r.turn && juvenile.pitch > 0);
    } else assert.ok(r && r.turn < 0 && r.pitch > 0);
    assert.ok(
      Math.abs(r.turn) <=
        (catalog[sp].domain === "飛行"
          ? 0.88
          : catalog[sp].domain === "水生"
            ? 0.115
            : 0.32),
    );
    a.contact = { peer: 77, since: 0 };
    assert.equal(sample(), undefined);
    delete a.contact;
    for (const act of ["休息", "進食", "飲水", "社交"]) {
      a.action = act;
      assert.equal(sample(), undefined);
    }
    a.action = "巡遊";
    w.land[52].service = 35;
    assert.equal(sample(), undefined);
  }
});
test("視線中斷平順復位，暫停不累加，進食前解除", () => {
  const gaze = followGaze(),
    desired = { turn: 0.8, pitch: 0.21 };
  assert.deepEqual(gaze(5, desired, true), desired);
  assert.deepEqual(gaze(5, undefined, true), desired);
  assert.ok(Math.abs(gaze(6, undefined, true)!.turn - 0.56) < 1e-6);
  assert.equal(gaze(9, undefined, true), undefined);
  assert.equal(gaze(10, desired, false), undefined);
});
import { overview } from "../src/overview.ts";
test("四期全園構圖保留入口與邊界，直橫向不超過鏡頭上限", () => {
  let w = fresh();
  assert.equal(overview(demo(), 2, 0.67, 0.8), undefined);
  for (let phase = 0; phase < 4; phase++) {
    w.cash = 6000;
    w = expand(w, phase).world!;
    for (const aspect of [390 / 844, 844 / 390, 1, 16 / 9]) {
      const f = overview(w, aspect, 0.67, 0.8)!;
      assert.ok(f.radius <= 76 && f.fov < 1.65);
      for (const [p, c] of w.land.entries()) {
        if (c.type === "草地") continue;
        const dz = center(Math.floor(p / N)) - f.tz;
        const h = (f.radius + dz * Math.sin(0.67)) * Math.tan(f.fov / 2);
        assert.ok(Math.abs(center(p % N) - f.tx) / h / aspect < 0.82);
        assert.ok(Math.abs(dz * Math.cos(0.67)) / h < 0.71);
      }
    }
  }
});

import { photoSize, animalLight } from "../src/lens.ts";
import {
  PBRMaterial,
  StandardMaterial,
  ImageProcessingConfiguration,
} from "@babylonjs/core";
test("特寫照片保留方向與長寬比，已達輸出尺寸不降畫質", () => {
  for (const [x, y] of [
    [268, 582],
    [582, 268],
    [1440, 900],
    [1920, 1080],
    [2160, 3840],
  ]) {
    const [a, b] = photoSize(x, y);
    assert.equal(Math.max(a, b), Math.max(x, y, 1600));
    assert.ok(Math.abs(a * y - b * x) <= Math.max(x, y) / 2);
  }
});
test("八物種各級共用動物亮部曲線，不變更環境或一般材質", () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  const base = scene.imageProcessingConfiguration;
  const coat = new PBRMaterial("plumage", scene),
    scales = new PBRMaterial("scales", scene),
    wood = new StandardMaterial("wood", scene);
  const prepare = animalLight();
  prepare([coat, wood]);
  prepare([scales]);
  assert.equal(
    coat.imageProcessingConfiguration,
    scales.imageProcessingConfiguration,
  );
  assert.ok(coat.imageProcessingConfiguration.toneMappingEnabled);
  assert.equal(
    coat.imageProcessingConfiguration.toneMappingType,
    ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL,
  );
  assert.equal(wood.imageProcessingConfiguration, base);
  assert.equal(base.toneMappingEnabled, false);
  engine.dispose();
});
test("全物種棲地的草葉從窄根展至葉腹，固定頂點預算與單位法線", () => {
  const w = fresh();
  for (const c of w.land) c.type = "步道";
  w.land[112].type = "草地";
  for (const sp of Object.keys(catalog) as (keyof typeof catalog)[]) {
    const {
      positions: p,
      normals: n,
      indices,
    } = meadow(w.land, new Map([[112, sp]]), coast(w.land).shift);
    assert.equal(indices.length, 144 * 9);
    const width = (i: number) =>
      Math.hypot(p[i + 3] - p[i], p[i + 5] - p[i + 2]);
    for (let i = 0; i < p.length; i += 15) {
      assert.ok(width(i) < width(i + 6) * 0.5 && width(i + 6) < 0.023);
      for (let k = i; k < i + 15; k += 3)
        assert.ok(Math.abs(Math.hypot(n[k], n[k + 1], n[k + 2]) - 1) < 1e-6);
    }
  }
});

import { TransformNode, MorphTargetManager } from "@babylonjs/core";
import { ownMorphs } from "../src/detail.ts";
test("換級或清園時收回個體變形管理器，同一模型可共用並保留原始模板", () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  const template = new MorphTargetManager(scene);
  for (let i = 0; i < 3; i++) {
    const root = new TransformNode("actor", scene),
      owned = new MorphTargetManager(scene);
    for (const manager of [owned, owned, template]) {
      const mesh = new Mesh("wing", scene);
      mesh.parent = root;
      mesh.morphTargetManager = manager;
    }
    ownMorphs(root, [template]);
    for (const mesh of root.getChildMeshes()) mesh.dispose();
    root.dispose();
    assert.deepEqual(scene.morphTargetManagers, [template]);
  }
  engine.dispose();
});

import { extension, extend } from "../src/perimeter.ts";
test("兩版八景園擴地後九隻空間達標，保留藍圖、補給、參觀和帳目", () => {
  for (const saved of estates) {
    const w = unpack(saved),
      a = w.animals.find((b) => b.species === "灣鱷")!;
    assert.equal(assess(w, a).space, 7);
    const before = structuredClone(w);
    const plan = extension(w, a)!;
    assert.deepEqual(w, before);
    assert.equal(plan.cost, 145);
    assert.equal(extend(w, plan), "");
    assert.equal(assess(w, a).space, 8);
    assert.ok(
      patrol(w).every((r) => r.space >= r.required && !r.boundary.length),
    );
    assert.deepEqual(
      patrol(w)
        .filter((r) => r.id !== a.id)
        .map((r) => r.issues),
      patrol(before)
        .filter((r) => r.id !== a.id)
        .map((r) => r.issues),
    );
    assert.equal(w.cash, before.cash - 145);
    assert.equal(w.spent, before.spent + 145);
    const restored = roundTrip(w);
    assert.ok(extend(w, plan));
    assert.deepEqual(w, restored);
    assert.equal(nextPhase(restored), undefined);
    const meals = new Set<number>();
    const views = restored.land.map((t) => t.sightings ?? 0);
    for (let step = 0; step < 2400; step++) {
      tick(restored);
      for (const b of restored.animals)
        if (b.action === "進食") meals.add(b.id);
    }
    assert.equal(meals.size, 9);
    assert.ok(
      restored.land.every(
        (t, i) => t.type !== "觀景臺" || t.sightings! > views[i],
      ),
    );
    assert.ok(
      restored.sales > w.sales &&
        restored.keeper!.delivered > w.keeper!.delivered,
    );
    assert.equal(
      restored.cash,
      6000 + restored.sales + restored.tickets - restored.spent,
    );
    assert.deepEqual(roundTrip(restored), restored);
  }
});
test("擴地拒絕資金不足、地形改動、偽造施工及切斷補給，沒有半段圍欄", () => {
  const w = unpack(estates[0]),
    a = w.animals.at(-1)!;
  const plan = extension(w, a)!;
  for (const reason of ["cash", "height", "quote", "supply"]) {
    const trial = structuredClone(w),
      p = structuredClone(plan);
    if (reason === "cash") trial.cash = 144;
    if (reason === "height") assert.equal(edit(trial, p.wall[2], "升高"), "");
    if (reason === "quote") p.wall[2] = 7;
    if (reason === "supply") {
      const q = p.wall[0] - N;
      assert.equal(edit(trial, q, "食臺"), "");
      assert.equal(edit(trial, q - N, "圍欄"), "");
    }
    const before = structuredClone(trial);
    assert.ok(extend(trial, p), reason);
    assert.deepEqual(trial, before);
  }
});
test("園界通達依可走地形與物種區分，拆欄後可見，補回後消失", () => {
  const w = unpack(estates[0]),
    a = w.animals.at(-1)!;
  const p = extension(w, a)!;
  assert.equal(edit(w, p.tile, "拆除"), "");
  assert.ok(assess(w, a).boundary.length);
  assert.equal(extension(w, a), undefined);
  assert.ok(nextPhase(w));
  assert.equal(edit(w, p.tile, "圍欄"), "");
  assert.equal(assess(w, a).boundary.length, 0);
  const pond = fresh();
  for (const i of [15, 16, 17]) assert.equal(edit(pond, i, "池塘"), "");
  assert.equal(edit(pond, 17, "虹鱒"), "");
  assert.deepEqual(assess(pond, pond.animals[0]).boundary, [15]);
  assert.equal(extension(pond, pond.animals[0]), undefined);
});

import { forestHeight } from "../src/terrain.ts";
import { bole, fork } from "../src/canopy.ts";
test("林地根部高度吻合每片三角形內部，四周接縫維持園界高度", () => {
  const f = forestFloor(),
    edge = (N * pitch) / 2;
  let seam = 0,
    relief = 0;
  for (let k = 0; k < f.positions.length; k += 3) {
    const [u, y, v] = f.positions.slice(k, k + 3);
    if (Math.max(Math.abs(u), Math.abs(v)) === edge) {
      assert.equal(y, rim);
      seam++;
    }
    relief = Math.max(relief, y - rim);
    assert.ok(Math.abs(Math.hypot(...f.normals.slice(k, k + 3)) - 1) < 1e-6);
  }
  assert.ok(seam >= 4 * N && relief > 1);
  for (let i = 0; i < f.indices.length; i += 3) {
    const p = Vector3.Zero();
    for (let j = 0; j < 3; j++) {
      const vertex = Vector3.FromArray(f.positions, f.indices[i + j] * 3);
      p.addInPlace(vertex.scale([0.23, 0.32, 0.45][j]));
    }
    assert.ok(Math.abs(forestHeight(p.x, p.z) - p.y) < 1e-6);
  }
});
test("兩階樹幹跨越地面，枝條軸線由主幹延伸至指定分叉", () => {
  for (const far of [false, true]) {
    const shape = bole(far),
      normals: number[] = [];
    VertexData.ComputeNormals(shape.positions, shape.indices, normals);
    const height = shape.positions.filter((_, i) => i % 3 === 1);
    assert.ok(Math.min(...height) < 0);
    for (let k = 0; k < normals.length; k += 3) {
      const p = Vector3.FromArray(shape.positions, k);
      assert.ok(p.x * normals[k] + p.z * normals[k + 2] > 0);
    }
    for (let j = 0; j < 9; j++)
      for (const distance of [1.4, 1.85, 2.4]) {
        const f = fork(j, distance);
        assert.ok(f.y > 0 && f.y < Math.max(...height));
        const axis = Vector3.TransformNormal(
          new Vector3(0, f.length, 0),
          Matrix.RotationYawPitchRoll(f.yaw, 0, f.roll),
        );
        assert.ok(Vector3.Distance(axis, new Vector3(f.x, f.rise, f.z)) < 1e-5);
      }
  }
});

import { littoral } from "../src/littoral.ts";
test("八景園岸帶避開通道、食臺和連池接縫，遠景只取本叢頂點", () => {
  const w = unpack(estates[0]),
    before = structuredClone(w);
  const g = marsh(w.land),
    n = g.indices.length;
  const { roots, distant } = littoral(w.land, g);
  assert.deepEqual(w, before);
  assert.equal(
    new Set(roots.map((r) => r.p)).size,
    w.land.filter((c) => c.type === "池塘").length,
  );
  for (const { p, q, u, v } of roots) {
    const s = inlet(w.land, p)(u, v);
    assert.ok(near(p).includes(q) && w.land[p].h === w.land[q].h);
    assert.ok(["圍欄", "草地"].includes(w.land[q].type));
    assert.equal(s.height, 0);
    assert.equal(s.d, 0);
    assert.ok(
      !s.access && !s.toe && Math.min(Math.abs(u), Math.abs(v)) >= 0.75,
    );
  }
  let count = 0;
  for (const [id, far] of distant) {
    const ids = g.indices.slice(g.ends[id - 1] ?? 0, g.ends[id]);
    assert.ok(
      ids.length > 0 && ids.every((i) => i >= 0 && i < g.positions.length / 3),
    );
    assert.ok(far.every((i) => ids.includes(i)));
    assert.equal(far.length % 3, 0);
    count += far.length;
  }
  assert.ok(count > 0 && count < (g.indices.length - n) / 5);
  assert.equal(g.ends.at(-1), g.indices.length);
  assert.equal(g.positions.length / 3, g.colors.length / 4);
  assert.ok(g.positions.every(Number.isFinite));
});
test("挖池、連池、升岸、工作門與拆池會重新判定岸帶，不殘留舊岸", () => {
  const w = fresh(),
    read = () => littoral(w.land, marsh(w.land)).roots;
  assert.equal(edit(w, 112, "池塘"), "");
  const original = read();
  assert.deepEqual(new Set(original.map((o) => o.q)), new Set(near(112)));
  assert.equal(edit(w, 111, "池塘"), "");
  assert.equal(edit(w, 113, "升高"), "");
  assert.equal(edit(w, 127, "工作門"), "");
  assert.equal(edit(w, 97, "食臺"), "");
  assert.ok(!read().some((o) => o.p === 112 || o.q === 112));
  assert.equal(edit(w, 112, "拆除"), "");
  assert.ok(read().some((o) => o.q === 112));
  assert.equal(edit(w, 111, "拆除"), "");
  assert.deepEqual(read(), []);
});

import { restoreMotion } from "../src/motion.ts";
test("轉彎中途存讀保留次刻、步態與轉向後續，世界資料不變", () => {
  const w = demo(),
    a = w.animals[0];
  while (w.time < 30) tick(w);
  const track = steering();
  track(29, 0, 0.95, false, 0.4);
  track(30.375, Math.PI / 2, 0.015, false, 0.4);
  const row = {
    id: a.id,
    p: a.p,
    to: a.path[0] ?? null,
    species: a.species,
    phase: 16.8,
    turn: track.snapshot(),
  };
  const loaded = decode(
    JSON.stringify({ world: w, date: new Date().toISOString(), motion: [row] }),
  );
  const { saved, fraction } = restoreMotion(loaded.world, loaded.motion);
  assert.equal(fraction, 0.375);
  assert.equal(saved.get(a.id)?.phase, row.phase);
  const resumed = steering(saved.get(a.id).turn),
    clock = new ParkClock(0);
  clock.reset(100, fraction);
  assert.equal(
    clock.advance(100, 0, () => assert.fail()),
    0.375,
  );
  for (let t = 0; t <= 14; t++) {
    const sample = (s) =>
      s(30.375 + t, Math.PI / 2, 0.015 + t * 0.04, false, 0.4);
    assert.deepEqual(sample(resumed), sample(track));
  }
  let ticks = 0;
  assert.equal(
    clock.advance(162.5, 1, () => ticks++),
    0,
  );
  assert.equal(ticks, 1);
  assert.deepEqual(loaded.world, JSON.parse(JSON.stringify(w)));
});
test("忽略舊檔缺少的動作資料、錯誤路段與不可信轉向值", () => {
  const w = demo(),
    a = w.animals[0],
    s = steering();
  s(w.time, 1, 0, false, 0.5);
  const row = {
    id: a.id,
    p: a.p,
    to: a.path[0] ?? null,
    species: a.species,
    phase: 0.5,
    turn: s.snapshot(),
  };
  assert.equal(restoreMotion(w, [row]).saved.size, 1);
  for (const raw of [
    undefined,
    null,
    {},
    [null],
    [{ ...row, p: -1 }],
    [{ ...row, to: -1 }],
    [{ ...row, species: "?" }],
    [{ ...row, phase: Infinity }],
    ...[
      { last: w.time + 2 },
      { last: w.time - 1 },
      { duration: 1e90 },
      { heading: NaN },
      { approach: -1 },
      { previousProgress: 1.2 },
      { start: null },
    ].map((fields) => [{ ...row, turn: { ...row.turn, ...fields } }]),
  ]) {
    const result = restoreMotion(w, raw);
    assert.equal(result.fraction, 0);
    assert.equal(result.saved.size, 0);
  }
});

import { orders, supplyAll, cancelSupply, scheduled } from "../src/world.ts";
test("成體與混齡八景園批次送達，途中重載保留順序、卸貨和收支", () => {
  for (const estate of estates) {
    let w = unpack(estate);
    const start = w.cash,
      delivered = w.keeper!.delivered;
    const { added, blocked } = supplyAll(w);
    assert.deepEqual(blocked, []);
    assert.equal(added.length, 7);
    assert.deepEqual(orders(w.keeper), added);
    assert.deepEqual(supplyAll(w), { added: [], blocked: [] });
    assert.equal(w.cash, start);
    const finished = [];
    for (let i = 0; i < 2200 && finished.length < added.length; i++) {
      const k = w.keeper!,
        job = k.job,
        prior = k.delivered;
      const spent = w.spent;
      const running =
        (w.time + 1) % 100 === 0
          ? w.land.filter((c) => c.type !== "草地").length + 20
          : 0;
      tick(w);
      if (k.delivered !== prior) {
        assert.ok(job !== null && links(w, job).includes(k.p));
        finished.push(job);
        assert.equal(w.spent - spent, 35 + running);
        w = unpack(w);
      } else assert.equal(w.spent - spent, running);
      if (i === 35 || i === 480) w = unpack(w);
    }
    assert.deepEqual(finished, added);
    assert.equal(w.keeper!.delivered, delivered + added.length);
    assert.deepEqual(orders(w.keeper), []);
    assert.ok(w.animals.every((a) => a.health === 100));
  }
});
function depot() {
  const w = fresh();
  for (const p of [52, 53, 54, 55]) assert.equal(edit(w, p, "食臺"), "");
  hire(w, true);
  return w;
}
test("單筆舊存檔增派、取消、手動補料、拆臺及停聘均無殘留訂單", () => {
  const old = depot();
  assert.equal(supply(old, 52), "");
  assert.ok(!Object.hasOwn(old.keeper!, "backlog"));
  const w = unpack(old);
  supplyAll(w);
  assert.ok(supply(w, 53));
  assert.equal(cancelSupply(w, 54), true);
  assert.equal(cancelSupply(w, 54), false);
  assert.deepEqual(orders(w.keeper), [52, 53, 55]);
  assert.equal(edit(w, 53, "補料"), "");
  assert.equal(edit(w, 52, "拆除"), "");
  assert.deepEqual(orders(w.keeper), [55]);
  assert.ok(!scheduled(w, 52));
  assert.equal(supply(w, 54), "");
  tick(w);
  assert.equal(w.keeper!.job, 55);
  hire(w, false);
  assert.deepEqual(orders(unpack(w).keeper), []);
  for (let i = 0; i < 120; i++) tick(w);
  assert.equal(w.keeper, null);
  assert.equal(w.land[55].stock, 10);
});
test("卸貨末刻撤單保留後續指定站，不重扣貨款", () => {
  const w = depot(),
    cash = w.cash;
  supplyAll(w);
  for (let i = 0; i < 90 && w.keeper!.work < 9; i++) tick(w);
  assert.equal(w.keeper!.work, 9);
  assert.ok(cancelSupply(w, 52));
  assert.equal(w.keeper!.work, 0);
  assert.deepEqual(orders(w.keeper), [53, 54, 55]);
  tick(w);
  assert.equal(w.cash, cash);
  assert.equal(w.land[52].stock, 10);
});
test("封路後跳過不可達首站，通路復原再送，缺款時不提前出貨", () => {
  const w = fresh();
  for (let i = 0; i < N; i++) edit(w, N + i, i === 7 ? "工作門" : "圍欄");
  for (const p of [52, 6])
    assert.equal(edit(w, p, p === 6 ? "茶屋" : "食臺"), "");
  hire(w, true);
  for (const p of [52, 6]) assert.equal(supply(w, p), "");
  assert.equal(edit(w, 22, "拆除"), "");
  assert.equal(edit(w, 22, "圍欄"), "");
  const cash = w.cash;
  w.cash = 34;
  tick(w);
  assert.equal(w.keeper!.job, null);
  assert.deepEqual(orders(w.keeper), [52, 6]);
  w.cash = cash;
  tick(w);
  assert.equal(w.keeper!.job, 6);
  assert.deepEqual(orders(w.keeper), [52]);
  for (let i = 0; i < 12; i++) tick(w);
  assert.equal(w.land[6].stock, 20);
  assert.equal(w.keeper!.job, null);
  assert.equal(edit(w, 22, "工作門"), "");
  for (let i = 0; i < 65; i++) tick(w);
  assert.equal(w.land[52].stock, 20);
  assert.equal(w.cash, cash - 70 - toolCost("工作門"));
});
test("讀檔拒絕重複、無首站、越界及非設施排程", () => {
  const w = depot();
  supplyAll(w);
  tick(w);
  for (const backlog of [
    null,
    [52],
    [53],
    [55, 55],
    [225],
    [gate],
    [null],
    ["54"],
  ]) {
    const bad = structuredClone(w);
    Object.assign(bad.keeper!, { backlog });
    assert.throws(() => unpack(bad));
  }
  w.keeper!.requested = null;
  assert.throws(() => unpack(w));
});

import { substrate } from "../src/habitat.ts";
test("八區地表依棲地著色，僅同高鄰水草地加濕，拆池還原", () => {
  const w = decode(
    JSON.stringify({ date: "2026-12-29", world: estates[0] }),
  ).world;
  const zones = habitats(w);
  const bases = new Set<string>();
  for (const [p, s] of zones) {
    const bed = substrate(w.land, p, s);
    if (w.land[p].type === "草地") bases.add(bed!.base);
    else assert.equal(bed, undefined);
  }
  assert.equal(bases.size, 8);
  const land = demo().land;
  for (const p of [112, 111, 113, 112 - N, 112 + N])
    Object.assign(land[p], { type: "草地", h: 0 });
  const patch = () => substrate(land, 112, "灣鱷");
  const before = patch();
  assert.equal(before?.wet, false);
  land[111].type = "池塘";
  assert.equal(patch()?.wet, true);
  land[111].h = 1;
  assert.deepEqual(patch(), before);
  Object.assign(land[111], { type: "草地", h: 0 });
  assert.deepEqual(patch(), before);
});

import { sites, readSite } from "../src/serviceMap.ts";
test("營運圖依實際隊列、庫存與補給單更新，讀取不改存檔", () => {
  const w = decode(
    JSON.stringify({ date: "2026-12-29", world: estates[0] }),
  ).world;
  const snapshot = structuredClone(w);
  const stops = sites(w);
  assert.equal(stops.length, 17);
  const at = (p: number) =>
    readSite(
      w,
      stops.find((s) => s.p === p)!,
    );
  assert.equal(at(6).warning, "客滿");
  assert.equal(at(51).canSend, false);
  assert.equal(at(35).badge, 4);
  assert.equal(at(35).canSend, true);
  assert.deepEqual(w, snapshot);
  w.keeper!.requested = 35;
  assert.equal(at(35).order, "排程 1");
  assert.equal(at(35).canSend, false);
  w.keeper!.requested = null;
  w.cash = 34;
  assert.equal(at(35).canSend, false);
  w.land[35].stock = 0;
  assert.equal(at(35).warning, "缺貨");
  w.land[6].queue = [];
  assert.equal(at(6).badge, 0);
  assert.equal(
    readSite(w, { ...stops.find((s) => s.p === 35)!, access: false }).warning,
    "補給路阻斷",
  );
});

import { counterPose } from "../src/attention.ts";
test("六位茶客沿折返隊伍面向前一位，僅隊首取茶，反向入口左右對調", () => {
  const w = decode(
    JSON.stringify({ date: "2026-12-29", world: estates[0] }),
  ).world;
  const c = w.land[6],
    guests = c.queue.map((id) => w.guests.find((g) => g.id === id)!);
  const pose = () => guests.map((g, i) => counterPose(w, g, i, 0));
  const old = structuredClone(w);
  assert.deepEqual(
    pose().map((a) => Math.sign(a.yaw)),
    [0, 1, 1, 0, -1, -1],
  );
  assert.deepEqual(
    pose().map((a) => a.reach),
    [1, 0, 0, 0, 0, 0],
  );
  assert.deepEqual(old, w);
  w.land[5].type = "步道";
  assert.equal(pose()[0].reach, -1);
  assert.equal(pose()[1].yaw, -1.15);
  const head = (n: number) => {
    c.service = n;
    return Math.abs(pose()[0].reach);
  };
  assert.equal(head(8), 0);
  assert.ok(head(20) > 0 && head(20) < 1);
  assert.equal(head(25), 1);
  assert.ok(head(35) < 0.06);
  c.stock = 0;
  assert.equal(head(26), 0);
});

import { Skeleton, Bone, MeshBuilder } from "@babylonjs/core";
import { groundShadow } from "../src/groundShadow.ts";
test("游魚俯仰時陰影貼住池底，擺尾只改尾影，光向隨雨天停用", () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    const root = new TransformNode("fish", scene);
    root.position.set(7, -0.26, -9);
    root.rotation.set(0.06, 0.84, -0.41);
    root.scaling.setAll(0.53);
    const rig = new Skeleton("fish", "fish", scene);
    const joints = ["head", "thorax", "peduncle", "caudal", "fan"].map(
      (name, i) => {
        const joint = new TransformNode(name, scene);
        joint.parent = root;
        joint.position.x = (1 - i) * 0.09;
        new Bone(name, rig).linkTransformNode(joint);
        return joint;
      },
    );
    const mesh = MeshBuilder.CreateGround("contact", {}, scene);
    mesh.parent = root;
    mesh.rotation.z = 0.41;
    mesh.position.y = -1.8;
    mesh.scaling.set(0.22, 1, 0.24);
    const shadow = groundShadow(mesh, rig, 0.79, "水生");
    const run = (offset: number, cast: boolean) => {
      shadow(-1.29, 0.53, new Vector3(offset, -1, 0.44), cast);
      const pos = mesh.getVerticesData("position")!;
      assert.equal(pos.length, 36);
      for (let i = 0; i < pos.length; i += 3) {
        const v = Vector3.TransformCoordinates(
          Vector3.FromArray(pos, i),
          mesh.computeWorldMatrix(true),
        );
        assert.ok(Math.abs(v.y + 1.29) < 1e-5);
      }
      return Array.from(pos);
    };
    const start = run(0.5, true);
    joints.at(-1)!.position.z = 0.08;
    const next = run(0.5, true);
    assert.deepEqual(next.slice(0, 24), start.slice(0, 24));
    assert.notDeepEqual(next.slice(24), start.slice(24));
    assert.notDeepEqual(next, run(-0.5, true));
    assert.deepEqual(run(0.5, false), run(-0.5, false));
    assert.equal(mesh.subMeshes.length, 1);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import { isTerrapin } from "../src/terrapins.ts";
import { trackingRadius } from "../src/portrait.ts";
test("全物種自動追蹤橫向拉近，直向保留原距離，俯視保留身長", () => {
  const fov = 0.8;
  for (const species of Object.keys(catalog) as (keyof typeof catalog)[]) {
    const m = catalog[species];
    const base =
      isTerrapin(species) ? m.length * 2.34 : m.domain === "飛行" ? 2.1 + m.length : m.domain === "水生" ? 1.32 : 5.3;
    for (const size of [0.55, 1]) {
      const fit = (aspect: number, beta = 1.24) =>
        trackingRadius(species, size, aspect, fov, beta);
      for (const a of [0.43, 390 / 844, 0.75, 1])
        assert.equal(
          fit(a),
          Math.max(
            base * Math.sqrt(size),
            (m.length * size * 0.6) / (a * Math.sin(fov / 2)),
          ),
        );
      assert.ok(fit(844 / 390) < fit(1));
      assert.ok(fit(844 / 390, 0.08) >= fit(844 / 390));
      for (const beta of [0.08, 0.6, 0.98, 1.24]) {
        let previous = fit(1, beta);
        for (let a = 1.01; a < 2.4; a += 0.01) {
          const d = fit(a, beta);
          assert.ok(d <= previous + 1e-9 && previous - d < 0.1);
          assert.ok(
            d * Math.sin(fov / 2) >=
              m.length * size * 0.599 * Math.max(1 / a, Math.cos(beta)),
          );
          previous = d;
        }
      }
    }
  }
});
test("猛禽橫向追蹤保留翼展，俯視時增加垂直空間", () => {
  for (const m of Object.values(catalog)) {
    if (!("span" in m)) continue;
    for (let a = 1.02; a <= 2.4; a += 0.1) {
      for (let theta = 0; theta <= Math.PI; theta += 0.15) {
        const distance = (beta: number) =>
          flightRadius(m.span, a, 0.8, theta, beta);
        assert.ok(distance(0.1) > distance(1.24));
        assert.ok(
          distance(1.24) * a * Math.sin(0.4) >=
            0.5 * m.span * Math.abs(Math.cos(theta)),
        );
      }
    }
  }
});

import { budget, phases } from "../src/blueprint.ts";
import { upkeep, fares } from "../src/world.ts";
import { forecast } from "../src/forecast.ts";

test("各期餘額與每輪維護費符合施工後實際帳目", () => {
  let w = fresh();
  w.cash = 20000;
  for (const [i, phase] of phases.entries()) {
    if (i === 1) hire(w, true);
    const plan = budget(w, phase);
    w = expand(w, i).world!;
    assert.deepEqual(plan, { balance: w.cash, cycle: upkeep(w) });
    const before = w.spent;
    for (let t = 0; t < 100; t++) tick(w);
    assert.equal(w.spent - before, plan.cycle);
  }
});
test("閉園試算不改快照，包含補給員、拒入與缺貨支出", () => {
  const w = expand(fresh(), 0).world!;
  hire(w, true);
  const before = structuredClone(w);
  const rows = forecast(w);
  assert.deepEqual(w, before);
  assert.deepEqual(
    rows.map((r) => r.net),
    [252, 342, -384, -384],
  );
  assert.equal(rows[1].admissions, 19);
  assert.equal(rows[1].spent, 419);
  assert.equal(rows[2].admissions, 0);
});
test("八景園讀檔試算與逐步開園 600 tick 的各項收入與低點相符", () => {
  const w = unpack(estates[0]);
  const before = structuredClone(w);
  const rows = forecast(w);
  assert.deepEqual(
    rows.map((r) => r.fee),
    fares,
  );
  for (const row of rows) {
    const live = unpack(estates[0]);
    live.pricing.fee = row.fee;
    live.open = true;
    let min = live.cash;
    for (let i = 0; i < 600; i++) {
      tick(live);
      min = Math.min(min, live.cash);
    }
    assert.equal(row.lowest, min);
    assert.equal(row.net, live.cash - before.cash);
    assert.equal(row.tickets, live.tickets - before.tickets);
    assert.equal(row.sales, live.sales - before.sales);
    assert.equal(row.spent, live.spent - before.spent);
    assert.equal(row.declined, live.pricing.declined - before.pricing.declined);
  }
  assert.deepEqual(w, before);
});
test("混合園其他區的池水及食臺不能掩蓋本區缺水或空臺", () => {
  const w = expand(fresh(), 0).world!;
  const bird = w.animals.find((a) => a.species === "黑鳶")!;
  const tray = care(w, bird).tray!;
  w.land[tray].stock = 0;
  assert.match(guide(w)[4][1], /黑鳶.*已空/);
  assert.equal(guide(w)[4][0], false);
  w.land[tray].stock = 3;
  assert.equal(guide(w)[4][0], true);
  const pool = w.land.findIndex((c, i) => c.type === "池塘" && i % N > 7);
  w.land[pool].type = "草地";
  assert.equal(guide(w)[3][0], false);
  assert.match(guide(w)[3][1], /黑鳶.*飲水/);
});

import { RigPool } from "../src/rigPool.ts";
test("同物種只取一次，切園釋放所有層級，取消舊隊列並丟棄遲到結果", async () => {
  const released: string[] = [],
    requests: string[] = [];
  const finish = new Map<string, () => void>();
  const pool = new RigPool(
    (file) =>
      new Promise<{ dispose(): void }>((resolve) => {
        requests.push(file);
        finish.set(file, () =>
          resolve({
            dispose() {
              released.push(file);
            },
          }),
        );
      }),
  );
  pool.retain(new Set(["river", "sea-eagle", "kite", "char", "grayling"]));
  for (const file of [
    "river-far",
    "river-far",
    "river-mid",
    "sea-eagle-far",
    "kite-far",
    "char-far",
  ])
    pool.request(file);
  assert.deepEqual(requests, [
    "river-far",
    "river-mid",
    "sea-eagle-far",
    "kite-far",
  ]);
  pool.retain(new Set(["river", "grayling"]));
  pool.request("grayling-far");
  finish.get("kite-far")!();
  await Promise.resolve();
  assert.equal(requests.at(-1), "grayling-far");
  assert.ok(!requests.includes("char-far"));
  for (const file of [
    "river-far",
    "river-mid",
    "grayling-far",
    "sea-eagle-far",
  ])
    finish.get(file)!();
  await Promise.resolve();
  assert.deepEqual(
    [...pool.ready.keys()],
    ["river-far", "river-mid", "grayling-far"],
  );
  assert.deepEqual(released, ["kite-far", "sea-eagle-far"]);
  pool.retain(new Set(["grayling"]));
  assert.deepEqual([...pool.ready.keys()], ["grayling-far"]);
  assert.deepEqual(released.slice(2), ["river-far", "river-mid"]);
  pool.retain(new Set());
  assert.equal(released.length, 5);
});
test("模型失敗保留遠景，冷卻後自動重試，手動重試不重抓可用檔", async () => {
  let now = 0,
    tries = 0;
  const pool = new RigPool(
    async (file) => {
      if (file === "river" && ++tries <= 2) throw Error("測試斷線");
      return { dispose() {} };
    },
    () => now,
  );
  await pool.prime(new Set(["river"]), () => {});
  const base = pool.ready.get("river-far");
  pool.request("river");
  await Promise.resolve();
  assert.ok(pool.failed("river"));
  now = 14999;
  pool.request("river");
  assert.equal(tries, 1);
  now = 15000;
  pool.request("river");
  await Promise.resolve();
  assert.equal(tries, 2);
  pool.retry();
  pool.request("river");
  await Promise.resolve();
  assert.ok(pool.ready.has("river") && !pool.failed("river"));
  assert.equal(pool.ready.get("river-far"), base);
});

test("全園保留各物種遠景，追蹤只淘汰各級最早閒置的模型", async () => {
  const disposed: string[] = [];
  const names = ["river", "kite", "sea-eagle", "takhi", "grayling"];
  const pool = new RigPool(async (key) => ({
    dispose() {
      disposed.push(key);
    },
  }));
  await pool.prime(new Set(names), () => {});
  const live = new Set<string>();
  for (const name of names) {
    for (const key of [name, name + "-mid"]) {
      pool.request(key);
      live.add(key);
    }
    await Promise.resolve();
  }
  pool.sweep(live);
  assert.equal(pool.ready.size, 15);
  for (const name of names) {
    live.delete(name);
    if (name !== "river") live.delete(name + "-mid");
    pool.sweep(live);
  }
  assert.deepEqual(disposed, [
    "river",
    "kite",
    "kite-mid",
    "sea-eagle",
    "sea-eagle-mid",
  ]);
  assert.equal(pool.ready.size, 10);
  assert.ok(pool.ready.has("river-mid"));
  for (const name of names) assert.ok(pool.ready.has(name + "-far"));
  pool.sweep(new Set(["takhi"]));
  assert.ok(pool.ready.has("river-mid"));
  pool.request("river");
  await Promise.resolve();
  pool.sweep(new Set());
  assert.ok(pool.ready.has("takhi") && !pool.ready.has("grayling"));
  pool.retain(new Set());
  pool.sweep(new Set());
  assert.equal(disposed.length, 16);
  assert.equal(pool.ready.size, 0);
});

import { pelletBatch } from "../src/surfaceFeed.ts";
test("魚餌只在吻端前方，逐粒抵嘴後消失，重播不累積位移", () => {
  const grains = pelletBatch([-1, 0, 0, 1, 0, 0], [0, 1]);
  assert.equal(grains.indices.at(-1), 23);
  const start = grains.update(0).slice();
  for (let t = 0; t <= 29; t += 0.25) {
    const xyz = grains.update(t);
    for (let i = 0; i < 12; i++) {
      assert.ok(xyz[6 * i] <= xyz[6 * i + 3] && xyz[6 * i + 3] <= 0);
      if (t >= 11 + i * 1.35) assert.equal(Math.abs(xyz[6 * i]), 0);
    }
  }
  assert.equal(grains.update(10)[3], 0);
  assert.ok(grains.update(11)[6] < 0);
  assert.deepEqual(grains.update(0), start);
});

import { familyContact, attendance } from "../src/family.ts";
test("異種近鄰不能誘發社交等待，包含已預約的移動格", () => {
  const w = demo("普氏野馬");
  const [a, b] = w.animals;
  b.species = "異齒龍";
  b.p = a.p - 1;
  b.path = [b.p - 1];
  b.t = 0.2;
  a.hunger = a.thirst = 0;
  w.seed = 1;
  tick(w);
  assert.equal(a.action, "巡遊");
  assert.equal(a.timer, 0);
});
test("園內幼體與親代實際相遇、互動中重載、需求與亞成年解除照看", () => {
  for (const species of [
    "普氏野馬",
    "灣鱷",
    "黑鳶",
    "白腹海鵰",
    "哈斯特鷹",
  ] as const) {
    const w = demo(species);
    assert.equal(begin(w, 1, 2), "");
    while (w.animals.length < 3 && w.time < 3000) tick(w);
    const child = w.animals[2];
    assert.ok(child);
    const byId = new Map(w.animals.map((a) => [a.id, a]));
    assert.equal(attendance(w, byId).size, 0);
    let seen = false;
    while (growth(child, w.time).stage === "幼年") {
      tick(w);
      if (child.memory?.at !== w.time) continue;
      const parent = byId.get(child.memory.peer)!;
      if (!familyContact(child, parent, w.time)) continue;
      assert.equal(familyContact(parent, child, w.time), "守護幼體");
      assert.equal(parent.memory?.peer, child.id);
      assert.equal(parent.contact?.peer, child.id);
      assert.equal(child.contact!.since, w.time - 9);
      const saved = roundTrip(w);
      for (let i = 0; i < 50; i++) {
        tick(w);
        tick(saved);
      }
      assert.deepEqual(saved, w);
      assert.equal(
        familyContact(
          child,
          parent,
          child.rearedSince! + nursery[species].minutes * 600 * 0.6,
        ),
        undefined,
      );
      seen = true;
      break;
    }
    assert.ok(seen, species);
  }
});

test("窄道迎面受阻時補給員退讓，途中讀檔保留訂單，馬群能繼續進食", () => {
  const w = demo("普氏野馬");
  w.seed = 8103;
  assert.equal(begin(w, 1, 2), "");
  while (w.time < 8200 && w.keeper?.status !== "側身讓路") tick(w);
  assert.equal(w.keeper?.status, "側身讓路");
  const k = w.keeper!,
    job = k.job!,
    count = k.delivered;
  assert.ok(
    k.t > 0 &&
      !w.animals.some(
        (a) => a.p === k.path[0] || (a.t > 0 && a.path[0] === k.path[0]),
      ),
  );
  const saved = roundTrip(w);
  while (w.time < 8200 && k.delivered === count) {
    tick(w);
    tick(saved);
  }
  assert.deepEqual(saved, w);
  assert.equal(k.delivered, count + 1);
  assert.ok(w.land[job].stock > 0);
  while (w.time < 8200) tick(w);
  assert.ok(w.animals.every((a) => a.health === 100));
});

import { observe, lastView } from "../src/observation.ts";
test("觀景完成才留下最後目擊，視線外親代不入鏡，重載保留當時動作而非現在狀態", () => {
  const w = demo("普氏野馬");
  assert.equal(begin(w, 1, 2), "");
  const deck = w.land[52];
  while (!w.views && w.time < 1000) {
    assert.equal(deck.lastView, undefined);
    tick(w);
  }
  assert.equal(deck.sightings, 1);
  const getView = () => w.land[52].lastView;
  while (w.time < 8000 && getView()?.action !== "親子互動") tick(w);
  const o = getView()!;
  assert.equal(o.action, "親子互動");
  const a = w.animals.find((a) => a.id === o.subject)!;
  assert.equal(a.contact?.peer, o.peer);
  assert.equal(observe(w.time, a, [a]).peer, undefined);
  assert.equal(o.at, w.time);
  const saved = roundTrip(w);
  assert.deepEqual(saved, w);
  for (let t = 0; t < 15; t++) tick(saved);
  assert.match(lastView(saved, o), /1 秒前.*親子互動/);
  assert.deepEqual(saved.land[52].lastView, o);
  for (const bad of [
    { subject: -1 },
    { peer: o.subject },
    { at: w.time + 1 },
    { action: "進食" },
  ]) {
    deck.lastView = { ...o, ...bad } as typeof o;
    assert.throws(() => roundTrip(w));
  }
  delete deck.lastView;
  assert.deepEqual(roundTrip(w), w);
});
test("三組壅塞案例從孵化至亞成年，親代和幼體均能及時進食飲水", () => {
  for (const [sp, seed] of [
    ["黑鳶", 497],
    ["黑鳶", 8103],
    ["灣鱷", 8103],
  ] as const) {
    const w = demo(sp);
    w.seed = seed;
    assert.equal(begin(w, 1, 2), "");
    while (w.time < 4000 && w.animals.length === 2) tick(w);
    const child = w.animals[2];
    assert.ok(child);
    while (growth(child, w.time).stage === "幼年") tick(w);
    assert.deepEqual(
      w.animals.map((a) => a.health),
      [100, 100, 100],
    );
  }
});

import { contactOrbit } from "../src/portrait.ts";
test("進食特寫跨角度邊界跟隨同側，等待、暫停與手動轉向均不搶鏡", () => {
  for (const sign of [-1, 1]) {
    let alpha = sign * 1.27;
    const orbit = contactOrbit(alpha, 0);
    assert.equal(orbit(alpha, 0, 5, false), alpha);
    assert.equal(orbit(alpha, Math.PI, 5, true), alpha);
    for (let i = 1; i <= 30; i++) {
      const turn = sign * Math.min(1.57, i * 0.14);
      const yaw = Math.atan2(
        Math.sin(Math.PI + turn),
        Math.cos(Math.PI + turn),
      );
      const next = orbit(alpha, yaw, i + 5, true);
      assert.ok(Math.abs(next - alpha) <= 0.135001);
      assert.equal(orbit(next, yaw, i + 5, true), next);
      alpha = next;
    }
    assert.ok(Math.abs(alpha - sign * (1.27 - 1.57)) < 0.001);
    alpha += 1.2;
    assert.equal(orbit(alpha, 0, 50, true), alpha);
    assert.equal(orbit(alpha, Math.PI, 70, false), alpha);
    assert.equal(orbit(alpha, Math.PI, 80, true), alpha);
  }
});

test("碎石灘只沿同高草地延伸，改建和升降後不殘留，不更動水線", () => {
  const { land } = fresh();
  land[112].type = "池塘";
  const baseline = structuredClone(land);
  const edge = (p: number) => {
    const dx = (p - 112) % N,
      dz = (p - 112 - dx) / N;
    const g = banks(land, true);
    const strip = [];
    for (let i = 0; i < g.positions.length; i += 3) {
      const [x, h, z] = g.positions.slice(i, i + 3);
      const d = x * dx + z * dz - 1.5;
      if (d > 0) strip.push({ d, h });
    }
    return strip;
  };
  const sample = inlet(land, 112);
  const water = [0, 0.25, 0.5].map((d) => sample(1.5 - d, 0).water);
  const beach = banks(land, true);
  assert.deepEqual(land, baseline);
  assert.deepEqual(
    [0, 0.25, 0.5].map((d) => inlet(land, 112)(1.5 - d, 0).water),
    water,
  );
  for (const p of [111, 113, 97, 127]) {
    const sand = edge(p);
    assert.ok(
      sand.length > 0 &&
        sand.every(({ d, h }) => d < 0.22 && Math.abs(h) < 0.01),
    );
    assert.ok(sand.some((t) => t.h > 0) && sand.some((t) => t.h < 0));
    for (const type of ["食臺", "步道", "圍欄"] as const) {
      land[p].type = type;
      assert.deepEqual(edge(p), []);
    }
    land[p].type = "草地";
    for (const h of [-1, 1]) {
      land[p].h = h;
      assert.deepEqual(edge(p), []);
    }
    land[p].h = 0;
  }
  assert.deepEqual(banks(land, true), beach);
});

import { cloudCover } from "../src/clouds.ts";
test("環景雲量在方位接縫連續，天頂一致且不因切換天候重新抽樣", () => {
  const width = 512,
    height = 256;
  const cover = cloudCover(width, height);
  assert.equal(cover.length, (width * height) / 2);
  assert.deepEqual(cover, cloudCover(width, height));
  assert.ok(cover.subarray(0, width).every((c) => c === 0));
  assert.ok(cover.some((c) => c > 180));
  for (let row = 0; row < height / 2; row++)
    assert.equal(cover[row * width], cover[(row + 1) * width - 1]);
});

function narrowPond(sp: keyof typeof catalog, trays: number[]) {
  const w = fresh();
  for (const p of [80, 81, 82, 83, 84, 85])
    assert.equal(edit(w, p, "池塘"), "");
  for (const p of trays) assert.equal(edit(w, p, "食臺"), "");
  for (const p of [80, 82, 84]) assert.equal(edit(w, p, sp), "");
  return w;
}

test("單列兩端有料也不能越過同伴，施工與補料按個體可達範圍判斷", () => {
  const w = narrowPond("錦鯉", [79, 86]);
  const a = w.animals[1];
  const before = structuredClone(w);
  assert.deepEqual(assess(w, a).info.reach, [81, 82, 83, 84]);
  assert.ok(assess(w, a).info.cutOff);
  assert.ok(!guide(w)[4][0]);
  const plan = suggest(w, a)!;
  assert.equal(plan.kind, "食臺");
  assert.deepEqual(w, before);
  assert.ok(improve(w, { ...plan, tile: 65 }));
  assert.deepEqual(w, before);
  assert.equal(improve(w, plan), "");
  assert.ok(guide(w)[4][0]);
  assert.equal(w.cash, before.cash - 90);
  assert.ok(improve(w, plan));
  assert.equal(w.cash, before.cash - 90);
  w.land[plan.tile].stock = 0;
  const info = assess(w, a).info;
  assert.equal(info.tray, plan.tile);
  assert.equal(info.stock, 0);
  assert.ok(!info.cutOff);
  assert.equal(suggest(w, a), undefined);
  for (let i = 0; i < 100; i++) tick(w);
  assert.ok(!a.journal?.some((e) => e.kind === "進食"));
  assert.equal(edit(w, plan.tile, "補料"), "");
  for (let i = 0; i < 150; i++) tick(w);
  assert.ok(a.journal?.some((e) => e.kind === "進食"));
});

test("四種魚單列同時取食，唯一瓶頸分流後保留健康與庫存", () => {
  for (const sp of Object.keys(catalog) as (keyof typeof catalog)[]) {
    if (catalog[sp].domain !== "水生") continue;
    for (const tile of [67, 68]) {
      const w = narrowPond(sp, [tile]);
      const a = w.animals[1];
      assert.equal(assess(w, a).distribute, true);
      assert.equal(improve(w, suggest(w, a)!), "");
      const count = new Map<number, number>();
      for (let i = 0; i < 1300; i++) {
        tick(w);
        for (const b of w.animals) {
          assert.equal(b.health, 100, sp + " " + tile + " " + i);
          if (b.timer === 35 && b.action === "進食")
            count.set(b.id, (count.get(b.id) ?? 0) + 1);
        }
      }
      assert.equal(count.size, 3);
      for (const meals of count.values()) assert.ok(meals >= 2);
      assert.equal(
        w.land.reduce((s, t) => s + t.stock, 0),
        20 - [...count.values()].reduce((s, n) => s + n, 0),
      );
    }
  }
});

test("轉角單列維持先後次序，移動中重載一致，拓寬成環後重算可達範圍", () => {
  const w = fresh();
  for (const p of [80, 81, 82, 97, 112, 127])
    assert.equal(edit(w, p, "池塘"), "");
  for (const p of [66, 113]) assert.equal(edit(w, p, "食臺"), "");
  for (const p of [112, 80, 82]) assert.equal(edit(w, p, "虹鱒"), "");
  assert.deepEqual(assess(w, w.animals[2]).info.reach, [81, 82, 97, 112]);
  for (let i = 0; i < 12; i++) tick(w);
  assert.ok(w.animals.some((b) => b.t > 0));
  const loaded = roundTrip(w);
  for (let i = 0; i < 800; i++) {
    tick(w);
    tick(loaded);
    const [last, first, middle] = w.animals;
    assert.ok(first.p < middle.p && middle.p < last.p);
  }
  assert.deepEqual(loaded, w);
  for (const a of loaded.animals)
    assert.ok(a.journal?.some((e) => e.kind === "進食"));
  assert.equal(edit(w, 96, "池塘"), "");
  assert.equal(assess(w, w.animals[2]).info.reach, undefined);
});

import { whorls } from "../src/conifer.ts";
test("針葉樹兩階分枝中心接樹幹，遠景保留枝梢與折面輪廓", () => {
  const nearMesh = whorls(false),
    farMesh = whorls(true);
  assert.ok(farMesh.indices.length < nearMesh.indices.length);
  for (const mesh of [nearMesh, farMesh]) {
    assert.equal(mesh.uvs.length * 3, mesh.positions.length * 2);
    assert.ok(mesh.uvs.every((n) => n >= 0 && n <= 1));
    const point = (i: number) => Vector3.FromArray(mesh.positions, i * 3);
    for (let i = 0; i < mesh.indices.length; i += 3) {
      const [a, b, c] = mesh.indices.slice(i, i + 3).map(point);
      assert.ok(Vector3.Cross(b.subtract(a), c.subtract(a)).length() > 1e-5);
    }
    assert.ok(
      mesh.positions.every(
        (n, i) => Number.isFinite(n) && (i % 3 !== 1 || n > 0),
      ),
    );
  }
  const count = farMesh.positions.length / 18;
  assert.equal(count, 56);
  for (let i = 0; i < count; i++) {
    const base = Vector3.FromArray(farMesh.positions, i * 18 + 3);
    assert.ok(Math.hypot(base.x, base.z) < 1e-6);
    assert.ok(base.y < 4.36 * 1.64);
    for (const k of [0, 1]) {
      const near = i * 36 + 27 * k,
        far = i * 18 + 9 * k;
      assert.deepEqual(
        nearMesh.positions.slice(near, near + 9),
        farMesh.positions.slice(far, far + 9),
      );
    }
  }
});

import { familyEvent, recentFamily, waitForFamily } from "../src/family.ts";
import { familyGaze, peerGaze } from "../src/attention.ts";

function eagleFamily() {
  const w = demo("白腹海鵰");
  w.seed = 2917;
  assert.equal(begin(w, 1, 2), "");
  while (w.time < 4000 && w.animals.length === 2) tick(w);
  assert.ok(w.animals[2]);
  return w;
}
test("飲水後親鳥尚未起步，母幼相鄰滿一秒才各記一次，途中存讀與事件年齡一致", () => {
  const w = eagleFamily(),
    [dam, sire, child] = w.animals;
  while (!child.contact && growth(child, w.time).stage === "幼年") tick(w);
  assert.equal(child.contact?.peer, dam.id);
  assert.equal(dam.contact?.peer, child.id);
  for (let i = 1; i < recognitionTicks; i++) {
    assert.equal(recentFamily(child, w.animals), undefined);
    assert.ok(near(child.p).includes(dam.p));
    assert.ok(child.t === 0 && dam.t === 0);
    if (i < recognitionTicks - 1) tick(w);
  }
  const saved = roundTrip(w);
  for (let i = 0; i < 3; i++) {
    tick(w);
    tick(saved);
  }
  assert.deepEqual(saved, w);
  const visit = recentFamily(child, w.animals)!;
  assert.equal(visit.kind, "靠近母親");
  assert.equal(visit.at, child.contact!.since + recognitionTicks - 1);
  assert.equal(recentFamily(dam, w.animals)?.kind, "守護幼體");
  assert.equal(recentFamily(sire, w.animals), undefined);
  assert.equal(
    child.journal?.filter((e) => e.kind === "互動" && e.value === dam.id)
      .length,
    1,
  );
  const grown = child.rearedSince! + nursery[child.species].minutes * 600;
  assert.equal(familyContact(child, dam, grown), undefined);
  assert.equal(
    familyEvent(child, { kind: "互動", value: dam.id, at: grown }, w.animals),
    undefined,
  );
  assert.equal(
    familyEvent(
      child,
      { kind: "互動", value: dam.id, at: child.rearedSince! - 1 },
      w.animals,
    ),
    undefined,
  );
  assert.deepEqual(
    recentFamily({ ...child, journal: undefined }, w.animals),
    undefined,
  );
  assert.deepEqual(recentFamily(child, w.animals), visit);
});
test("親子禮讓不打斷已出發的飛行、資源行程或配對，也不能跨高差和食臺", () => {
  const w = eagleFamily(),
    [mother, , child] = w.animals;
  Object.assign(mother, {
    p: 126,
    t: 0,
    timer: 0,
    path: [141],
    action: "巡遊",
    hunger: 12,
    thirst: 13,
    energy: 80,
    contact: undefined,
    passage: undefined,
  });
  Object.assign(child, {
    p: 111,
    t: 0,
    timer: 0,
    path: [],
    action: "飲水",
    hunger: 12,
    thirst: 13,
    energy: 80,
  });
  const pair = new Map([
    [mother.id, child],
    [child.id, mother],
  ]);
  for (const change of [
    { t: 0.2 },
    { passage: { length: 2, crossed: 0 } },
    { action: "覓食" },
    { action: "找水" },
    { timer: 1 },
    { energy: 19 },
    { hunger: 43 },
    { thirst: 38 },
  ]) {
    const old = { ...mother };
    Object.assign(mother, change);
    const before = structuredClone(w);
    waitForFamily(w, pair);
    assert.deepEqual(w, before);
    Object.assign(mother, old);
  }
  waitForFamily(w, pair, new Map([[mother.id, w.animals[1]]]));
  assert.deepEqual(mother.path, [141]);
  w.land[111].h++;
  waitForFamily(w, pair);
  assert.deepEqual(mother.path, [141]);
  w.land[111].h--;
  w.land[111].type = "食臺";
  waitForFamily(w, pair);
  assert.deepEqual(mother.path, [141]);
});
test("親鳥先低頭，幼鳥延遲抬頭，後方不反折，暫停不繼續轉動", () => {
  const adult = familyGaze(Math.PI / 2, 1, true, 0.8);
  const child = familyGaze(-Math.PI / 2, 1, false, 0.8);
  assert.ok(adult.pitch < 0 && adult.turn > 0);
  assert.equal(Math.abs(child.pitch), 0);
  const reply = familyGaze(-Math.PI / 2, 8, false, 0.8);
  assert.ok(reply.pitch > 0 && reply.turn < 0 && reply.turn >= -1.34);
  assert.equal(Math.abs(familyGaze(Math.PI, 8, true, 0.8).turn), 0);
  const follow = followGaze();
  follow(0, undefined, true);
  const held = follow(1, reply, true)!;
  assert.ok(Math.abs(held.turn) <= 0.24);
  assert.deepEqual(follow(1, adult, true), held);
  assert.equal(follow(10, undefined, true), undefined);
});

import {
  familySlot,
  shelfLife,
  takePortion,
  expireShares,
} from "../src/sharing.ts";

function pendingShare() {
  const w = eagleFamily();
  while (w.time < 4400 && !w.land.some((c) => c.share)) tick(w);
  const p = w.land.findIndex((c) => c.share);
  assert.ok(p >= 0);
  return { w, p };
}
test("親鳥留魚不扣料，實際取食才交接，留食中及取食後重載不重複派發", () => {
  const w = eagleFamily(),
    child = w.animals[2];
  let before: typeof w | undefined;
  for (; w.time < 4500;) {
    const p = w.land.findIndex((c) => c.share);
    const prev = p >= 0 ? w.land[p].stock : 0,
      share = w.land[p]?.share;
    if (share && child.p === p && child.hunger >= 44 && !child.t)
      before = roundTrip(w);
    tick(w);
    if (!child.journal?.some((e) => e.at === w.time && e.kind === "取用留食"))
      continue;
    assert.ok(before && share);
    tick(before);
    assert.deepEqual(before, w);
    assert.equal(child.p, p);
    assert.equal(w.land[p].stock, prev - 1);
    assert.equal(w.land[p].share, undefined);
    assert.equal(child.hunger, 0);
    assert.equal(child.mealPortion, familySlot);
    const adult = w.animals.find((a) => a.id === share.parent)!;
    assert.equal(adult.journal?.at(-1)?.kind, "分食給");
    const after = roundTrip(w);
    for (let i = 0; i < 34; i++) {
      tick(w);
      tick(after);
    }
    assert.deepEqual(after, w);
    assert.equal(child.journal.filter((e) => e.kind === "取用留食").length, 1);
    return;
  }
  assert.fail("未取食");
});
test("留魚到期、其他鳥先吃、缺糧、補滿食臺均不產生假分食", () => {
  const { w, p } = pendingShare(),
    c = w.land[p],
    s = c.share!,
    index = new Map(w.animals.map((a) => [a.id, a]));
  const a = index.get(s.parent)!,
    b = index.get(s.child)!;
  assert.equal(a.timer, 4);
  assert.equal(a.mealPortion, c.stock);
  assert.deepEqual(roundTrip(w), w);
  const other = w.animals.find((x) => x !== a && x !== b)!;
  const tray = { ...c, stock: 2 };
  assert.equal(takePortion(tray, other, index, w.time), 0);
  assert.equal(tray.share, s);
  assert.equal(takePortion(tray, other, index, w.time), familySlot);
  assert.equal(tray.stock, 0);
  assert.equal(tray.share, undefined);
  assert.throws(() => takePortion(tray, b, index, w.time));
  assert.ok(!b.journal?.some((e) => e.kind === "取用留食"));
  const copy = structuredClone(w);
  copy.land[p].stock = 10;
  assert.equal(edit(copy, p, "補料"), "");
  assert.equal(copy.land[p].stock, 20);
  assert.equal(copy.land[p].share, undefined);
  const stock = c.stock;
  w.time = s.at + shelfLife;
  expireShares(w, index);
  assert.equal(c.share, undefined);
  assert.equal(c.stock, stock);
});
test("存檔拒絕假親鳥、同一隻幼鳥重複留食和不合理的分食紀錄", () => {
  const { w, p } = pendingShare(),
    s = w.land[p].share!;
  for (const bad of [
    null,
    { ...s, parent: s.child },
    { ...s, at: w.time + 1 },
    { ...s, child: 9999 },
  ]) {
    const v = structuredClone(w);
    v.land[p].share = bad as typeof s;
    assert.throws(() => roundTrip(v), /存檔格式/);
  }
  const other = w.land.find((c, i) => i !== p && c.type === "食臺")!;
  other.share = s;
  assert.throws(() => roundTrip(w));
  delete other.share;
  w.animals[0].journal = [{ at: w.time, kind: "取用留食", value: 2 }];
  assert.throws(() => roundTrip(w));
});

import { provisionTrip } from "../src/forage.ts";
test("幼鳥在等距空食臺間優先選留魚的位置，不繞往被佔用或到達前過期的那一份", () => {
  const w = eagleFamily(),
    a = w.animals[2];
  const p = 6 * N + 5;
  Object.assign(a, { p, hunger: 50, thirst: 0, t: 0, path: [] });
  w.land[p].type = "草地";
  for (const n of [p - 1, p + 1])
    Object.assign(w.land[n], { type: "食臺", stock: 3 });
  const first = provisionTrip(w, a, new Map())!.path[0];
  const other = 2 * p - first;
  assert.ok(Math.abs(first - p) === 1);
  w.land[other].share = { child: a.id, parent: 1, at: w.time };
  assert.deepEqual(provisionTrip(w, a, new Map())!.path, [other]);
  assert.deepEqual(provisionTrip(w, a, new Map([[other, 1]]))!.path, [first]);
  w.time += shelfLife - 1;
  assert.deepEqual(provisionTrip(w, a, new Map())!.path, [first]);
});

test("四種魚幼成混群，幼魚上浮取食中存檔再載入，保留成長、進食及游道預約", () => {
  for (const sp of Object.keys(catalog) as (keyof typeof catalog)[]) {
    if (catalog[sp].domain !== "水生") continue;
    const w = demo(sp, true);
    for (let t = 0; t < 100 && w.animals[0].mealSource === undefined; t++)
      tick(w);
    assert.ok(w.animals[0].mealSource !== undefined, sp);
    for (let i = 0; i < 14; i++) tick(w);
    const loaded = roundTrip(w);
    assert.equal(loaded.animals[0].rearedSince, 0);
    assert.equal(loaded.animals[0].mealSource, w.animals[0].mealSource);
    const fed = new Set<number>();
    for (let i = 0; i < 800; i++) {
      tick(w);
      tick(loaded);
      const reserved = new Set<number>();
      for (const a of loaded.animals) {
        if (a.mealSource !== undefined) fed.add(a.id);
        for (const p of a.t > 0 ? [a.p, a.path[0]] : [a.p]) {
          assert.equal(loaded.land[p].type, "池塘");
          assert.ok(!reserved.has(p), sp + " " + i + " " + p);
          reserved.add(p);
        }
      }
    }
    assert.equal(fed.size, 3, sp);
    assert.deepEqual(loaded, w);
  }
});

test("魚群鏡頭排除不同水位、孤池與異種，固定主角和最近六尾，不改園區", () => {
  const w = demo("錦鯉", true);
  const subject = w.animals[0];
  for (const p of [81, 83, 96, 97, 98, 112, 113, 15]) {
    w.land[p].type = "池塘";
    if (!w.animals.some((a) => a.p === p))
      w.animals.push({ ...subject, p, id: w.animals.length + 1 });
  }
  const original = structuredClone(w);
  const ids = shoal(w, subject);
  assert.equal(ids[0], subject.id);
  assert.equal(ids.length, 6);
  assert.deepEqual(w, original);
  w.animals.reverse();
  assert.deepEqual(shoal(w, subject), ids);
  w.land[81].h++;
  w.animals.find((a) => a.p === 83)!.species = "虹鱒";
  const peers = shoal(w, subject);
  for (const p of [15, 81, 83])
    assert.ok(!peers.includes(w.animals.find((a) => a.p === p)!.id));
  assert.deepEqual(shoal(w, { ...subject, species: "異齒龍" }), []);
});

test("第三尾決定取景範圍，保留玩家變焦和旋轉，直橫切換重新構圖", () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    const cam = new ArcRotateCamera("魚群", 1, 1, 8, Vector3.Zero(), scene);
    const p = Vector3.Zero(),
      q = new Vector3(1, 0, 0),
      r = new Vector3(0, 0.3, 7);
    const fit = pairCamera("北極茴魚");
    fit(cam, p, q, 2, [r]);
    assert.ok(cam.radius > 5);
    assert.ok(
      Vector3.Distance(cam.target, new Vector3(1 / 3, 0.1, 7 / 3)) < 1e-6,
    );
    cam.radius = 3;
    cam.alpha = 0.2;
    fit(cam, p, q, 2, [r]);
    assert.equal(cam.radius, 3);
    assert.equal(cam.alpha, 0.2);
    fit(cam, p, q, 0.46, [r]);
    assert.ok(cam.radius > 5);
    assert.ok(Math.abs(cam.alpha - 0.2) > 0.1);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

test("水波使用扭曲池面三角形與池塘高度，岸外不延伸", () => {
  const data = VertexData.CreateGround({
    width: 3,
    height: 3,
    subdivisions: 12,
  });
  const p = data.positions!,
    faces = data.indices!;
  for (let j = 0; j < p.length; j += 3) {
    p[j] += 0.135 * Math.sin(p[j + 2] * 2);
    p[j + 1] = 0.047 - 0.08 * Math.max(0, Math.abs(p[j]) - 0.81);
  }
  const sample = waterSheet(p, faces, 0.52);
  for (let i = 0; i < faces.length; i += 3) {
    const avg = (k: number) =>
      (p[faces[i] * 3 + k] +
        p[faces[i + 1] * 3 + k] +
        p[faces[i + 2] * 3 + k]) /
      3;
    assert.ok(Math.abs(sample(avg(0), avg(2))! - 0.52 - avg(1)) < 1e-6);
  }
  assert.equal(sample(1.9, 0.1), undefined);
  assert.equal(sample(0, -2), undefined);
});
test("吻端高於水面或岸緣不足時無水波，暫停定格並隨體型和岸距限幅", () => {
  assert.equal(contactPulse(0.03, 1, 0.5, 0.5), undefined);
  assert.equal(contactPulse(0, 0.01, 0.5, 0.5), undefined);
  assert.equal(contactPulse(0, 1, 1, 0.5), undefined);
  const wave = contactPulse(-0.01, 1, 0.5, 0.5)!;
  assert.deepEqual(wave, contactPulse(-0.01, 1, 0.5, 0.5));
  assert.ok(wave.diameter > contactPulse(-0.01, 1, 0.5, 0.25)!.diameter);
  assert.ok(contactPulse(-0.01, 0.1, 0.5, 0.5)!.diameter < 0.2);
  assert.ok(wave.opacity > contactPulse(0.015, 1, 0.5, 0.5)!.opacity);
});

test("十物種同伴先後回望，社交優先，背後不反折，交換陣列順序不換角色", () => {
  for (const species of Object.keys(catalog) as Species[]) {
    const [a, b] = demo(species).animals;
    a.action = b.action = "社交";
    const early = peerGaze(a, b, 1, 1);
    assert.ok(early.pitch > 0 && early.turn > 0);
    assert.equal(peerGaze(b, a, -1, 1).pitch, 0);
    const reply = peerGaze(b, a, -1, 7);
    assert.ok(reply.turn < 0 && reply.pitch > 0);
    assert.ok(reply.pitch > peerGaze(b, a, -1, 15).pitch);
    for (const side of [-1, 1]) {
      const rear = peerGaze(a, b, side * Math.PI, 7);
      assert.equal(Math.abs(rear.turn) + rear.pitch, 0);
    }
    a.action = "巡遊";
    assert.equal(peerGaze(a, b, 1, 1).turn, 0);
    assert.deepEqual(peerGaze(b, a, 1, 1), early);
  }
});
test("停棲猛禽轉頸幅度大於移動時，魚類活動限幅，離開同伴平滑回正", () => {
  const [a, b] = demo("黑鳶").animals;
  a.action = b.action = "社交";
  const perched = peerGaze(a, b, 1.6, 5);
  a.path = [b.p];
  const moving = peerGaze(a, b, 1.6, 5);
  assert.ok(
    perched.turn > 0.9 && moving.turn <= 0.36 && moving.pitch < perched.pitch,
  );
  const [c, d] = demo("錦鯉").animals;
  c.action = d.action = "社交";
  const fish = peerGaze(c, d, 1.6, 5);
  assert.ok(fish.turn <= 0.15 && fish.pitch <= 0.054);
  const gaze = followGaze();
  gaze(5, perched, true);
  const releasing = gaze(6, undefined, true)!;
  assert.ok(releasing.turn > 0 && releasing.turn < perched.turn);
  assert.equal(gaze(7, undefined, false), undefined);
});

test("停棲回望從可見臉部的一側進入，轉動後不搶鏡頭，移動中保留原構圖", () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    const cam = new ArcRotateCamera("同伴", 1, 1, 8, Vector3.Zero(), scene);
    const p = Vector3.Zero(),
      q = new Vector3(0, 0, 3);
    for (const yaw of [0, Math.PI]) {
      const fit = pairCamera("黑鳶", true);
      fit(cam, p, q, 2, [], yaw);
      assert.ok(Math.cos(cam.alpha + yaw) < -0.99 && cam.beta > 1);
      cam.alpha = 0.26;
      cam.beta = 0.83;
      fit(cam, p, q, 2, [], yaw);
      assert.equal(cam.alpha, 0.26);
      assert.equal(cam.beta, 0.83);
    }
    pairCamera("黑鳶")(cam, p, q, 2, [], 0);
    assert.equal(cam.beta, 0.6);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import {
  watching,
  subject,
  recentPair,
  recordView,
} from "../src/observation.ts";
import { visibleAnimals } from "../src/world.ts";

test("隊首視線與遊客鏡頭一致，優先看同種雙隻，缺一隻時不誤報互動，保留興趣及第二站排除", () => {
  const w = demo("錦鯉");
  const [a, b, c] = w.animals;
  b.p = 81;
  c.p = 82;
  a.p = 83;
  b.contact = { peer: c.id, since: 10 };
  c.contact = { peer: b.id, since: 10 };
  const guest = {
    id: 99,
    p: 52,
    path: [],
    goal: 52,
    wait: 10,
    phase: 0,
    budget: 30,
    t: 0,
    interest: "錦鯉" as const,
  };
  w.guests = [guest];
  w.land[52].queue = [guest.id];
  const visible = visibleAnimals(w, 52);
  assert.equal(visible.length, 3);
  assert.equal(watching(w, 52, visible), undefined);
  w.land[52].service = 1;
  assert.equal(watching(w, 52, visible)?.animal, b);
  assert.equal(audience(w).subjects.get(guest.id), b);
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    const cam = new ArcRotateCamera("遊客", 1, 1, 8, Vector3.Zero(), scene);
    const scope = deckScope(cam, 52, Vector3.Zero(), new Vector3(0, 0, 6));
    scope.select(w);
    assert.equal(scope.id, b.id);
    scope.select(w, true);
    scope.sync(w);
    assert.equal(scope.id, c.id);
  } finally {
    scene.dispose();
    engine.dispose();
  }
  const other = demo("黑鳶").animals[0];
  other.id = 42;
  assert.equal(subject([a, b, other], guest), a);
  assert.equal(
    subject([a, b, c, other], { ...guest, interest: "黑鳶" }),
    other,
  );
  assert.equal(subject([a, b, c, other], { ...guest, seen: "錦鯉" }), other);
  assert.equal(observe(10, b, [b, a]).peer, undefined);
});
test("觀景結束後才保存最近雙隻，單隻目擊保留歷史，舊檔、重載、驗證與觀景臺拆建", () => {
  const w = demo("普氏野馬");
  assert.equal(begin(w, 1, 2), "");
  const deck = w.land[52];
  while (w.time < 8000 && deck.lastView?.action !== "親子互動") tick(w);
  const pair = deck.lastView!;
  assert.equal(pair.action, "親子互動");
  assert.equal(deck.lastPair, undefined);
  const old = roundTrip(w);
  const total = w.views;
  while (w.time < pair.at + 400 && deck.lastView?.peer !== undefined) {
    tick(w);
    tick(old);
  }
  assert.deepEqual(old, w);
  assert.equal(w.views, total + 1);
  assert.equal(deck.lastView?.peer, undefined);
  assert.deepEqual(recentPair(deck), pair);
  assert.deepEqual(roundTrip(w), w);
  const legacy = structuredClone(w);
  delete legacy.land[52].lastPair;
  assert.deepEqual(roundTrip(legacy), legacy);
  for (const data of [
    { peer: pair.subject },
    { at: deck.lastView!.at },
    { action: "巡遊", peer: undefined },
    { action: "互動" },
    { peer: 999999 },
  ]) {
    deck.lastPair = { ...pair, ...data } as typeof pair;
    assert.throws(() => roundTrip(w));
  }
  deck.lastPair = pair;
  const copy = structuredClone(deck);
  recordView(copy, { ...pair, at: w.time + 1 });
  assert.equal(copy.lastPair, undefined);
  assert.equal(recentPair(copy)?.at, w.time + 1);
  w.open = false;
  hire(w, false);
  while (w.time < 5000 && w.guests.length) tick(w);
  assert.equal(w.guests.length, 0);
  assert.ok(edit(w, 52, "拆除"));
  assert.deepEqual(recentPair(deck), pair);
  for (const p of [36, 38]) assert.equal(edit(w, p, "步道"), "");
  assert.equal(edit(w, 52, "拆除"), "");
  assert.equal(edit(w, 52, "觀景臺"), "");
  assert.equal(recentPair(deck), undefined);
  assert.equal(deck.sightings, undefined);
  assert.deepEqual(roundTrip(w), w);
});

import { trayClearance } from "../src/trayClearance.ts";
test("灣鱷跟進食臺時前方同伴循序轉向草地，暫停及重載相同，不改園區", () => {
  const w = demo("灣鱷");
  while (w.time < 835) tick(w);
  const a = w.animals[0];
  assert.equal(a.action, "休息");
  const angle = (f: number) => trayClearance(w, a, f, new Set())?.angle ?? 0;
  assert.equal(angle(0), 0);
  let last = 0;
  while (w.time < 871) {
    tick(w);
    const next = angle(0);
    assert.ok(next <= last && last - next < 0.1);
    if (w.time === 847) {
      const snapshot = structuredClone(w);
      assert.ok(angle(0.5) < next && angle(0.5) > angle(0.9));
      const loaded = roundTrip(w);
      assert.deepEqual(
        trayClearance(loaded, loaded.animals[0], 0.5, new Set()),
        trayClearance(w, a, 0.5, new Set()),
      );
      assert.deepEqual(w, snapshot);
    }
    last = next;
  }
  assert.ok(last < -1.2);
  assert.equal(trayClearance(w, a, 0, new Set([95])), undefined);
  w.land[95].h++;
  assert.equal(angle(0), 0);
  w.land[95].h--;
  a.action = "進食";
  assert.equal(angle(0), 0);
});
test("異齒龍離開時沿自己的預約路徑轉身，不會因錯認阻擋而回彈，幼體及其他骨架分開處理", () => {
  // Preserve the pre-routing-change queue at tick 835 (2cd87d7),
  // then run the same checks at a real departure in the revised park.
  for (const legacy of [true, false]) {
    const w = demo("異齒龍");
    if (legacy) {
      w.time = 835;
      Object.assign(w.animals[0], {
        p: 111,
        t: 0,
        action: "覓食",
        path: [96],
        arrivalFrom: 110,
        energy: 23.6,
        hunger: 51.39,
        thirst: 10.44,
        timer: 0,
      });
      Object.assign(w.animals[1], {
        p: 96,
        t: 0,
        action: "巡遊",
        path: [95],
        arrivalFrom: 111,
        energy: 100,
        hunger: 12.42,
        thirst: 3.72,
        timer: 0,
      });
    } else {
      const [behind, leader] = w.animals;
      while (
        w.time < 2400 &&
        !(
          leader.p === 96 &&
          leader.t === 0 &&
          leader.path[0] === 95 &&
          leader.arrivalFrom === 111 &&
          behind.p === 111
        )
      )
        tick(w);
      assert.ok(w.time < 2400);
    }
    const a = w.animals[1];
    const angle = () =>
      trayClearance(w, a, 0, new Set(a.t ? [a.path[0]] : []))?.angle ?? 0;
    const initial = angle();
    assert.ok(initial < -1);
    tick(w);
    assert.ok(a.t > 0);
    assert.equal(angle(), initial);
    a.rearedSince = w.time;
    w.animals[0].rearedSince = w.time;
    assert.equal(angle(), 0);
    for (const species of Object.keys(catalog) as Species[]) {
      if (["灣鱷", "異齒龍"].includes(species)) continue;
      for (const b of w.animals) {
        b.species = species;
        delete b.rearedSince;
      }
      // Two adult half-lengths must exceed the 1.05-cell clearance
      // in this nose-to-tail queue. The short 楔齒龍 clears without turning.
      const longTail = crocodilian(species) || fossilNames.some(n => n === species);
      if (longTail && catalog[species].length > 2.1) {
        assert.ok(
          angle() < 0 && Math.abs(angle()) <= Math.abs(initial),
          species,
        );
      } else assert.equal(angle(), 0, species);
    }
  }
});

import { mouthful, provisions } from "../src/provisions.ts";
import { peckRig } from "../src/peck.ts";
import { bitePose, biteStance } from "../src/feeding.ts";
test("二十個盤位的餌魚在親鳥留食、叼取與咬取起始時保留輪廓和朝向", () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    const parent = new TransformNode("board", scene),
      material = new StandardMaterial("food", scene);
    const serve = provisions(scene, parent, material, false, false);
    serve(20);
    const board = scene.getMeshByName("ration")!;
    const bite = mouthful(scene, parent, material, false);
    const rig = new Skeleton("reference", "reference", scene);
    for (const joint of ["head", "mandible", "mouth_upper"])
      new Bone(joint, rig).linkTransformNode(new TransformNode(joint, scene));
    const peck = peckRig(rig, "黑鳶", bite),
      jaw = bitePose(rig, false, bite);
    const base = board.getVerticesData("position")!;
    const uv = board.getVerticesData("uv")!;
    assert.ok(uv.every((v) => v >= 0 && v <= 1));
    const compare = (
      mesh: import("@babylonjs/core").AbstractMesh,
      slot: number,
    ) => {
      const local = mesh.getVerticesData("position")!;
      const transform = mesh.computeWorldMatrix(true);
      for (let j = 0; j < local.length; j += 3) {
        const p = Vector3.TransformCoordinates(
          Vector3.FromArray(local, j),
          transform,
        );
        const q = Vector3.FromArray(base, slot * local.length + j);
        assert.ok(Vector3.Distance(p, q) < 1e-6, "盤位 " + slot + " 頂點 " + j);
        assert.ok(
          Math.abs(q.x) < 0.662 && Math.abs(q.z) < 0.42 && q.y >= 0.084,
        );
      }
    };
    for (let i = 0; i < 20; i++) {
      peck(0, i, Vector3.Zero(), 1, 1);
      compare(bite, i);
      for (const phase of [0, 0.13, 0.22, 0.25]) {
        jaw.serve(phase, i, Vector3.Zero(), -2);
        compare(bite, i);
      }
    }
    serve(10, true);
    const held = scene.getMeshByName("family portion")!;
    compare(held, familySlot);
    serve(9, false);
    assert.equal(held.isEnabled(), false);
  } finally {
    engine.dispose();
  }
});

test("四足取食位移連續，咬合與吞嚥期間站穩，結束時回到避讓轉身起點", () => {
  for (const sail of [true, false])
    for (const young of [0, 0.5, 1]) {
      const size = 1 - young * (sail ? 0.49 : 0.55);
      for (let slot = 0; slot < 20; slot++)
        for (let k = 0; k < 4; k++) {
          const yaw = (k * Math.PI) / 2;
          const pose = (t: number) =>
            biteStance(
              slot,
              yaw,
              1.38 * size * (1 + 0.08 * young),
              size,
              young,
              sail,
              t,
            );
          const grip = pose(8);
          assert.ok(Math.abs(grip.turn) < 0.45);
          assert.ok(Math.hypot(grip.dx, grip.dz) < 0.83);
          for (const t of [0, 35]) {
            const p = pose(t);
            assert.equal(p.weight, 0);
            assert.ok(!p.turn && !p.pitch);
          }
          for (const t of [8, 12, 18, 23, 26]) {
            const p = pose(t);
            assert.equal(p.weight, 1);
            assert.equal(p.turn, grip.turn);
          }
          for (const t of [8, 26, 35])
            assert.ok(
              Math.abs(pose(t - 0.001).weight - pose(t + 0.001).weight) < 1e-6,
            );
        }
    }
});

import { recovery, treatment, observationTicks } from "../src/recovery.ts";
import { healthText, describe, logEvent } from "../src/journal.ts";
test("十種動物治療從原本的姿勢恢復，暫停及重載不重播或重複收費", () => {
  for (const s of Object.keys(catalog) as Species[]) {
    const w = demo(s),
      a = w.animals[0];
    const before = w.cash;
    assert.equal(recovery(a, w.time), undefined);
    a.health = 53;
    const unwell = recovery(a, w.time);
    assert.ok(unwell && unwell.weak > 0.9);
    assert.equal(edit(w, a.p, "治療"), "");
    assert.deepEqual(recovery(a, w.time), unwell);
    assert.equal(w.cash, before - 75);
    assert.equal(treatment(a, w.time)?.value, 53);
    const observed = structuredClone(w);
    const r = recovery(a, w.time + 12);
    assert.ok(r && r.weak < 0.1 && r.lift === 1);
    const restored = decode(
      JSON.stringify({ world: w, date: "2026-12-29" }),
    ).world;
    assert.deepEqual(recovery(restored.animals[0], restored.time + 12), r);
    assert.equal(recovery(a, w.time + observationTicks), undefined);
    assert.ok(edit(w, a.p, "治療"));
    assert.deepEqual(w, observed);
  }
});
test("治療後的其他紀錄不掩蓋觀察時間，健康再次受損仍有姿勢反應", () => {
  const w = demo(),
    a = w.animals[0];
  a.health = 99.9;
  assert.equal(healthText(a.health), "99.9");
  assert.equal(edit(w, a.p, "治療"), "");
  assert.match(describe(a.journal!.at(-1)!), /99\.9 → 100/);
  logEvent(a, w.time + 1, "進食", 55);
  assert.equal(treatment(a, w.time + 5)?.at, w.time);
  a.health = 70;
  assert.ok(recovery(a, w.time + 15)!.weak > 0.5);
  assert.ok(recovery(a, w.time + 31)!.weak > 0.5);
  assert.equal(treatment(a, w.time + 31), undefined);
});

import { feedback, stars, startVisit, sampleSize } from "../src/reviews.ts";
test("遊客走回入口才評價，途中重載不重複，服務時間不計入等候", () => {
  const w = demo();
  for (let i = 0; i < 26; i++) tick(w);
  w.open = false;
  assert.deepEqual(w.guests[0].visit, startVisit(26));
  while (w.guests[0]?.phase !== 2 && w.time < 500) tick(w);
  assert.equal(w.guests[0].phase, 2);
  assert.equal(w.reviews.length, 0);
  const copy = unpack(w);
  for (let i = 0; i < 300; i++) {
    tick(w);
    tick(copy);
  }
  assert.deepEqual(w, copy);
  assert.equal(w.reviews.length, 1);
  const v = w.reviews[0];
  assert.equal(v.views, w.views);
  assert.equal(v.tea, true);
  assert.equal(w.sales, 12);
  assert.equal(v.deckWait + v.teaWait, 0);
  assert.equal(stars(v), 5);
  assert.equal(stars({ ...v, teaWait: 100 }), 5);
  assert.equal(stars({ ...v, teaWait: 101 }), 4);
});
test("離園評價只保留最近三十人，觀景與茶飲對應實際服務，舊檔不回填", () => {
  const w = demo();
  const history = [];
  for (let i = 0; i < 2400; i++) {
    for (const g of w.guests)
      if (g.phase === 2 && g.p === gate && !g.path.length)
        history.push({ ...g.visit, left: w.time + 1 });
    tick(w);
    if (w.time === 1800) {
      assert.ok(w.reviews.some((v) => !v.views));
      assert.match(feedback(w.reviews), /觀景臺視線/);
    }
  }
  assert.ok(history.length > sampleSize);
  assert.deepEqual(w.reviews, history.slice(-sampleSize));
  assert.ok(w.reviews.some((v) => v.deckWait > 0));
  assert.ok(w.reviews.every((v) => v.views > 0));
  assert.doesNotMatch(feedback(w.reviews), /觀景臺視線/);
  assert.equal(
    history.filter((v) => v.tea).length +
      w.guests.filter((g) => g.visit?.tea).length,
    w.sales / 12,
  );
  assert.equal(
    history.reduce((n, v) => n + v.views!, 0) +
      w.guests.reduce((n, g) => n + g.visit!.views, 0),
    w.views,
  );
  const old = unpack(estates[0]);
  old.open = false;
  for (let i = 0; i < 2000; i++) tick(old);
  assert.equal(old.guests.length, 0);
  assert.deepEqual(old.reviews, []);
});
test("茶屋缺貨不算購買，舊回饋不因新客抵達而改寫，拒收偽造的觀賞及等待時間", () => {
  const w = demo();
  hire(w, false);
  for (const c of w.land) if (c.type === "茶屋") c.stock = 0;
  for (let i = 0; i < 350; i++) tick(w);
  assert.ok(w.reviews.length > 0);
  assert.equal(w.sales, 0);
  assert.ok(w.reviews.every((v) => !v.tea));
  assert.match(feedback([w.reviews[0]]), /庫存/);
  for (const patch of [
    { deckWait: -1 },
    { teaWait: 999999 },
    { left: w.time + 1 },
    { views: 0, favorite: true },
    { views: 3 },
    { tea: 1 },
  ]) {
    const x = structuredClone(w);
    Object.assign(x.reviews[0], patch);
    assert.throws(() => unpack(x));
  }
  assert.throws(() => unpack({ ...w, reviews: Array(31).fill(w.reviews[0]) }));
  assert.throws(() => unpack({ ...w, reviews: null }));
  assert.deepEqual(unpack(w), w);
});

test("隊首目擊後動物走遠，讀檔保留當時動作，本站完成只結算一次", () => {
  const w = demo(),
    deck = w.land[52];
  while (w.time < 317) tick(w);
  const guest = w.guests.find((g) => g.id === deck.queue[0])!;
  const sight = guest.glimpse!;
  assert.ok(sight.at < w.time);
  assert.equal(visibleAnimals(w, 52).length, 0);
  assert.equal(deck.service, 34);
  assert.ok(deck.lastView!.at < sight.at);
  const before = w.views;
  const saved = unpack(w);
  const legacy = structuredClone(w);
  for (const g of legacy.guests) delete g.glimpse;
  const migrated = unpack(legacy);
  for (const version of [w, saved, migrated]) {
    tick(version);
    assert.equal(version.views, before);
    tick(version);
  }
  assert.equal(migrated.views, before);
  assert.deepEqual(w, saved);
  assert.deepEqual(deck.lastView, sight);
  assert.equal(w.views, before + 1);
  assert.equal(guest.visit!.views, 1);
  assert.equal(guest.seen, "灣鱷");
  assert.equal(guest.glimpse, undefined);
  assert.equal(w.guests.filter((g) => g.glimpse).length, 0);
  assert.deepEqual(unpack(w), w);
});
test("拒絕排隊旁觀、前一場、超時及錯誤站點的暫存目擊", () => {
  const w = demo();
  while (w.time < 317) tick(w);
  const id = w.land[52].queue[0];
  const head = w.guests.find((g) => g.id === id)!;
  const seen = head.glimpse!;
  for (const patch of [
    { at: w.time + 1 },
    { at: w.time - w.land[52].service },
    { subject: 99999 },
  ]) {
    head.glimpse = { ...seen, ...patch };
    assert.throws(() => unpack(w));
  }
  head.glimpse = seen;
  const other = w.guests.find((g) => g.id !== id && g.phase === 0)!;
  other.glimpse = seen;
  assert.throws(() => unpack(w));
  delete other.glimpse;
  head.phase = 1;
  assert.throws(() => unpack(w));
});
test("觀景臺同一 tick 完成交接，下一位首刻目擊可讀回但不提前入帳", () => {
  const w = demo();
  while (w.time < 109) tick(w);
  const deck = w.land[52],
    g = w.guests.find((g) => g.id === deck.queue[0])!;
  assert.equal(deck.service, 1);
  assert.equal(deck.lastView!.at, w.time);
  assert.equal(g.glimpse!.at, w.time);
  assert.equal(w.views, 1);
  const resumed = unpack(w);
  for (let i = 0; i < 35; i++) {
    tick(w);
    tick(resumed);
  }
  assert.deepEqual(resumed, w);
  assert.equal(w.views, 2);
});
test("不同偏好在交接瞬間分別看見雙隻和單隻，後一站須服務完才能保留同時刻紀錄", () => {
  const w = unpack(estates[0]);
  const deck = w.land.find((c) => c.type === "觀景臺")!;
  const at = w.time - 35;
  recordView(deck, { at, subject: 1, peer: 2, action: "互動" });
  recordView(deck, { at, subject: 3, action: "短飛" });
  assert.deepEqual(unpack(w), w);
  deck.lastView!.at = deck.lastPair!.at = at + 1;
  assert.throws(() => unpack(w));
  deck.lastView!.at = deck.lastPair!.at = at;
  deck.lastView!.subject = 1;
  assert.throws(() => unpack(w));
});

import { disturbance, alertable } from "../src/journal.ts";
import { vigilance } from "../src/startle.ts";
test("施工成功才驚動附近個體，連續編輯只記一次，存讀保留聲源、有效期及費用", () => {
  const w = demo(),
    a = w.animals[0],
    other = w.animals[1];
  assert.ok(edit(w, a.p, "升高"));
  assert.equal(edit(w, 180, "升高"), "");
  assert.equal(edit(w, 96, "補料"), "");
  assert.equal(a.journal, undefined);
  const balance = w.cash;
  assert.equal(edit(w, 66, "拆除"), "");
  assert.equal(edit(w, 66, "圍欄"), "");
  assert.equal(w.cash, balance - 55);
  assert.equal(a.journal?.length, 1);
  assert.equal(other.journal, undefined);
  const e = disturbance(a, 0)!;
  assert.equal(e.value, 66);
  assert.match(describe(e), /施工警戒 · 聲源 \(7, 5\)/);
  assert.equal(a.health, 100);
  const saved = unpack(w);
  assert.deepEqual(saved, w);
  assert.deepEqual(disturbance(saved.animals[0], 29), e);
  assert.equal(disturbance(a, 30), undefined);
  w.time = 80;
  assert.equal(edit(w, 66, "拆除"), "");
  assert.equal(a.journal?.length, 2);
  for (const value of [-1, 0.5, N * N]) {
    e.value = value;
    assert.throws(() => unpack(w));
  }
});
test("施工不打斷飲食、休息、親子互動、飛行、治療及恢復", () => {
  for (const action of ["進食", "飲水", "休息"]) {
    const w = demo(),
      a = w.animals[0];
    a.action = action;
    assert.equal(edit(w, 66, "拆除"), "");
    assert.equal(a.journal, undefined);
  }
  const w = demo("黑鳶"),
    a = w.animals[0];
  assert.ok(!alertable({ ...a, path: [85] }));
  assert.ok(!alertable({ ...a, contact: { peer: 2, since: 0 } }));
  a.health = 65;
  assert.ok(!alertable(a));
  assert.equal(edit(w, a.p, "治療"), "");
  assert.equal(edit(w, 68, "拆除"), "");
  assert.deepEqual(
    a.journal?.map((e) => e.kind),
    ["治療"],
  );
});
test("水陸空警戒以施工方向轉頭，幼體反應較早，動作起訖回到原骨架", () => {
  for (const name of Object.keys(catalog) as (keyof typeof catalog)[]) {
    const pose = (t: number, y = 0, angle = 1) =>
      vigilance(name, 1, t, y, angle);
    assert.ok(pose(6).turn > 0 && pose(6, 0, -1).turn < 0);
    assert.ok(pose(1, 1).recoil > pose(1).recoil);
    assert.equal(pose(7, 0, Math.PI).turn, 0);
    for (const t of [0, 30])
      assert.ok(Object.values(pose(t)).every((n) => n === 0));
  }
});

import { displays } from "../src/nuptial.ts";
test("三種繁育池各八種種子，配對、重載、接觸、孵化、第三尾及幼魚不染繁殖色", () => {
  for (const species of Object.keys(salmonids) as (keyof typeof salmonids)[]) {
    for (const seed of [497, 1, 2, 3, 4, 5, 6, 7]) {
      const w = demo(species, false, true);
      w.seed = seed;
      assert.equal(begin(w, 1, 2), "");
      assert.ok(cancel(w, 1));
      assert.equal(displays(w).size, 0);
      assert.equal(begin(w, 2, 1), "");
      const expected = [
        [1, 1],
        [2, 2],
      ];
      assert.deepEqual([...displays(unpack(w))], expected);
      for (let i = 0; i < 2000 && !w.animals[0].brood?.laid; i++) tick(w);
      assert.ok(w.animals[0].brood?.laid, species + seed);
      assert.equal(w.animals[0].contact?.peer, 2);
      assert.deepEqual([...displays(unpack(w))], expected);
      for (let i = 0; i < 1800 && w.animals.length === 3; i++) tick(w);
      assert.equal(w.animals.length, 4, species + seed);
      assert.equal(displays(w).size, 0);
    }
  }
});

import { sheltered, stopRain, showerTicks, rainCost } from "../src/rain.ts";
test("全物種降雨，抵達才避雨，存讀續跑至晴，照護與營運不中斷", () => {
  for (const species of Object.keys(catalog) as Species[]) {
    const w = demo(species);
    if (catalog[species].domain !== "水生")
      assert.equal(edit(w, 111, "林木"), "");
    w.rainUntil = showerTicks;
    let held = 0;
    for (let i = 0; i < 450; i++) {
      tick(w);
      for (const a of w.animals) {
        if (!["林緣避雨", "雨中潛伏"].includes(a.action)) continue;
        held++;
        assert.equal(a.t, 0);
        assert.equal(a.path.length, 0);
        assert.ok(
          catalog[a.species].domain === "兩棲"
            ? w.land[a.p].type === "池塘" && a.action === "雨中潛伏"
            : sheltered(w, a.p),
        );
        assert.ok(
          a.journal?.some((e) => e.kind === a.action && e.value === a.p),
        );
      }
    }
    assert.equal(held > 0, catalog[species].domain !== "水生", species);
    const copy = roundTrip(w);
    for (let i = 0; i < 490; i++) {
      tick(w);
      tick(copy);
    }
    assert.deepEqual(copy, w);
    assert.equal(w.rainUntil, undefined);
    assert.ok(
      w.views && w.sales && w.animals.every((a) => a.health === 100),
      species,
    );
    assert.equal(w.cash, 6000 + w.tickets + w.sales - w.spent);
  }
});
test("雨中拆樹、提早放晴和異常期限，保留在途跨格", () => {
  const w = demo("異齒龍");
  assert.equal(edit(w, 111, "林木"), "");
  assert.equal(rainCost(w, [96, 97]), 0);
  for (const value of [0, 901, -1, 5.4, Infinity]) {
    w.rainUntil = value;
    assert.throws(() => roundTrip(w));
  }
  w.rainUntil = 900;
  assert.equal(rainCost(w, [96, 97]), 10);
  for (
    let i = 0;
    i < 400 && !w.animals.some((a) => a.action === "林緣避雨");
    i++
  )
    tick(w);
  const a = w.animals.find((a) => a.action === "林緣避雨")!;
  assert.ok(a);
  assert.equal(edit(w, 111, "拆除"), "");
  tick(w);
  assert.notEqual(a.action, "林緣避雨");
  const other = demo();
  other.rainUntil = 900;
  const c = other.animals[0];
  Object.assign(c, { action: "雨中入水", t: 0.5, path: [97] });
  stopRain(other);
  assert.equal(c.t, 0.5);
  assert.deepEqual(c.path, [97]);
  assert.equal(c.action, "巡遊");
});
test("同距觀景臺下雨時選林蔭路線，已付款的行程不因放晴改道", () => {
  const w = demo();
  for (const p of [36, 38, 35, 39]) assert.equal(edit(w, p, "步道"), "");
  for (const p of [51, 52, 53]) {
    assert.equal(edit(w, p, "拆除"), "");
    assert.equal(edit(w, p, p === 52 ? "步道" : "觀景臺"), "");
  }
  assert.equal(edit(w, 23, "林木"), "");
  const wet = roundTrip(w);
  wet.rainUntil = 900;
  for (let i = 0; i < 26; i++) {
    tick(w);
    tick(wet);
  }
  assert.equal(w.guests[0].goal, 51);
  assert.equal(wet.guests[0].goal, 53);
  assert.equal(wet.tickets, w.tickets);
  const paid = structuredClone(wet.guests);
  stopRain(wet);
  assert.deepEqual(wet.guests, paid);
});
test("雙鱷飲水後讓出近岸，晴雨均保留健康與進食，讓道途中重載一致", () => {
  for (const wet of [false, true]) {
    const w = demo("灣鱷");
    assert.equal(edit(w, 111, "林木"), "");
    if (wet) w.rainUntil = 900;
    for (let i = 0; i < 190; i++) tick(w);
    assert.equal(w.animals[0].action, "讓出飲水點");
    const copy = roundTrip(w);
    for (let i = 190; i < 2400; i++) {
      tick(w);
      tick(copy);
      assert.notEqual(w.animals[0].p, w.animals[1].p);
      if (i === 279)
        assert.ok(w.animals[1].journal?.some((e) => e.kind === "飲水"));
    }
    assert.deepEqual(w, copy);
    assert.ok(w.animals.every((a) => a.health === 100));
  }
});
test("飲水點有同伴即將離開才等待，有同距空位仍直接換路", () => {
  for (const free of [false, true]) {
    const w = demo("灣鱷");
    if (free) assert.equal(edit(w, 111, "池塘"), "");
    const [a, b] = w.animals;
    Object.assign(a, { p: 97, t: 0.7, path: [98], action: "巡遊", hunger: 0 });
    Object.assign(b, {
      p: 96,
      t: 0,
      path: [97],
      action: "找水",
      hunger: 0,
      thirst: 63,
    });
    tick(w);
    assert.deepEqual(b.path, [free ? 111 : 97]);
    for (let i = 0; i < 65 && !b.journal?.some((e) => e.kind === "飲水"); i++)
      tick(w);
    assert.ok(b.journal?.some((e) => e.kind === "飲水"));
    assert.equal(b.p, free ? 111 : 97);
  }
});

import { flightArc, maxRun } from "../src/flight.ts";
test("一至四格短飛只在空中前進，格界連續且起落不滑行", () => {
  for (let n = 1; n <= maxRun; n++) {
    let phase = -1,
      distance = -1;
    for (let cell = 0; cell < n; cell++) {
      const start = flightArc(0, n, cell),
        end = flightArc(1, n, cell);
      assert.equal(start.travel, 0);
      assert.equal(end.travel, 1);
      if (cell) {
        const prior = flightArc(1, n, cell - 1);
        assert.equal(prior.phase, start.phase);
        assert.equal(prior.lift, start.lift);
        const h = 0.0001;
        assert.ok(
          Math.abs(
            (1 - flightArc(1 - h, n, cell - 1).travel) / h -
              flightArc(h, n, cell).travel / h,
          ) < 0.002,
        );
      }
      for (let i = 0; i <= 100; i++) {
        const arc = flightArc(i / 100, n, cell);
        const x = cell + arc.travel;
        assert.ok(x >= distance - 1e-9 && arc.phase >= phase - 1e-9);
        assert.ok(arc.lift >= 0 && arc.lift <= 1);
        if (arc.phase <= 0.08 || arc.phase >= 0.84) {
          assert.ok(Math.abs(x - (arc.phase <= 0.08 ? 0 : n)) < 1e-8);
          assert.ok(arc.lift < 1e-8);
        }
        if (arc.phase >= 0.32 && arc.phase <= 0.68)
          assert.ok(arc.lift > 0.9999);
        distance = x;
        phase = arc.phase;
      }
    }
    assert.equal(distance, n);
    assert.equal(phase, 1);
  }
});

import { grade, soil } from "../src/terrain.ts";
test("四向草坡在格界連續，地表三角形與腳掌取樣共用高度，坡肩不漏面", () => {
  const { land } = fresh(),
    p = 112;
  land[p].h = 1;
  for (const d of [1, -1, N, -N]) {
    assert.ok(grade(land, p, p + d));
    const u = d % N,
      v = Math.trunc(d / N);
    for (const [t, h] of [
      [0, 1],
      [0.75, 1],
      [1.5, 0.5],
      [2.25, 0],
      [3, 0],
    ])
      assert.ok(Math.abs(soil(land, t * u, t * v) - step * h) < 1e-8);
  }
  const mesh = contour(terrain(land).turf, coast(land).shift);
  assert.equal(mesh.cells.length * 6, mesh.indices.length);
  let shoulders = 0;
  for (let k = 0; k < mesh.indices.length; k += 3) {
    if (mesh.cells[Math.floor(k / 6)] !== p) continue;
    const [a, b, c] = mesh.indices
      .slice(k, k + 3)
      .map((i) => mesh.positions.slice(i * 3, i * 3 + 3));
    const u = b.map((s, i) => s - a[i]),
      v = c.map((s, i) => s - a[i]);
    const normal = [
      v[1] * u[2] - v[2] * u[1],
      v[2] * u[0] - v[0] * u[2],
      v[0] * u[1] - v[1] * u[0],
    ];
    const idx = mesh.indices[k] * 3;
    assert.ok(normal.reduce((s, n, i) => s + n * mesh.normals[idx + i], 0) > 0);
    if (!normal[1]) {
      shoulders++;
      continue;
    }
    const [x, y, z] = a.map((n, i) => (n + b[i] + c[i]) / 3);
    assert.ok(Math.abs(soil(land, x, z) - y) < 1e-8);
  }
  assert.equal(shoulders, 16);
});
test("不在換行、陡壁、池塘和設施之間生成通行坡", () => {
  const { land } = fresh();
  land[14].h = 1;
  assert.equal(grade(land, 14, 15), false);
  land[13].h = -1;
  assert.equal(grade(land, 14, 13), false);
  for (const type of ["池塘", "食臺", "步道", "林木"] as const) {
    land[29].type = type;
    assert.equal(grade(land, 14, 29), false);
  }
});

test("異齒龍在食臺讓出下一步，重載後仍須真正抵達才進食", () => {
  const w = demo("異齒龍");
  assert.equal(edit(w, 111, "林木"), "");
  while (w.time < 200 && w.animals[1].action !== "避讓") tick(w);
  const [a, b] = w.animals;
  assert.equal(b.p, 96);
  assert.equal(b.action, "避讓");
  assert.equal(a.path[0], 96);
  assert.ok(a.hunger >= 60);
  const stock = w.land[96].stock;
  const copy = roundTrip(w);
  while (w.time < 240 && a.action !== "進食") {
    assert.equal(w.land[96].stock, stock);
    tick(w);
    tick(copy);
    assert.notEqual(a.p, b.p);
  }
  assert.equal(a.p, 96);
  assert.equal(a.hunger, 0);
  assert.equal(w.land[96].stock, stock - 1);
  assert.deepEqual(w, copy);
});
test("晴雨雙獸園的覓食及飲水衝突不應耗盡健康", () => {
  for (const [species, seed, rain, ticks] of [
    ["灣鱷", 2, true, 2400],
    ["灣鱷", 5, false, 2400],
    ["灣鱷", 15, false, 4600],
    ["異齒龍", 6, false, 2400],
    ["普氏野馬", 3, true, 2400],
    ["哈斯特鷹", 5, false, 3500],
  ] as const) {
    const w = demo(species);
    w.seed = seed;
    assert.equal(edit(w, 111, "林木"), "");
    if (rain) w.rainUntil = 900;
    for (let i = 0; i < ticks; i++) {
      tick(w);
      assert.notEqual(w.animals[0].p, w.animals[1].p);
      assert.ok(
        w.animals.every((a) => a.health === 100),
        species + " " + seed + " " + w.time,
      );
    }
  }
});

import { tour, shotAt, guideAngle } from "../src/documentary.ts";
test("自然導覽按物種去重、優先不同生境，不改寫八景園", () => {
  const w = unpack(estates[0]),
    before = structuredClone(w);
  const run = tour(w.animals);
  assert.deepEqual(
    run.subjects.map((s) => s.species),
    [
      "錦鯉",
      "黑鳶",
      "異齒龍",
      "灣鱷",
      "虹鱒",
      "北極紅點鮭",
      "白腹海鵰",
      "哈斯特鷹",
    ],
  );
  assert.equal(run.frame().id, 0);
  assert.ok(run.advance(60000));
  assert.ok(run.frame().progress < 0.05);
  for (const s of run.subjects) {
    assert.ok(run.next());
    assert.equal(run.frame().id, s.id);
    assert.equal(run.frame().progress, 0);
    for (let i = 0; i < 51; i++) assert.ok(run.advance(250));
    assert.equal(run.advance(250), false);
  }
  assert.equal(run.next(), false);
  assert.deepEqual(w, before);
});
test("導覽首尾淡場、穩定全身與特寫、減少動態和跨界短弧", () => {
  for (const u of [0, 1]) {
    assert.equal(shotAt(5, u, false).fade, 1);
    assert.equal(shotAt(5, u, false).portrait, 0);
  }
  assert.equal(shotAt(5, 0.4, false).portrait, 0);
  assert.equal(shotAt(5, 0.7, false).portrait, 1);
  assert.equal(shotAt(0, 0.7, false).portrait, 0);
  const still = shotAt(5, 0.7, true);
  assert.equal(still.portrait + still.fade + Math.abs(still.azimuth), 0);
  assert.equal(still.approach, 1);
  assert.ok(guideAngle(3.13, -3.13, 16) > 3.13);
  assert.ok(Math.abs(guideAngle(0, 3, 5000)) < 0.21);
});

import { altitude } from "../src/flight.ts";
for (const s of Object.keys(birds) as (keyof typeof birds)[]) {
  test(s + " 越坡時保留整條航線，坡頂與越過坡頂後存讀仍可接續", () => {
    const w = demo(s);
    const a = w.animals[0];
    assert.equal(edit(w, 83, "升高"), "");
    const save = () =>
      decode(JSON.stringify({ date: "2026-12-29", world: w })).world;
    const seen = new Set<number>();
    for (let i = 0; i < 110 && a.p !== 81; i++) {
      tick(w);
      if (!a.passage) continue;
      const f = a.passage;
      assert.equal(f.length, 3);
      assert.equal(f.crest, 1);
      if (seen.has(f.crossed)) continue;
      seen.add(f.crossed);
      assert.ok(edit(w, 81, "圍欄"));
      if (f.crossed === 2) {
        assert.equal(edit(w, 83, "降低"), "");
        assert.equal(f.crest, 1);
      }
      const replay = save(),
        original = structuredClone(w);
      for (let j = 0; j < 160; j++) {
        tick(replay);
        tick(original);
      }
      assert.deepEqual(replay, original);
      for (const bad of [-2, 1.5, 4]) {
        f.crest = bad;
        assert.throws(save);
      }
      if (!f.crossed) {
        delete f.crest;
        assert.throws(save);
      }
      f.crest = 1;
    }
    assert.deepEqual([...seen], [0, 1, 2]);
    assert.equal(a.p, 81);
    assert.equal(a.passage, undefined);
  });
}
test("猛禽航線遇到超過一級的連坡、阻擋與轉角就截短", () => {
  const w = demo("黑鳶"),
    a = w.animals[0];
  a.path = [83, 82, 81, 80];
  const length = () => runway(w, a, new Map());
  assert.equal(length(), 4);
  w.land[83].h = -1;
  assert.equal(length(), 4);
  w.land[81].h = 1;
  assert.equal(length(), 2);
  w.land[83].h = 2;
  assert.equal(length(), 0);
  w.land[83].h = 0;
  assert.equal(runway(w, a, new Map([[82, 11]])), 1);
  a.path = [83, 68];
  assert.equal(length(), 1);
});
test("跨坡高度在格界連續，巡航保持淨空，起降貼合不同高度的地面", () => {
  for (let n = 1; n <= maxRun; n++)
    for (let pattern = 0; pattern < 2 ** (n + 1); pattern++) {
      const heights = Array.from(
        { length: n + 1 },
        (_, i) => ((pattern >> i) & 1) * step,
      );
      const peak = Math.max(...heights);
      let last = 0;
      for (let cell = 0; cell < n; cell++)
        for (let i = 0; i <= 100; i++) {
          const arc = flightArc(i / 100, n, cell);
          const y =
            heights[cell] + (heights[cell + 1] - heights[cell]) * arc.travel;
          const top = y + altitude(arc.lift, n, y, peak);
          if (!i && cell) assert.ok(Math.abs(last - top) < 1e-8);
          if (arc.phase <= 0.08) assert.equal(top, heights[0]);
          if (arc.phase >= 0.84) assert.equal(top, heights[n]);
          if (arc.phase >= 0.32 && arc.phase <= 0.68)
            assert.ok(top >= peak + 0.48 - 1e-8);
          last = top;
        }
    }
});

test("升高猛禽園岸地時池緣及圍欄收坡，側壁只剩水下襯層", () => {
  const w = demo("黑鳶");
  assert.equal(edit(w, 83, "升高"), "");
  const { land } = w,
    mesh = contour(terrain(land).turf, coast(land).shift);
  let walls = 0;
  assert.equal(mesh.cells.length * 6, mesh.indices.length);
  for (let k = 0; k < mesh.indices.length; k += 3) {
    if (mesh.cells[Math.floor(k / 6)] !== 83) continue;
    const [a, b, c] = mesh.indices
      .slice(k, k + 3)
      .map((i) => mesh.positions.slice(i * 3, i * 3 + 3));
    if (mesh.normals[mesh.indices[k] * 3 + 1] === 0) {
      walls++;
      assert.ok(
        [a, b, c].every(([x, y, z]) => y <= 0 && z === center(5) + 1.5),
      );
      assert.equal(Math.min(a[1], b[1], c[1]), -1.32);
      continue;
    }
    const [x, y, z] = a.map((v, i) => (v + b[i] + c[i]) / 3);
    assert.ok(Math.abs(soil(land, x, z) - y) < 1e-8);
  }
  assert.equal(walls, 2);
  for (const side of [-1, 1]) {
    for (let i = -6; i <= 6; i++) {
      const x = center(8) + i / 4;
      assert.ok(Math.abs(soil(land, x, center(5) + side * 1.499999)) < 0.00001);
    }
  }
  assert.equal(soil(land, center(8), center(5)), step);
  assert.equal(soil(land, center(8), center(5) + 1.125), step / 2);
  assert.equal(edit(w, 83, "降低"), "");
  assert.deepEqual(terrain(land), terrain(demo("黑鳶").land));
});
test("不同方向與負高程的岸坡保持地面連續，避開高牆、食臺與跨行地格", () => {
  for (const type of ["池塘", "圍欄", "工作門"] as const)
    for (const d of [1, -1, N, -N]) {
      const { land } = fresh();
      const dx = d % N,
        dz = Math.trunc(d / N);
      land[112 + d].type = type;
      land[112 + d].h = -1;
      assert.equal(soil(land, dx * 1.125, dz * 1.125), -step / 2);
      land[112 + d].h = -2;
      assert.equal(soil(land, dx * 1.125, dz * 1.125), 0);
      land[112 + d].type = "食臺";
      land[112 + d].h = -1;
      assert.equal(soil(land, dx * 1.125, dz * 1.125), 0);
    }
  const { land } = fresh();
  land[15].type = "池塘";
  land[15].h = -1;
  assert.equal(soil(land, center(14) + 1.125, center(0)), 0);
});

import { familySpace } from "../src/family.ts";
test("鱸魚空間預估和實際配對一致，雙親不重複預留，取消即釋放", () => {
  for (const species of ["河鱸", "黃鱸", "玻璃梭鱸"] as const) {
    const small = demo(species);
    const estimate = familySpace(small, small.animals[0]);
    assert.equal(estimate.gap, species === "玻璃梭鱸" ? 7 : 3);
    assert.match(
      begin(small, 1, 2),
      new RegExp("擴充 " + estimate.gap + " 格"),
    );
    const pond = demo(species, false, true);
    const [dam, sire, peer] = pond.animals;
    const before = familySpace(pond, dam);
    assert.equal(before.gap, 0);
    assert.equal(begin(pond, 1, 2), "");
    assert.deepEqual(familySpace(pond, sire), { ...before, booked: true });
    assert.deepEqual(familySpace(pond, dam), familySpace(pond, sire));
    assert.equal(
      familySpace(pond, peer).demand,
      before.demand + targets[species].area,
    );
    assert.ok(cancel(pond, 1));
    assert.deepEqual(familySpace(pond, dam), before);
  }
});

import { coalForest } from "../src/blueprint.ts";
test("二疊紀兩期用實際收入擴建，重載後保留展區、觀景、食臺及動物健康", () => {
  const start = fresh();
  const first = expand(start, 0, false, coalForest);
  assert.ok(first.world);
  let w = first.world;
  assert.equal(w.cash, 6000 - coalForest[0].cost);
  assert.equal(nextPhase(w, coalForest)?.index, 1);
  const snapshot = structuredClone(w);
  assert.match(expand(w, 1, false, coalForest).error!, /資金不足/);
  assert.deepEqual(w, snapshot);
  hire(w, true);
  w.open = true;
  for (let i = 0; i < 5000; i++) tick(w);
  assert.ok(w.cash > coalForest[1].cost);
  w = roundTrip(w);
  const second = expand(w, 1, false, coalForest);
  assert.ok(second.world);
  w = second.world;
  assert.equal(nextPhase(w, coalForest), undefined);
  const seen = new Set<string>();
  const sales = w.sales,
    views = w.views;
  for (let i = 0; i < 5000; i++) {
    tick(w);
    for (const a of w.animals) if (a.action === "進食") seen.add(a.species);
  }
  assert.equal(seen.size, 4);
  assert.ok(w.animals.every((a) => a.health === 100));
  assert.ok(w.sales > sales && w.views > views);
  assert.equal(w.cash, 6000 + w.sales + w.tickets - w.spent);
  assert.deepEqual(roundTrip(w), w);
});

import { crocodilian } from "../src/fauna.ts";
import { fossilNames } from "../src/permian.ts";
import { levelShore } from "../src/care.ts";
test("二疊紀衍生物種在陡岸舊園仍能飲水，整平後繞至同高水岸，途中重載不改變目標", () => {
  for (const species of fossilNames)
    for (const rise of [-1, 1]) {
      const w = demo(species);
      for (const t of w.land) if (t.type === "池塘") t.h = rise;
      const a = w.animals[0];
      a.hunger = 10;
      const old = roundTrip(w);
      tick(old);
      assert.equal(old.animals[0].action, "飲水");
      assert.match(care(w, a).summary, /陡岸/);
      const site = care(w, a).repair!;
      assert.ok(site);
      const cash = w.cash;
      assert.equal(levelShore(w, a, site), "");
      assert.equal(w.cash, cash - toolCost(rise > 0 ? "升高" : "降低"));
      assert.equal(w.land[site.p].h, w.land[site.pond].h);
      assert.equal(care(w, a).repair, undefined);
      tick(w);
      assert.equal(a.action, "找水");
      assert.equal(a.path.at(-1), site.p);
      assert.ok(a.thirst > 0);
      const saved = roundTrip(w);
      while (w.time < 120 && a.action !== "飲水") {
        tick(w);
        tick(saved);
      }
      assert.equal(a.action, "飲水");
      assert.equal(a.p, site.p);
      assert.equal(a.thirst, 0);
      assert.deepEqual(saved, w);
    }
});
test("岸邊整平拒絕資金不足、使用中、改動地點和重複付款", () => {
  const w = demo("基龍"),
    a = w.animals[0];
  for (const t of w.land) if (t.type === "池塘") t.h = 1;
  const site = care(w, a).repair!;
  const cash = w.cash;
  w.cash = 0;
  assert.equal(levelShore(w, a, site), "資金不足");
  w.cash = cash;
  const other = w.animals[1],
    pos = other.p;
  other.p = site.p;
  assert.ok(levelShore(w, a, site));
  other.p = pos;
  assert.ok(levelShore(w, a, { ...site, pond: -1 }));
  assert.equal(w.cash, cash);
  assert.equal(w.land[site.p].h, 0);
  assert.equal(levelShore(w, a, site), "");
  const paid = structuredClone(w);
  assert.ok(levelShore(w, a, site));
  assert.deepEqual(w, paid);
});

import { foxDens } from "../src/blueprint.ts";
test("雙狐繁育園從空地引進兩對，兩區工作門補給、出生、成長與存讀後營收", () => {
  const empty = fresh();
  const placed = expand(empty, 0, false, foxDens);
  assert.ok(placed.world);
  let w = placed.world;
  assert.equal(w.cash, empty.cash - foxDens[0].cost);
  assert.equal(nextPhase(w, foxDens), undefined);
  assert.equal(w.animals.length, 4);
  hire(w, true);
  w.open = true;
  assert.equal(begin(w, 1, 2), "");
  assert.equal(begin(w, 3, 4), "");
  const served = new Set<number>();
  for (let i = 0; i < 12000; i++) {
    const job = w.keeper?.job;
    const before = w.keeper!.delivered;
    tick(w);
    if (
      job != null &&
      w.land[job].type === "食臺" &&
      w.keeper!.delivered > before
    )
      served.add(job);
    if (i === 2999) w = roundTrip(w);
    for (const animal of w.animals)
      assert.equal(animal.health, 100, animal.species + " " + i);
  }
  assert.equal(served.size, 4);
  assert.equal(w.animals.length, 6);
  assert.deepEqual(
    w.animals
      .filter((a) => a.parents)
      .map((a) => a.species)
      .sort(),
    ["赤狐", "北極狐"].sort(),
  );
  assert.ok(
    w.sales > 0 && w.views > 0 && w.cash > empty.cash - foxDens[0].cost,
  );
  assert.deepEqual(roundTrip(w), w);
});

test("兩種狐從母獸或幼狐家譜進入時同側取景，手動旋轉後不搶回", () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  try {
    const cam = new ArcRotateCamera("母幼", 1, 1, 8, Vector3.Zero(), scene);
    const kit = Vector3.Zero(), dam = new Vector3(0, 0, 0.32);
    for (const species of ["赤狐", "北極狐"] as const) {
      for (const ratio of [0.46, 1.8]) {
        pairCamera(species, true)(cam, kit, dam, ratio);
        const alpha = cam.alpha;
        assert.ok(Math.sin(alpha) < 0);
        assert.ok(cam.target.y > 0.17 && cam.target.y < 0.23);
        const reverse = pairCamera(species, true, true);
        reverse(cam, dam, kit, ratio);
        assert.ok(Math.cos(cam.alpha - alpha) > 0.9999);
        cam.alpha = 0.1;
        reverse(cam, dam, kit, ratio);
        assert.equal(cam.alpha, 0.1);
      }
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

test("六種飛行動物同框，按比例取景，轉向重構、展翼退鏡與手動接管", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const cam = new ArcRotateCamera("展翼", 1, 1, 8, Vector3.Zero(), scene);
    const p = Vector3.Zero(), q = new Vector3(0, 0, 3);
    for (const name of Object.keys(catalog) as Species[]) {
      const model = catalog[name];
      if (model.domain !== "飛行") continue;
      const fit = pairCamera(name, true);
      fit(cam, p, q, 844 / 390, [], 0);
      assert.ok(cam.target.y > 0 && cam.target.y < model.length * .4);
      const folded = cam.radius;
      fit(cam, p, q, 844 / 390, [], 0, 1);
      assert.ok(cam.radius > folded, name);
      cam.radius = folded * .9;
      fit(cam, p, q, 844 / 390, [], 0, 1);
      assert.equal(cam.radius, folded * .9);
      fit(cam, p, q, 390 / 844, [], 0);
      assert.ok(cam.beta < .65);
      const direct = pairCamera(name, true), portrait = cam.radius;
      direct(cam, p, q, 390 / 844, [], 0);
      assert.equal(cam.radius, portrait);
      fit(cam, p, q, 844 / 390, [], 0);
      assert.ok(cam.beta > 1);
      assert.equal(cam.radius, folded);
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

import { blocksSight } from "../src/visibility.ts";
test("追蹤水生動物時只剔除鏡頭與取食點之間的整顆岸石，離開追蹤後恢復", () => {
  const eye = new Vector3(0, 0.2, -2), mouth = new Vector3(0, 0.2, 0);
  const hits = (lo: Vector3, hi: Vector3) => blocksSight(eye, mouth, lo, hi);
  assert.ok(hits(new Vector3(-0.2, 0, -1.2), new Vector3(0.2, 0.3, -0.8)));
  assert.ok(!hits(new Vector3(-0.2, 0, 0.5), new Vector3(0.2, 0.3, 1)));
  assert.ok(!hits(new Vector3(0.3, 0, -1.2), new Vector3(0.6, 0.3, -0.8)));
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const mesh = new Mesh("shore rocks", scene), data = new VertexData();
    data.positions = [-0.2,0,-1, 0.2,0,-1, 0.2,0.3,-1, -0.2,0.3,-1,
                      -0.2,0,1, 0.2,0,1, 0.2,0.3,1];
    data.indices = [0,1,2,0,2,3,4,5,6];
    data.applyToMesh(mesh);
    const cut = blocks(mesh,[6,9]);
    assert.ok(cut(null,false,hits));
    assert.equal(mesh.subMeshes[0].indexCount,3);
    assert.equal(cut(null,false,hits), undefined);
    assert.ok(cut(null,false));
    assert.equal(mesh.subMeshes[0].indexCount,9);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
