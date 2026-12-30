import { edit, fresh, hire, tick } from "../src/world.ts";
import { install } from "../src/enrichment.ts";
import assert from "node:assert/strict";

export function park() {
  const w = fresh();
  for (const p of [22, 37, 52, 67, 82, 97])
    assert.equal(edit(w, p, "步道"), "");
  assert.equal(edit(w, 113, "池塘"), "");
  assert.equal(edit(w, 98, "古巴鱷"), "");
  assert.equal(edit(w, 114, "古巴鱷"), "");
  assert.equal(edit(w, 99, "食臺"), "");
  assert.equal(install(w, 112, "曬背石灘"), "");
  hire(w, true);
  return w;
}
export function advance(w, goal, max = 18000) {
  for (let i = 0; i < max && !goal(w); i++) tick(w);
  assert.ok(
    goal(w),
    JSON.stringify([w.time, w.enrichment, w.personnel, w.cash, w.keeper]),
  );
  return w;
}
