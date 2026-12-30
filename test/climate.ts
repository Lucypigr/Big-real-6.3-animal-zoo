import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, edit, supply, deliveryPath, gate, tick, type World } from "../src/world.ts";
import { newPark } from "../src/regions.ts";
import { supplyRisk } from "../src/accessPlan.ts";
import { enableClimate, skyAt, slowTransit, bulletin } from "../src/climate.ts";
import { upgrade } from "../src/utilities.ts";
import { decode } from "../src/archive.ts";
import { survey } from "../src/survey.ts";
import { shadeAt, shadeStep, groundAnimal } from "../src/shade.ts";
import { expandPark, marketPark } from "../src/expansion.ts";
import { tileAt } from "../src/board.ts";
const reload = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function run(w: World, n: number) {
  while (n-- > 0) tick(w);
}
test("四季十二日循環，種子與區域決定天候，重載保留事件", () => {
  const w = newPark("沙盒", 0, 2, 101);
  enableClimate(w);
  const c = w.climate!;
  const days = Array.from({ length: 12 }, (_, i) => skyAt(c, i * 600));
  assert.deepEqual(
    [...new Set(days.map((d) => d.season))],
    ["春", "夏", "秋", "冬"],
  );
  assert.deepEqual(
    [0, 300, 370, 540].map((t) => skyAt(c, t).light),
    ["白晝", "夕照", "夜間", "晨曦"],
  );
  const wet = days.findIndex((d) => d.forecast.endsWith("雨"));
  assert.ok(wet >= 0);
  run(w, wet * 600 + 100);
  assert.equal(w.rainUntil, w.time + 200);
  const r = reload(w);
  run(r, 200);
  run(w, 200);
  assert.equal(w.rainUntil, undefined);
  assert.deepEqual(w, r);
  assert.match(bulletin(w), /明日/);
  w.climate!.region = 10;
  assert.throws(() => reload(w));
});
test("寒帶雪天每四個時鐘接駁緩行一次，關閉後恢復", () => {
  const w = newPark("沙盒", 0, 5, 28);
  enableClimate(w);
  let t = 100;
  while (t < 14400 && skyAt(w.climate!, t).weather !== "降雪") t += 600;
  assert.ok(t < 14400);
  assert.equal(slowTransit(w, t), true);
  assert.equal(slowTransit(w, t + 1), false);
  enableClimate(w);
  assert.equal(slowTransit(w, t), false);
});
test("熱天飲水、寒天進食與用電影響實際需要及支出", () => {
  const w = demo();
  upgrade(w, 0);
  const hot = structuredClone(w),
    cold = structuredClone(w);
  hot.climate = { version: 1, region: 4, seed: 3 };
  cold.climate = { version: 1, region: 5, seed: 1 };
  assert.ok(skyAt(hot.climate, 1).temp >= 30);
  for (const a of [w, hot, cold]) tick(a);
  assert.ok(hot.animals[0].thirst > w.animals[0].thirst);
  assert.ok(cold.animals[0].hunger > w.animals[0].hunger);
  for (const a of [w, hot, cold]) run(a, 99);
  assert.ok(cold.utilities!.billed > w.utilities!.billed);
  assert.equal(reload(cold).spent, cold.spent);
});
test("夜間降低新入園流量，既有遊客繼續活動", () => {
  const w = demo();
  w.open = true;
  run(w, 370);
  const r = structuredClone(w);
  enableClimate(r);
  run(w, 160);
  run(r, 160);
  assert.ok(r.tickets < w.tickets);
  assert.ok(r.views > 0);
  assert.equal(reload(r).tickets, r.tickets);
});

test("寒帶草地積雪隨降雪、停雪與降雨改變，重載不重算舊雪", () => {
  const w = newPark("沙盒", 0, 5, 1);
  enableClimate(w);
  assert.equal(skyAt(w.climate!, 100).weather, "降雪");
  run(w, 99);
  assert.equal(reload(w).climate!.snow, undefined);
  run(w, 100);
  assert.equal(w.climate!.snow, 200);
  assert.match(bulletin(w), /覆雪 · 堆積中/);
  const restored = reload(w);
  run(w, 100);
  run(restored, 100);
  assert.deepEqual(restored, w);
  assert.equal(w.climate!.snow, 400);
  run(w, 1);
  assert.equal(w.climate!.snow, 399);
  assert.match(bulletin(w), /緩慢消退/);
  w.rainUntil = w.time + 110;
  run(w, 100);
  assert.equal(w.climate!.snow, undefined);
  assert.doesNotMatch(bulletin(w), /積雪/);
});

test("雪量上限、氣溫回升、停用與舊版缺欄位", () => {
  const w = newPark("沙盒", 0, 5, 1);
  enableClimate(w);
  w.climate!.snow = 590;
  w.time = 99;
  run(w, 10);
  assert.equal(w.climate!.snow, 600);
  for (const invalid of [-1, 601, 0.5, null, "50"]) {
    assert.throws(() => reload({ ...w, climate: { ...w.climate!, snow: invalid as number } }));
  }
  w.climate!.region = 2;
  run(w, 1);
  assert.equal(w.climate!.snow, 596);
  assert.match(bulletin(w), /消融中/);
  enableClimate(w);
  assert.equal(reload(w).climate, undefined);
  enableClimate(w);
  assert.equal(reload(w).climate!.snow, undefined);
});

