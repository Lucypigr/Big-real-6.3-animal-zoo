import { pondPlan } from "../src/pondPlan.ts";
import { deliveryPath } from "../src/world.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { decode } from "../src/archive.ts";
import {
  brushCells,
  quoteBrush,
  shiftBrush,
  type Brush,
  type Stroke,
} from "../src/brush.ts";
import {
  edit,
  fresh,
  gate,
  hire,
  links,
  near,
  route,
  supply,
  tick,
  type World,
} from "../src/world.ts";
import { openLedger, statement } from "../src/finance.ts";
import { BuildHistory, trace, quote } from "../src/plots.ts";
import { network, upgrade } from "../src/utilities.ts";

const load = (w: World) =>
  decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
const stroke = (stroke: Stroke, a = 82, b = 114, level = 0): Brush => ({
  a,
  b,
  shape: "矩形",
  stroke,
  level,
});
function apply(w: World, b: Brush) {
  const before = structuredClone(w),
    plan = quoteBrush(w, b);
  assert.deepEqual(w, before);
  assert.ok(plan.world, [...plan.errors.values()].join(" "));
  assert.equal(w.cash - plan.world.cash, plan.price);
  assert.deepEqual(load(plan.world), plan.world);
  return plan.world;
}
test("two points define connected, bounded and direction-stable footprints", () => {
  assert.deepEqual(
    brushCells(82, 114, "矩形"),
    [82, 83, 84, 97, 98, 99, 112, 113, 114],
  );
  assert.deepEqual(brushCells(0, 1, "圓形"), [0, 1, 15]);
  assert.deepEqual(brushCells(224, 223, "圓形"), [209, 223, 224]);
  assert.equal(brushCells(112, 114, "圓形").length, 13);
  for (const b of [0, 224, 109, 212, 112, 119]) {
    const path = brushCells(112, b, "連線");
    assert.deepEqual([...path].reverse(), brushCells(b, 112, "連線"));
    assert.equal(new Set(path).size, path.length);
    for (let i = 1; i < path.length; i++)
      assert.ok(near(path[i - 1]).includes(path[i]));
  }
  assert.deepEqual(brushCells(-1, 112, "矩形"), []);
  assert.equal(shiftBrush(stroke("壓低", 13, 14), 1, 0), undefined);
  assert.deepEqual(shiftBrush(stroke("抬升"), 1, -1), stroke("抬升", 68, 100));
});

test("grading updates navigation and charges the exact number of height steps", () => {
  const w = fresh();
  openLedger(w);
  const raised = apply(w, stroke("抬升"));
  assert.equal(raised.spent, 90);
  assert.ok(links(raised, 82).includes(81));
  const plan = quoteBrush(raised, stroke("抬升"));
  assert.equal(plan.steep, 12);
  assert.ok(!links(plan.world!, 82).includes(81));
  assert.ok(links(raised, 82).includes(81));
  const hill = apply(plan.world!, stroke("壓低", 82, 83));
  const level = apply(hill, stroke("平整", 82, 114, 1));
  assert.equal(level.spent - hill.spent, 70);
  assert.ok(links(level, 82).includes(81));
  const statementNow = statement(level)!;
  assert.equal(statementNow.delta("construction"), 270);
  assert.equal(statementNow.closing, level.cash);
  assert.equal(quoteBrush(level, stroke("平整", 82, 114, 1)).world, undefined);
});

test("softening compares the original neighbours, not previously edited cells", () => {
  const w = apply(fresh(), stroke("平整", 98, 98, 3));
  const soft = apply(w, stroke("柔化"));
  assert.equal(soft.land[98].h, 2);
  for (const n of near(98)) assert.equal(soft.land[n].h, 1);
  assert.equal(soft.spent - w.spent, 50);
  assert.deepEqual(apply(w, stroke("柔化", 114, 82)), soft);
  assert.equal(quoteBrush(w, stroke("抬升")).world, undefined);
});

