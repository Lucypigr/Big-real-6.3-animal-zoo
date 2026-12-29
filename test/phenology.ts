import assert from "node:assert/strict";
import { canopy, sway } from "../src/phenology.ts";
for (let r = 0; r < 8; r++) {
  for (let i = 0; i <= 7200; i += 900) {
    const a = canopy(r, i),
      b = canopy(r, i + 1);
    assert.deepEqual(a, canopy(r, i + 7200));
    for (const k of ["fir", "oak"] as const)
      assert.ok(a[k].every((v, n) => v > 0 && Math.abs(v - b[k][n]) < 0.002));
  }
}
assert.ok(canopy(1, 4500).oak[0] > 2 * canopy(1, 2700).oak[0]);
assert.ok(canopy(2, 4500).oak[0] < 0.8);
assert.ok(canopy(1, 4500).fir[0] < canopy(1, 4500).fir[1]);
assert.equal(sway(100, 22, 0), 0);
assert.ok(sway(11, 10, 14) > sway(11, 10, 2));
assert.notEqual(sway(20, 11, 14), sway(22, 11, 14));
