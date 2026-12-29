import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, tick } from "../src/world.ts";
import { crowdStep } from "../src/crowd.ts";
import baseline from "./fixtures/walk-021.json" with { type: "json" };
// Archived positions of a mixed queue and walkers straddling adjacent bins
// from goal2 0648b8b. Every correction must retain the original order.
test("人群分桶五輪互斥保留跨格、舊偏移及櫃台站位", () => {
  const w = demo();
  while (!w.guests.length) tick(w);
  w.guests = Array.from({ length: 36 }, (_, i) => {
    const p = i < 6 ? 50 : [51, 52, 37, 22][i % 4],
      path = i < 6 ? [] : [p === 51 ? 50 : p === 52 ? 51 : p + 15];
    return {
      ...structuredClone(w.guests[0]),
      id: i + 1,
      p,
      path,
      t: i < 6 ? 0 : (i % 9) / 10,
    };
  });
  w.land[50].queue = [1, 2, 3, 4, 5, 6];
  for (let i = 0; i < 30; i++) crowdStep(w);
  const positions = w.guests.map((g) => [g.walk!.x, g.walk!.z, g.walk!.metres]);
  assert.deepEqual(positions, baseline);
});
