import { plesiosaurs } from "../src/plesiosaurs.ts";
import { verifyDivingSpecies } from "./diving.ts";
for (const name of plesiosaurs) verifyDivingSpecies(name);

import { test } from "node:test";
import assert from "node:assert/strict";
import { paddleModels, paddlers } from "../src/plesiosaurs.ts";
import profiles from "../tools/plesiosaurs.json" with { type: "json" };

test("四鰭母版保留獨立軀幹、鰭形與拍動節奏，眼鼻對齊頭骨", () => {
  const assets = plesiosaurs.map((name) => paddleModels[name].asset);
  assert.deepEqual(assets.sort(), Object.keys(profiles).sort());
  const channels = new Set<number>();
  const shapes: number[][] = [];
  for (const name of plesiosaurs) {
    const p = profiles[paddleModels[name].asset as keyof typeof profiles];
    const life = paddlers[name];
    assert.ok(Math.abs(life.eye - 0.574 * p.skull) < 0.0001, name);
    assert.ok(Math.abs(life.naris - 0.392 * p.skull) < 0.0001, name);
    const shape = [p.shoulder, p.hip, p.girth, p.fore, p.hind, p.sweep];
    for (const other of shapes)
      assert.ok(shape.filter((v, i) => Math.abs(v - other[i]) > 0.01).length >= 2, name);
    shapes.push(shape);
    channels.add(p.lag);
  }
  assert.equal(channels.size, plesiosaurs.length);
});
