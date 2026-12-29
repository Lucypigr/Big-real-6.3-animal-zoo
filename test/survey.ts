import { test } from "node:test";
import assert from "node:assert/strict";
import { layers, survey, cellAt } from "../src/survey.ts";
import { fresh, demo, tick } from "../src/world.ts";
import { expand } from "../src/blueprint.ts";
import { upgrade, connect, pipePlan } from "../src/utilities.ts";
import { construction } from "../src/journal.ts";
import { decode } from "../src/archive.ts";
import maps from "../src/estate.json" with { type: "json" };
test("所有圖層只讀，擁塞行人總數與實際一致，熱點依急迫度排序", () => {
  const w = decode(
    JSON.stringify({ date: "2026-12-30", world: maps[0] }),
  ).world;
  const before = structuredClone(w);
  for (const layer of layers) {
    const spots = survey(w, layer);
    assert.ok(spots.length > 0 || layer === "水電", layer);
    assert.equal(new Set(spots.map((r) => r.p)).size, spots.length);
    assert.ok(spots.every((s, i) => !i || spots[i - 1].level >= s.level));
  }
  assert.equal(
    survey(w, "擁塞").reduce((sum, r) => sum + parseInt(r.detail), 0),
    w.guests.length,
  );
  assert.deepEqual(w, before);
});
test("水電短缺報價後施工，只消費一次，重載與水質恢復", () => {
  const w = expand(fresh(), 0).world!;
  assert.equal(upgrade(w, 0), "");
  for (let i = 0; i < 160; i++) tick(w);
  assert.ok(survey(w, "水質").some((r) => r.level > 0));
  const affected = survey(w, "水電").filter((r) => r.level > 0);
  for (const { p } of affected) {
    const plan = pipePlan(w, p);
    if (!plan) continue;
    const cash = w.cash;
    assert.equal(connect(w, p, plan.cost), "");
    assert.ok(connect(w, p, plan.cost));
    assert.equal(w.cash, cash - plan.cost);
  }
  for (let i = 0; i < 250; i++) tick(w);
  const saved = decode(JSON.stringify({ date: "2026-12-30", world: w })).world;
  assert.ok(survey(saved, "水電").every((r) => !r.level));
  assert.ok(survey(saved, "水質").every((r) => !r.level));
});
test("施工干擾只對實際有反應的個體顯示，超過時限自行消退", () => {
  const w = demo();
  construction(w, w.animals[0].p);
  assert.equal(survey(w, "干擾")[0].level, 2);
  for (let i = 0; i < 80; i++) tick(w);
  assert.equal(survey(w, "干擾")[0].level, 0);
});
test("地圖座標以容器比例換算，拒絕越界點位", () => {
  assert.equal(cellAt(0, 0), 0);
  assert.equal(cellAt(0.999, 0.999), 224);
  assert.equal(cellAt(1, 0.5), undefined);
  assert.equal(cellAt(-0.1, 0.2), undefined);
});
