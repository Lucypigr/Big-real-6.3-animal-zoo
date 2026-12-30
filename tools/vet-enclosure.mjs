import assert from "node:assert/strict";
import { fresh, edit, near, tick } from "../src/world.ts";
import { upgrade } from "../src/utilities.ts";

// Prepare a player-built pond using the normal prices and passability rules.
export function enclosure(species = "錦鯉", layers = 2, injury = false) {
  const w = fresh(),
    pond = [67, 68, 82, 83],
    area = new Set(pond);
  for (const p of pond) assert.equal(edit(w, p, "池塘"), "");
  assert.equal(edit(w, 67, species), "");
  assert.equal(edit(w, 66, "食臺"), "");
  area.add(66);
  for (let i = 0; i < layers; i++) {
    const ring = new Set([...area].flatMap(near).filter((p) => !area.has(p)));
    for (const p of ring) {
      assert.equal(edit(w, p, "圍欄"), "");
      area.add(p);
    }
  }
  if (injury) {
    assert.equal(upgrade(w, 0), "");
    for (let i = 0; i < 1100; i++) tick(w);
    assert.ok(w.animals[0].waterInjury);
  }
  return w;
}