function summer() {
  const w = demo("赤狐");
  w.time = 1800;
  w.climate = { version: 1, region: 4, seed: 3 };
  w.animals[0].thirst = 20;
  return w;
}
test("林蔭只減少炎熱日間額外口渴，舊園、夜間、雨天及拆樹恢復原規則", () => {
  const w = summer();
  const at = w.animals[0].p;
  assert.equal(shadeAt(w, at), 0);
  assert.equal(edit(w, 81, "林木"), "");
  const gain = (state: World) => {
    const copy = structuredClone(state);
    tick(copy);
    return Number((copy.animals[0].thirst - 20).toFixed(6));
  };
  assert.equal(gain(w), 0.16);
  assert.equal(reload(w).climate?.shade, undefined);
  w.climate!.shade = true;
  assert.equal(gain(w), 0.1532);
  assert.equal(gain(reload(w)), 0.1532);
  w.rainUntil = 1900;
  assert.equal(gain(w), 0.16);
  delete w.rainUntil;
  w.time = 2200;
  assert.equal(gain(w), 0.16);
  w.time = 1800;
  assert.equal(edit(w, 81, "拆除"), "");
  assert.equal(gain(w), 0.16);
  assert.throws(() =>
    reload({ ...w, climate: { ...w.climate!, shade: 1 as never } }),
  );
  enableClimate(w);
  assert.equal(gain(w), 0.12);
});
test("巡遊只偏好合法林蔭，不封死無蔭出口，檢查熱圖不改存檔或亂數", () => {
  const w = summer();
  w.climate!.shade = true;
  assert.equal(edit(w, 81, "林木"), "");
  const before = structuredClone(w);
  const report = survey(w, "林蔭避暑");
  assert.equal(report[0].animal, 2);
  assert.match(report.find((r) => r.animal === 1)!.detail, /減少 17%/);
  assert.equal(shadeAt(w, 110), 0);
  const routes = Array.from({ length: 100 }, (_, i) =>
    shadeStep(w, [82, 110], i / 100),
  );
  assert.equal(routes.filter((p) => p === 82).length, 67);
  assert.equal(shadeStep(w, [110], 0.4), 110);
  assert.deepEqual(w, before);
  assert.ok(!groundAnimal(demo("錦鯉").animals[0]));
  assert.ok(!groundAnimal(demo("灣鱷").animals[0]));
});
test("45 格分區接縫的遮蔭採實際地形，重載不錯位", () => {
  const w = expandPark(expandPark(summer()));
  const target = tileAt(30, 10),
    tree = tileAt(29, 10);
  const initial = shadeAt(w, target);
  assert.ok(!edit(w, tree, "林木"));
  assert.ok(shadeAt(w, target) > initial);
  assert.equal(shadeAt(reload(w), target), shadeAt(w, target));
  w.land[tree].h = 2;
  assert.ok(shadeAt(w, target) < initial + 0.34);
});

test("赤狐林蔭施工預覽不扣款，合併工作門後能補貨且重載保留林蔭", () => {
  const w = summer();
  w.climate!.shade = true;
  const before = structuredClone(w);
  const risk = supplyRisk(w, 81, "林木")!;
  assert.deepEqual(w, before);
  assert.deepEqual(risk.lost, [83]);
  assert.equal(deliveryPath(risk.draft, gate, 83), null);
  const next = reload(risk.repair.draft);
  assert.equal(w.cash - next.cash, 100);
  assert.equal(next.land[68].type, "工作門");
  assert.equal(shadeAt(next, 82), 0.34);
  assert.equal(supply(next, 83), "");
  for (let n = 0; n < 300 && !next.keeper!.delivered; n++) tick(next);
  assert.equal(next.keeper!.delivered, 1);
  assert.ok(next.land[83].stock > 10);
  assert.equal(reload(next).climate?.shade, true);
});

test("東溪高溫時赤狐先停靠池岸，灣鱷等候食臺期間入水，續讀後到臺才扣料", () => {
  let w = marketPark();
  w.climate = { version: 1, region: 4, seed: 3 };
  w.seed = 497;
  const stock = w.land[1026].stock;
  tick(w);
  assert.equal(w.animals[3].action, "找水");
  assert.equal(w.animals[2].action, "覓食");
  for (let i = 2; i <= 360; i++) {
    tick(w);
    if (i === 50 || i === 100) w = reload(w);
    if (i === 100) {
      assert.equal(w.land[1026].stock, stock);
      assert.equal(w.land[w.animals[1].p].type, "池塘");
    }
    for (const a of w.animals) assert.equal(a.health, 100);
  }
  for (const i of [1, 3]) {
    const meals = w.animals[i].journal!.filter(e => ["飲水", "進食"].includes(e.kind));
    assert.deepEqual(meals.map(e => e.kind), ["飲水", "進食"]);
  }
  assert.equal(w.land[1026].stock, stock - 1);
});

test("東溪常溫維持原覓食順序，高溫缺水時仍能覓食", () => {
  const w = marketPark();
  const dry = structuredClone(w);
  tick(w);
  assert.equal(w.animals[3].action, "覓食");
  dry.climate = { version: 1, region: 4, seed: 3 };
  for (const cell of dry.land) if (cell.type === "池塘") cell.type = "草地";
  for (let i = 0; i < 230; i++) tick(dry);
  assert.ok(dry.animals[3].journal?.some(e => e.kind === "進食"));
  assert.ok(dry.animals[3].thirst > 90);
});
