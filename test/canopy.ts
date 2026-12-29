import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, edit, tick, type World } from "../src/world.ts";
import {
  buildCanopy,
  canClimb,
  canopyAt,
  changeCanopy,
  wearCanopy,
  validCanopy,
} from "../src/canopy.ts";
import { canopyLife } from "../src/climbingFrame.ts";
import { install } from "../src/enrichment.ts";
import { statement } from "../src/finance.ts";
import { decode } from "../src/archive.ts";
import { inUse } from "../src/flight.ts";
const load = (world: World) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const site = 112;
test("搭建、富化互斥、草地與資金限制、讀舊檔", () => {
  const w = fresh();
  assert.deepEqual(load(w), w);
  assert.equal(w.canopy, undefined);
  assert.equal(edit(w, 97, "池塘"), "");
  assert.equal(install(w, 113, "滾筒益智盒"), "");
  const cash = w.cash;
  for (const p of [-1, 7, 97, 113, 225]) assert.ok(buildCanopy(w, p));
  assert.equal(w.cash, cash);
  assert.equal(buildCanopy(w, site), "");
  assert.equal(w.cash, cash - 120);
  assert.ok(buildCanopy(w, site));
  assert.ok(install(w, site, "香草嗅聞盤"));
  assert.ok(edit(w, site, "步道"));
  assert.ok(edit(w, site, "拆除"));
  assert.ok(edit(w, site, "升高"));
  assert.equal(statement(w).closing, w.cash);
  assert.deepEqual(load(w), w);
  const poor = fresh();
  poor.cash = 119;
  assert.ok(buildCanopy(poor, site));
  assert.equal(poor.canopy, undefined);
});
test("累計使用停機，維護、手動開關與拆除收支", () => {
  const w = fresh();
  assert.equal(buildCanopy(w, site), "");
  const cash = w.cash;
  assert.ok(changeCanopy(w, site, "維護"));
  for (let i = 0; i < canopyLife; i++) {
    for (let n = 0; n < 220; n++) tick(w);
    assert.equal(canClimb(w, site), true);
    wearCanopy(w, site);
  }
  assert.equal(canClimb(w, site), false);
  wearCanopy(w, site);
  assert.equal(canopyAt(load(w), site)?.uses, canopyLife);
  assert.equal(changeCanopy(w, site, "停用"), "");
  assert.ok(changeCanopy(w, site, "啟用"));
  assert.equal(changeCanopy(w, site, "維護"), "");
  assert.equal(canClimb(w, site), false);
  assert.equal(changeCanopy(w, site, "啟用"), "");
  assert.ok(canClimb(w, site));
  assert.equal(changeCanopy(w, site, "拆除"), "");
  assert.equal(w.cash, cash - Math.floor(w.time / 100) - 35);
  assert.equal(statement(w).closing, w.cash);
  assert.equal(canopyAt(load(w), site), undefined);
  assert.equal(edit(w, site, "池塘"), "");
});
test("驗檔拒絕失效地塊、篡改耐久、維護與建造帳", () => {
  const w = fresh();
  assert.equal(buildCanopy(w, site), "");
  for (const mutate of [
    (v: World) => v.canopy!.builds++,
    (v: World) => (v.canopy!.sites[site].uses = canopyLife + 1),
    (v: World) => v.canopy!.sites[site].serviced++,
    (v: World) => (v.canopy!.sites[site].open = 1 as unknown as boolean),
    (v: World) => (v.land[site].type = "池塘"),
    (v: World) => v.canopy!.repairs++,
  ]) {
    const bad = structuredClone(w);
    mutate(bad);
    assert.equal(validCanopy(bad), false);
    assert.throws(() => load(bad));
  }
});
test("獼猴真實上架後鎖住設施、途中讀檔與下架維護", () => {
  const w = fresh();
  assert.equal(buildCanopy(w, site), "");
  assert.equal(edit(w, 111, "食臺"), "");
  assert.equal(edit(w, 97, "池塘"), "");
  assert.equal(edit(w, 96, "獅尾獼猴"), "");
  const a = w.animals[0];
  for (let i = 0; i < 1400 && !a.climb; i++) tick(w);
  assert.equal(a.climb?.site, site);
  const cash = w.cash;
  assert.ok(changeCanopy(w, site, "停用"));
  assert.ok(changeCanopy(w, site, "拆除"));
  assert.equal(w.cash, cash);
  const v = load(w);
  for (let i = 0; i < 520 && (a.climb || inUse(a, site)); i++) {
    tick(w);
    tick(v);
  }
  assert.deepEqual(w, v);
  assert.equal(canopyAt(w, site)?.uses, 1);
  assert.equal(changeCanopy(w, site, "維護"), "");
  assert.equal(canopyAt(load(w), site)?.serviced, 1);
});