test("a single invalid, busy or protected site rejects the entire transaction", () => {
  const w = fresh();
  assert.ok(quoteBrush(w, stroke("抬升", gate, gate + 1)).errors.has(gate));
  edit(w, 114, "步道");
  const before = structuredClone(w);
  assert.equal(quoteBrush(w, stroke("植林")).world, undefined);
  assert.deepEqual(before, w);
  const occupied = fresh();
  assert.equal(edit(occupied, 114, "赤狐"), "");
  const saved = structuredClone(occupied);
  const busy = quoteBrush(occupied, stroke("蓄水"));
  assert.equal(busy.world, undefined);
  assert.ok(busy.errors.has(114));
  assert.deepEqual(occupied, saved);
  const poor = fresh();
  poor.cash = 719;
  assert.equal(quoteBrush(poor, stroke("蓄水")).world, undefined);
  assert.equal(poor.spent, 0);
});

test("shore and food access, keeper delivery and existing path connectivity survive blocked proposals", () => {
  const w = fresh();
  edit(w, 66, "赤狐");
  edit(w, 68, "食臺");
  edit(w, 81, "池塘");
  const blocked = quoteBrush(w, stroke("植林", 22, 217));
  assert.match([...blocked.errors.values()][0], /食臺/);
  assert.ok(route(w, 66, true, (p) => p === 68));
  const staff = fresh();
  edit(staff, 112, "食臺");
  hire(staff, true);
  supply(staff, 112);
  tick(staff);
  const prior = structuredClone(staff);
  const closed = quoteBrush(staff, stroke("植林", 90, 104));
  assert.match([...closed.errors.values()][0], /補給中斷/);
  assert.equal(closed.world, undefined);
  assert.deepEqual(staff, prior);
});

test("same-level lake brush preserves existing ponds, quotes new earthwork and identifies the real pump fault", () => {
  const w = fresh();
  upgrade(w, 0);
  const patch = apply(w, stroke("蓄水", 98, 98, -1));
  const line = quoteBrush(patch, stroke("蓄水", 82, 114, -1));
  assert.equal(line.price, 720);
  assert.equal(line.earth, 80);
  assert.equal(line.world!.land[98].h, -1);
  assert.equal(network(line.world!)?.byCell.get(98)?.cells.length, 9);
  assert.ok(line.warnings.length > 0);
  assert.ok(quoteBrush(patch, stroke("蓄水")).errors.has(98));
  load(line.world!);
});

test("planting, removal, one-step undo/redo and rectangular layout exchange", () => {
  const w = fresh();
  const grove = apply(w, stroke("疏植"));
  assert.equal(grove.spent, 275);
  const dense = apply(grove, stroke("植林"));
  assert.equal(dense.spent - grove.spent, 220);
  const blueprint = trace(dense, 82, 114, "林間", "園長");
  const copy = quote(fresh(), blueprint, 82);
  assert.deepEqual(copy.world, dense);
  const cleared = apply(dense, stroke("移樹"));
  assert.equal(cleared.spent - dense.spent, 90);
  const h = new BuildHistory();
  h.record(dense, JSON.stringify(dense), cleared);
  const undone = h.step(cleared, "undo")!;
  assert.deepEqual(undone, dense);
  const redone = h.step(undone, "redo")!;
  assert.deepEqual(redone, cleared);
  tick(redone);
  assert.equal(h.step(redone, "undo"), undefined);
});

