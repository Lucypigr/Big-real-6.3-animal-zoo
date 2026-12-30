import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, edit, x, z } from "../src/world.ts";
import {
  leafSites,
  leafSeason,
  flight,
  blade,
  stride,
} from "../src/leafFall.ts";
import { center, soil } from "../src/terrain.ts";
import { decode } from "../src/archive.ts";

const tree = { position: { x: 0.34, z: -0.34 }, scaling: { y: 1.08 } };
test("闊葉依地格取樣，種針葉與跨區施工不改變原地落葉", () => {
  const w = fresh();
  assert.equal(edit(w, 81, "林木"), "");
  w.land[81].wood = "針葉";
  const trees = new Map([
    [79, tree],
    [81, tree],
  ]);
  const before = structuredClone(w);
  const leaves = leafSites(w, trees);
  assert.deepEqual(w, before);
  assert.equal(leaves.length, 28);
  assert.ok(leaves.every((l) => l.tile === 79));
  assert.equal(edit(w, 78, "圍欄"), "");
  assert.equal(edit(w, 84, "林木"), "");
  trees.set(84, tree);
  const loaded = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
  assert.deepEqual(
    leafSites(loaded, trees).filter((l) => l.tile === 79),
    leaves,
  );
});
test("葉尖跟隨坡面，飄落到地面後不受風速影響", () => {
  const w = fresh(),
    tile = 79;
  assert.equal(edit(w, tile, "升高"), "");
  const leaves = leafSites(w, new Map([[tile, tree]]));
  const live = new Float32Array(stride),
    final = new Float32Array(stride);
  for (const leaf of leaves) {
    blade(w.land, leaf, leaf.start, 2, live, 0);
    blade(w.land, leaf, Infinity, 14, final, 0);
    assert.ok(live[1] > final[1] + 2);
    blade(w.land, leaf, leaf.start + flight, 5, live, 0);
    assert.deepEqual(live, final);
    for (let i = 0; i < stride; i += 3) {
      const u = live[i],
        v = live[i + 2];
      assert.ok(
        Math.abs(u - center(x(tile))) < 1.5 &&
          Math.abs(v - center(z(tile))) < 1.5,
      );
      const gap = live[i + 1] - soil(w.land, u, v);
      assert.ok(gap > 0.009 && gap < 0.05);
    }
  }
});
test("熱帶常綠、季節循環、入冬消退與積雪遮蔽", () => {
  for (const region of [2, 6])
    assert.equal(leafSeason(region, 4900, 0), undefined);
  assert.equal(leafSeason(1, 3599, 0), undefined);
  assert.deepEqual(leafSeason(1, 4900, 0), leafSeason(1, 12100, 0));
  assert.ok(leafSeason(1, 6100, 0)!.limit < leafSeason(1, 5300, 0)!.limit);
  assert.ok(leafSeason(1, 4900, 100)!.limit < leafSeason(1, 4900, 0)!.limit);
  assert.equal(leafSeason(1, 4900, 150), undefined);
  assert.equal(leafSeason(1, 6750, 0), undefined);
});

import { NullEngine, Scene } from "@babylonjs/core";
import { autumnLeaves } from "../src/leafView.ts";
test("同批落葉在減少動態、遮雪、解凍和離開秋季後沒有殘留", () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  try {
    const w = fresh();
    const trees = new Map([[79, tree]]);
    const layer = autumnLeaves(scene, true, trees);
    w.climate = { region: 1, version: 1, seed: 1 };
    const leaf = leafSites(w, trees)[23];
    w.time = Math.ceil(3600 + leaf.start) + 5;
    const draw = (reduced = false) => layer.draw(w, 0, 12, reduced);
    draw();
    const mesh = scene.getMeshByName("autumn leaves")!;
    const height = () => mesh.getVerticesData("position")![23 * stride + 1];
    const high = height();
    draw(true);
    const ground = height();
    assert.ok(high > ground + 1);
    draw();
    assert.equal(height(), high);
    w.climate.snow = 140;
    draw();
    assert.equal(height(), ground);
    w.time += flight;
    delete w.climate.snow;
    draw();
    assert.equal(height(), ground);
    w.time = 6900;
    draw();
    assert.equal(scene.getMeshByName("autumn leaves"), null);
    w.time = 4900;
    draw();
    layer.reset();
    assert.equal(scene.getMeshByName("autumn leaves"), null);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
