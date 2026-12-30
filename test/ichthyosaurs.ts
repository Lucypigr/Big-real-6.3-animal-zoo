import { ichthyosaurs } from "../src/ichthyosaurs.ts";
import { verifyDivingSpecies } from "./diving.ts";
for (const name of ichthyosaurs) verifyDivingSpecies(name);

import { test } from "node:test";
import assert from "node:assert/strict";
import { pelagic, pelagicModels } from "../src/ichthyosaurs.ts";
import shapes from "../tools/ichthyosaurs.json" with { type: "json" };

test("魚龍母版的吻端、眼位與換氣點一致，比例和推進參數可辨識各種", () => {
  const models = ichthyosaurs.map(name => pelagicModels[name]);
  assert.deepEqual(models.map(m => m.asset).sort(), Object.keys(shapes).sort());
  assert.equal(new Set(models.map(m => m.latin)).size, models.length);
  const signatures = new Set<number[]>();
  for (const name of ichthyosaurs) {
    const profile = shapes[pelagicModels[name].asset as keyof typeof shapes];
    const eye = .209 * profile.rostrum;
    assert.ok(Math.abs(pelagic[name].eye - eye) < .001, name);
    assert.ok(Math.abs(pelagic[name].naris - eye * .727) < .001, name);
    const ratios = [profile.rostrum, profile.bulk, profile.blade, profile.down, profile.fluke];
    for (const other of signatures)
      assert.ok(ratios.filter((v, i) => Math.abs(v - other[i]) > .01).length >= 2, name);
    signatures.add(ratios);
  }
  assert.equal(new Set(Object.values(shapes).map(p => p.drive)).size, models.length);
});