import { arcCells } from "../src/brush.ts";
import { pondAccess } from "../src/world.ts";
const river: Brush = { ...stroke("蓄水", 79, 85), shape: "曲線", bend: 158 };
test("曲線正反一致、相鄰不跳格，寬筆刷只計價一次", () => {
  for (const a of [0, 14, 79, 112, 224])
    for (const b of [9, 84, 140, 210]) {
      for (let c = 0; c < 225; c += 5) {
        const path = arcCells(a, c, b);
        assert.deepEqual(path, arcCells(b, c, a).reverse());
        assert.equal(path[0], a);
        assert.equal(path.at(-1), b);
        for (let i = 1; i < path.length; i++)
          assert.ok(near(path[i - 1]).includes(path[i]));
      }
    }
  const q = quoteBrush(fresh(), { ...river, width: 3 });
  assert.ok(q.world);
  assert.equal(q.price, new Set(q.cells).size * 80);
  assert.equal(pondAccess(q.world, 79).cells.size, q.cells.length);
  assert.equal(shiftBrush(river, 1, 1)?.bend, 174);
  assert.equal(shiftBrush({ ...river, bend: 224 }, 1, 0), undefined);
  assert.equal(
    quoteBrush(fresh(), { ...river, bend: undefined }).world,
    undefined,
  );
});
test("整池重設高程、局部退水及整批還原，不接受局部斷層", () => {
  const w = apply(fresh(), river);
  assert.equal(pondAccess(w, 79).cells.size, 13);
  const before = structuredClone(w);
  const partial = quoteBrush(w, stroke("調水位", 79, 95, -1));
  assert.match([...partial.errors.values()][0], /整片/);
  assert.equal(partial.world, undefined);
  assert.deepEqual(w, before);
  const after = apply(w, stroke("調水位", 79, 130, -1));
  assert.equal(after.spent - w.spent, 1300);
  assert.equal(pondAccess(after, 79).cells.size, 13);
  const h = new BuildHistory();
  h.record(w, JSON.stringify(w), after);
  const undo = h.step(after, "undo")!;
  assert.deepEqual(undo, w);
  assert.deepEqual(h.step(undo, "redo"), after);
  const beach = apply(after, stroke("退水", 85, 85));
  assert.equal(beach.land[85].h, -1);
  assert.equal(beach.land[85].type, "草地");
  assert.equal(pondAccess(beach, 79).cells.size, 12);
});
test("池內有動物、天然蓄水與供水異常時拒絕退水，不重置損耗", () => {
  const w = apply(fresh(), river);
  assert.equal(edit(w, 79, "錦鯉"), "");
  for (const op of ["調水位", "退水"] as const) {
    const quote = quoteBrush(w, stroke(op, 79, 130, -1));
    assert.equal(quote.world, undefined);
    assert.match([...quote.errors.values()][0], /動物/);
  }
  const v = apply(fresh(), river);
  v.land[79].naturalPond = true;
  assert.ok(quoteBrush(v, stroke("退水", 79, 79)).errors.has(79));
  upgrade(v, 0);
  v.utilities!.waterLoss[85] = 40;
  assert.ok(quoteBrush(v, stroke("退水", 85, 85)).errors.has(85));
  assert.equal(v.utilities!.waterLoss[85], 40);
});

test("施工前依完工後水路距離提示食臺缺口，空臺及不同岸高不列入", () => {
  const w = fresh(),
    b = { ...river, bend: 172 };
  assert.match(quoteBrush(w, b).warnings.join(), /缺同高/);
  edit(w, 86, "食臺");
  assert.match(quoteBrush(w, b).warnings.join(), /12 格/);
  edit(w, 78, "食臺");
  assert.match(quoteBrush(w, b).warnings.join(), /6 格/);
  w.land[78].stock = 0;
  assert.match(quoteBrush(w, b).warnings.join(), /12 格/);
  assert.match(quoteBrush(w, { ...b, level: -1 }).warnings.join(), /缺同高/);
});

