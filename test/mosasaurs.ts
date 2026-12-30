import { mosasaurs } from "../src/mosasaurs.ts";
import { verifyDivingSpecies } from "./diving.ts";
for (const name of mosasaurs) verifyDivingSpecies(name);

import { test } from "node:test";
import assert from "node:assert/strict";
import shapes from "../tools/mosasaurs.json" with { type: "json" };
import { scullingModels, scullers } from "../src/mosasaurs.ts";

test("滄龍的換氣與視線取樣對準生成器頭部，排除僅改尺寸或配色的變體", () => {
  const bodies = new Set<string>();
  for (const name of mosasaurs) {
    const model = scullingModels[name];
    const p = shapes[model.asset as keyof typeof shapes];
    const life = scullers[name];
    // Longitudinal offsets measured from the snout in tools/mosasaur.py.
    assert.ok(Math.abs(life.eye - p.skull * 0.596) < 0.0002, name);
    assert.ok(Math.abs(life.naris - p.skull * 0.398) < 0.0002, name);
    const signature = JSON.stringify([
      p.skull,
      p.shoulder,
      p.hip,
      p.girth,
      p.depth,
      p.fore,
      p.hind,
      p.fluke,
      p.tip,
    ]);
    assert.ok(!bodies.has(signature), name);
    bodies.add(signature);
  }
});
