// Synthetic geometry stress cases only. Use bank-grade.mjs for player edits.
import assert from "node:assert/strict";
import { fresh } from "../src/world.ts";
import { terrain, soil } from "../src/terrain.ts";
import { contour, coast } from "../src/coast.ts";
let seed = 137;
const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
let peak = 0,
  bad = 0,
  total = 0,
  flips = 0;
for (let r = 0; r < 32; r++) {
  const { land } = fresh();
  for (const c of land) {
    c.h = Math.floor(rand() * 3) - 1;
    c.type = ["草地", "草地", "草地", "圍欄", "池塘", "食臺"][
      Math.floor(rand() * 6)
    ];
  }
  const { shift } = coast(land),
    m = contour(terrain(land).turf, shift);
  for (let k = 0; k < m.indices.length; k += 3) {
    const [a, b, c] = m.indices
      .slice(k, k + 3)
      .map((i) => m.positions.slice(i * 3, i * 3 + 3));
    const i = m.indices[k] * 3;
    const u = b.map((s, i) => s - a[i]),
      v = c.map((s, i) => s - a[i]);
    const n = [
      v[1] * u[2] - v[2] * u[1],
      v[2] * u[0] - v[0] * u[2],
      v[0] * u[1] - v[1] * u[0],
    ];
    if (n.reduce((s, t, d) => s + t * m.normals[i + d], 0) <= 0) flips++;
    if (!m.normals[i + 1] || land[m.cells[Math.floor(k / 6)]].type !== "草地")
      continue;
    const [x, y, z] = a.map((t, i) => (t + b[i] + c[i]) / 3),
      err = Math.abs(soil(land, x, z) - y);
    if (err > 1e-5) {
      if (bad < 2) console.log({ r, a, b, c, x, y, z, err });
      bad++;
    }
    total++;
    peak = Math.max(peak, err);
  }
}
console.log({ total, bad, peak, flips });

assert.equal(flips, 0);
assert.equal(bad, 0);
assert.ok(total > 0);