import { decodeDrawing, turn } from "../src/plots.ts";
import { visibleAnimals } from "../src/world.ts";
const woods: Brush = { ...stroke("群落", 65, 159), pattern: 1 };
test("混合林按地格穩定生成，密度增加不重排，撤銷及旋轉藍圖保留樹種", () => {
  const w = fresh();
  const low = quoteBrush(w, { ...woods, density: 1 });
  const q = quoteBrush(w, woods);
  const high = quoteBrush(w, { ...woods, density: 3 });
  assert.ok(low.changed.every((p) => q.changed.includes(p)));
  assert.ok(q.changed.every((p) => high.changed.includes(p)));
  assert.equal(q.price, q.changed.length * 55);
  const planted = apply(w, woods);
  assert.deepEqual(quoteBrush({ ...w, seed: 8456 }, woods).changed, q.changed);
  assert.equal(planted.land.filter((t) => t.wood === "針葉").length, 9);
  assert.equal(planted.land.filter((t) => t.wood === "闊葉").length, 7);
  assert.equal(quoteBrush(planted, woods).world, undefined);
  const drawn = trace(planted, 65, 159, "山林", "園長");
  const rotated = decodeDrawing(JSON.stringify(turn(drawn)));
  const next = quote(fresh(), rotated, 65).world!;
  assert.equal(next.land.filter((t) => t.wood === "針葉").length, 9);
  for (const plot of rotated.plots)
    assert.equal(next.land[65 + plot.col + 15 * plot.row].wood, plot.wood);
  assert.deepEqual(load(next), next);
  assert.deepEqual(quote(fresh(), drawn, 65).world, planted);
  const cleared = apply(planted, stroke("移樹", 66, 66));
  assert.equal(cleared.land[66].wood, undefined);
  assert.equal(edit(cleared, 66, "林木"), "");
  assert.equal(cleared.land[66].wood, undefined);
  const h = new BuildHistory();
  h.record(w, JSON.stringify(w), planted);
  const original = h.step(planted, "undo")!;
  assert.deepEqual(original, w);
  assert.deepEqual(h.step(original, "redo"), planted);
});
test("濱岸林只在同高或一階岸側生長，林型切換不覆蓋既有樹或設施", () => {
  const v = fresh();
  const riparian: Brush = { ...woods, formation: "濱岸林", density: 3 };
  assert.equal(quoteBrush(v, riparian).world, undefined);
  assert.equal(edit(v, 112, "池塘"), "");
  assert.equal(edit(v, 97, "升高"), "");
  assert.equal(edit(v, 97, "升高"), "");
  assert.equal(edit(v, 113, "林木"), "");
  const q = quoteBrush(v, riparian);
  assert.ok(q.world);
  assert.ok(
    q.changed.every((p) => near(112).includes(p) && p !== 97 && p !== 113),
  );
  assert.ok(q.changed.every((p) => q.world!.land[p].wood === "闊葉"));
  assert.deepEqual(q.world.land[112], v.land[112]);
  assert.deepEqual(q.world.land[113], v.land[113]);
});
test("保留目前觀景臺視線，明確容許遮擋才改變可見動物", () => {
  const w = fresh();
  for (const p of [22, 37, 52, 67]) assert.equal(edit(w, p, "步道"), "");
  assert.equal(edit(w, 82, "觀景臺"), "");
  assert.equal(edit(w, 127, "赤狐"), "");
  const b: Brush = { ...stroke("群落", 97, 112), density: 3 };
  assert.equal(visibleAnimals(w, 82).length, 1);
  const guard = quoteBrush(w, b);
  assert.equal(guard.world, undefined);
  assert.match(guard.warnings.join(), /保留觀景視線/);
  const planted = apply(w, { ...b, protectViews: false });
  assert.equal(visibleAnimals(planted, 82).length, 0);
  assert.equal(visibleAnimals(w, 82).length, 1);
});
test("舊樹無需轉檔，拒絕未知樹種和非林木格的樹種欄位", () => {
  const w = fresh();
  edit(w, 112, "林木");
  assert.deepEqual(load(w), w);
  const d = trace(w, 112, 112, "樹", "園長");
  for (const patch of [{ wood: "假樹" }, { type: "池塘", wood: "針葉" }]) {
    const v = structuredClone(w);
    Object.assign(v.land[112], patch);
    assert.throws(() => load(v));
    assert.throws(() =>
      decodeDrawing(
        JSON.stringify({ ...d, plots: [{ ...d.plots[0], ...patch }] }),
      ),
    );
  }
});

