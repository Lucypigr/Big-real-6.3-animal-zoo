import { feedingAlert } from "../src/shoaling.ts";
import { demo, tick, x, z, pondAccess } from "../src/world.ts";
import { setSociety } from "../src/bonds.ts";
import { enableHerd } from "../src/herd.ts";
import assert from "node:assert/strict";
const rows = [];
import { fresh, edit } from "../src/world.ts";
import { quoteBrush } from "../src/brush.ts";
const curves = [];
for (const species of ["錦鯉", "河鱸", "黃鱸"])
  for (const on of [false, true])
    for (const middle of [false, true]) {
      const w = quoteBrush(fresh(), {
        a: 79,
        b: 85,
        bend: 172,
        level: 0,
        stroke: "蓄水",
        shape: "曲線",
      }).world;
      for (const p of middle ? [78, 86, 142] : [78, 86])
        assert.equal(edit(w, p, "食臺"), "");
      for (const p of [95, 127, 99]) assert.equal(edit(w, p, species), "");
      setSociety(w, true);
      enableHerd(w, on);
      const { cells } = pondAccess(w, 79);
      const warning = feedingAlert(w, w.animals[0]);
      assert.equal(warning.includes("#2"), !middle);
      const ate = new Set();
      let yields = 0;
      for (let n = 0; n < 1500; n++) {
        tick(w);
        assert.equal(new Set(w.animals.map((a) => a.p)).size, 3);
        for (const a of w.animals) {
          assert.ok(cells.has(a.p));
          if (a.action === "讓出水道") yields++;
          if (a.action === "進食") ate.add(a.id);
        }
      }
      assert.equal(ate.size, middle ? 3 : 2);
      if (middle) assert.ok(yields > 0);
      curves.push({
        species,
        on,
        middle,
        ate: [...ate],
        yields,
        health: w.animals.map((a) => a.health),
      });
    }
for (const species of ["錦鯉", "河鱸", "黃鱸"])
  for (const seed of [11, 29, 47, 61])
    for (const on of [false, true]) {
      const w = demo(species, true);
      w.seed = seed;
      setSociety(w, true);
      enableHerd(w, on);
      const { cells } = pondAccess(w, w.animals[0].p);
      const ate = new Set(),
        roamed = new Set();
      let gap = 0,
        pairs = 0;
      for (let i = 0; i < 1500; i++) {
        tick(w);
        assert.equal(new Set(w.animals.map((a) => a.p)).size, 3);
        for (const a of w.animals) {
          assert.ok(cells.has(a.p));
          roamed.add(a.p);
          if (a.action === "進食") ate.add(a.id);
          for (const b of w.animals)
            if (b.id > a.id && a.action === "巡遊" && b.action === "巡遊") {
              gap += Math.hypot(x(a.p) - x(b.p), z(a.p) - z(b.p));
              pairs++;
            }
        }
      }
      assert.equal(ate.size, 3);
      assert.ok(pairs);
      rows.push({
        species,
        seed,
        on,
        ate: ate.size,
        visited: roamed.size,
        minHealth: Math.min(...w.animals.map((a) => a.health)),
        pairs,
        gap: gap / pairs,
      });
    }
const average = (on) =>
  rows.filter((r) => r.on === on).reduce((s, r) => s + r.gap, 0) /
  (rows.length / 2);
console.log(
  JSON.stringify(
    { ticks: 1500, off: average(false), on: average(true), curves, rows },
    null,
    2,
  ),
);
