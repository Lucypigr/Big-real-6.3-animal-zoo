import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick } from "../src/world.ts";
import { enableHerd } from "../src/herd.ts";
import { decode } from "../src/archive.ts";
import { swimStep, neighbours, schooling } from "../src/shoaling.ts";
test("巡遊依同伴泳向調整，不跟隨不同水位、不同物種或隔岸同伴", () => {
  const w = demo("河鱸", true),
    [a, b, c] = w.animals;
  const choose = () => swimStep(w, a, [81, 83], 0.4);
  assert.equal(choose(), 81);
  enableHerd(w, true);
  b.p = 96;
  c.p = 112;
  b.path = [97];
  c.path = [113];
  b.action = c.action = "巡遊";
  assert.equal(choose(), 83);
  c.species = "黃鱸";
  assert.equal(choose(), 81);
  c.species = "河鱸";
  w.land[112].h = 1;
  assert.equal(choose(), 81);
  w.land[112].h = 0;
  for (const p of [96, 97, 98]) w.land[p].type = "草地";
  assert.deepEqual(neighbours(w, a), []);
  assert.equal(choose(), 81);
  assert.equal(schooling(demo("玻璃梭鱸").animals[0]), false);
});
test("群游只在可行出口選路，停用後還原巡遊；存讀後續游一致", () => {
  const w = demo("錦鯉", true),
    a = w.animals[0];
  enableHerd(w, true);
  assert.equal(swimStep(w, a, [83], 0.12), 83);
  for (let n = 0; n < 260; n++) tick(w);
  const v = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
  for (let n = 0; n < 500; n++) {
    tick(w);
    tick(v);
  }
  assert.deepEqual(v, w);
  enableHerd(v, false);
  assert.equal(swimStep(v, v.animals[0], [81, 83], 0.55), 83);
});
import { fresh, edit } from "../src/world.ts";
import { quoteBrush } from "../src/brush.ts";
import { feedingAlert } from "../src/shoaling.ts";
test("兩端供餐仍會困住中間魚，選頭魚也能看到警告；加開中繼食臺後復原", () => {
  const w = quoteBrush(fresh(), {
    a: 79,
    b: 85,
    bend: 172,
    level: 0,
    stroke: "蓄水",
    shape: "曲線",
  }).world!;
  for (const p of [78, 86]) assert.equal(edit(w, p, "食臺"), "");
  for (const p of [95, 127, 99]) assert.equal(edit(w, p, "錦鯉"), "");
  enableHerd(w, true);
  const [a, b] = w.animals;
  for (let i = 0; i < 120; i++) tick(w);
  assert.match(feedingAlert(w, a), /#2/);
  assert.equal(edit(w, 142, "食臺"), "");
  assert.equal(feedingAlert(w, a), "");
  const initial = w.land[142].stock;
  let ate = false;
  for (let i = 0; i < 500; i++) {
    tick(w);
    if (b.action === "進食") ate = true;
  }
  assert.ok(ate);
  assert.ok(w.land[142].stock < initial && b.health === 100);
  w.land[142].stock = 0;
  assert.match(feedingAlert(w, a), /#2/);
});