import { bakeSurface, finishes } from "../src/surface.ts";
test("地表只按實際變更收費，保留林型，還原與不足額不重複扣款", () => {
  const w = fresh();
  openLedger(w);
  edit(w, 81, "池塘");
  edit(w, 82, "林木");
  w.land[82].wood = "針葉";
  const b: Brush = { ...stroke("地表", 81, 83), surface: "薄赤土" };
  const v = apply(w, b);
  assert.equal(
    v.finance!.totals.construction - w.finance!.totals.construction,
    12,
  );
  assert.equal(v.land[82].wood, "針葉");
  assert.equal(v.land[81].surface, undefined);
  assert.equal(quoteBrush(v, b).world, undefined);
  assert.equal(quoteBrush({ ...w, cash: 11 }, b).world, undefined);
  const restored = apply(v, { ...b, surface: "原貌" });
  assert.deepEqual(restored.land, w.land);
  assert.equal(w.cash - restored.cash, 16);
  assert.equal(edit(v, 83, "食臺"), "");
  assert.equal(v.land[83].surface, undefined);
  assert.deepEqual(load(v), v);
});
test("平地材質藍圖旋轉與實際費用相符，拒絕異常材質", () => {
  const w = apply(fresh(), { ...stroke("地表", 81, 82), surface: "砂礫" });
  const d = turn(trace(w, 81, 82, "河岸", "園長"));
  const q = quote(fresh(), d, 100);
  assert.equal(q.cost, 20);
  assert.equal(q.world!.cash, fresh().cash - 20);
  for (const p of [100, 115]) assert.equal(q.world!.land[p].surface, "砂礫");
  const v = structuredClone(w);
  Object.assign(v.land[81], { surface: "不明" });
  assert.throws(() => load(v));
  for (const t of [{ surface: "不明" }, { type: "池塘", surface: "薄落葉" }])
    assert.throws(() =>
      decodeDrawing(JSON.stringify({ ...d, plots: [{ ...d.plots[0], ...t }] })),
    );
});
test("地表混合可重現，厚薄分明，邊界漸變且保留未選區", () => {
  const w = fresh(),
    size = 300;
  const atlas = () => {
    const out = new Uint8ClampedArray(size * size * 4);
    bakeSurface(w.land, size, out);
    return out;
  };
  const at = (i: number) => 4 * (150 * size + i);
  for (const f of finishes) {
    w.land[112].surface = f;
    const thick = atlas();
    assert.deepEqual(thick, atlas());
    assert.equal(thick[at(139) + 3], 0);
    assert.ok(thick[at(141) + 3] < thick[at(150) + 3]);
    w.land[112].surface = `薄${f}`;
    assert.ok(atlas()[at(150) + 3] < thick[at(150) + 3]);
  }
  w.land[112].surface = "赤土";
  w.land[113].surface = "苔地";
  const mix = atlas();
  assert.ok(mix[at(159) + 3] > 220);
  assert.ok(mix[at(159)] < mix[at(150)] && mix[at(159)] > mix[at(170)]);
});
import { demo } from "../src/world.ts";
import { sound, switchStudy } from "../src/crowdNoise.ts";
import { undergrowth } from "../src/shrubMesh.ts";
import { marsh } from "../src/marsh.ts";
import { coast } from "../src/coast.ts";
test("灌叢與林木地表共存，旋轉、移除與改建後存讀保留有效欄位", () => {
  const w = fresh();
  openLedger(w);
  edit(w, 82, "林木");
  w.land[82].wood = "針葉";
  w.land[82].surface = "薄落葉";
  edit(w, 83, "池塘");
  const b: Brush = { ...stroke("灌叢", 81, 83), bush: "白花灌木" };
  const v = apply(w, b);
  assert.equal(
    v.finance!.totals.construction - w.finance!.totals.construction,
    52,
  );
  assert.equal(v.land[83].bush, undefined);
  assert.equal(quoteBrush(v, b).world, undefined);
  assert.equal(quoteBrush({ ...w, cash: 51 }, b).world, undefined);
  const d = turn(trace(v, 81, 82, "林下", "園長"));
  const q = quote(fresh(), d, 100);
  assert.equal(q.cost, 113);
  assert.deepEqual(load(q.world!), q.world);
  assert.deepEqual(q.world!.land[100], v.land[82]);
  assert.deepEqual(q.world!.land[115], v.land[81]);
  assert.deepEqual(apply(v, { ...b, bush: "移除灌叢" }).land, w.land);
  assert.equal(edit(v, 81, "食臺"), "");
  assert.equal(v.land[81].bush, undefined);
  const corrupt = structuredClone(v);
  Object.assign(corrupt.land[83], { bush: "山蕨" });
  assert.throws(() => load(corrupt));
  assert.throws(() =>
    decodeDrawing(
      JSON.stringify({ ...d, plots: [{ ...d.plots[0], bush: "假灌木" }] }),
    ),
  );
});
test("動物現址降噪預覽與實際噪音一致，移除復原，林木不重算", () => {
  const w = demo();
  switchStudy(w);
  for (let i = 0; i < 250; i++) tick(w);
  const b: Brush = { ...stroke("灌叢", 48, 111), bush: "白花灌木" };
  const q = quoteBrush(w, b),
    v = apply(w, b),
    a = w.animals[1];
  const before = sound(w).index[a.p],
    after = sound(v).index[a.p];
  assert.ok(after < before);
  assert.ok(
    q.warnings.some((s) =>
      s.includes(a.species + " #" + a.id + " · " + before + " → " + after),
    ),
  );
  assert.deepEqual(v.animals, w.animals);
  assert.deepEqual(visibleAnimals(w, 52), visibleAnimals(v, 52));
  const cleared = apply(v, { ...b, bush: "移除灌叢" });
  assert.deepEqual(sound(cleared).index, sound(w).index);
  const wooded = structuredClone(w);
  for (const p of q.changed) wooded.land[p].type = "林木";
  assert.deepEqual(
    sound(quoteBrush(wooded, b).world!).index,
    sound(wooded).index,
  );
});
test("灌叢合批索引與遠景有效，每格兩叢，不隨模擬亂數重排", () => {
  const w = fresh();
  w.land[81].bush = "山蕨";
  w.land[82].bush = "白花灌木";
  w.land[83].bush = "金葉灌木";
  const bake = () => {
    const m = marsh(w.land);
    const far = new Map<number, number[]>();
    undergrowth(w, m, coast(w.land).shift, [], far);
    assert.equal(m.ends.length, 6);
    assert.equal(far.size, 6);
    assert.ok(m.positions.every(Number.isFinite));
    assert.equal(m.colors.length / 4, m.positions.length / 3);
    for (const [i, indices] of far) {
      const full = m.indices.slice(m.ends[i - 1] ?? 0, m.ends[i]);
      assert.ok(indices.length > 0 && indices.length < full.length);
      const active = new Set(full);
      assert.ok(
        indices.every((k) => active.has(k) && k < m.positions.length / 3),
      );
    }
    return m;
  };
  const first = bake();
  w.seed = 888;
  assert.deepEqual(bake(), first);
});

test("繁育擴池避開斷路的南岸，撤銷重做與重載後實際補給 J8", () => {
  const w = demo("細吻魚龍", false, true);
  assert.match(pondPlan(w, 1).issue, /尚缺 \$45/);
  for (let i = 0; i < 180; i++) tick(w);
  const south = structuredClone(w);
  assert.equal(edit(south, 155, "池塘"), "");
  assert.ok(!deliveryPath(south, gate, 114));
  const raw = JSON.stringify(w);
  for (let side = 0; side < 4; side++) {
    const q = pondPlan(w, 1, side);
    assert.ok(q.next, q.issue);
    assert.equal(q.cells.length, 4);
    assert.equal(pondAccess(q.next, w.animals[0].p).cells.size, 24);
    assert.ok(deliveryPath(q.next, gate, 114));
    assert.equal(q.next.cash, w.cash - 320);
    assert.equal(JSON.stringify(w), raw);
  }
  const history = new BuildHistory();
  const built = pondPlan(w, 1).next!;
  history.record(w, raw, built);
  const undo = history.step(built, "undo")!;
  assert.deepEqual(undo, w);
  const redo = history.step(undo, "redo")!;
  assert.deepEqual(redo, built);
  const next = load(redo);
  assert.equal(pondPlan(next, 1).next, undefined);
  assert.equal(supply(next, 114), "");
  for (let i = 0; i < 900 && next.land[114].stock <= 10; i++) tick(next);
  assert.ok(next.land[114].stock > 10);
  assert.equal(next.keeper!.delivered, 1);
  load(next);
});
test("岸線只剩孤池與高地時，不併池、不部分扣款", () => {
  const w = demo("細吻魚龍", false, true);
  for (let i = 0; i < 180; i++) tick(w);
  for (const tile of w.land) if (tile.type === "草地") tile.h = 1;
  w.land[84].h = w.land[85].h = 0;
  w.land[85].type = "池塘";
  const before = structuredClone(w);
  const q = pondPlan(w, 1);
  assert.match(q.issue, /同高空岸不足/);
  assert.equal(q.next, undefined);
  assert.deepEqual(w, before);
});
