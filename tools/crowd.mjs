import { valley } from "../src/reserve.ts";
import { tick, x, z } from "../src/world.ts";
import { center } from "../src/terrain.ts";
import assert from "node:assert/strict";
// Compare rendered body centres at tick boundaries. A pair sampled in ten
// ticks contributes ten times. These are proximity counts, not mesh tests.
function legacy(w, g) {
  const p = g.p,
    q = g.path[0] ?? p;
  const k = w.land[p].queue.indexOf(g.id);
  return {
    x:
      center(x(p)) +
      3 * (x(q) - x(p)) * g.t +
      (k >= 0 ? ((k % 3) - 1) * 0.64 : ((g.id % 5) - 2) * 0.32),
    z:
      center(z(p)) +
      3 * (z(q) - z(p)) * g.t +
      (k >= 0
        ? (w.land[p].type === "觀景臺" ? 0.52 : -0.34) - Math.floor(k / 3) * 0.7
        : 0),
  };
}
function metrics() {
  return { under30: 0, under50: 0, over45: 0, maxStep: 0, closest: 10 };
}
function sample(list, prior, m) {
  list.forEach((a, i) => {
    const last = prior.get(a.id);
    if (last) {
      const d = Math.hypot(last.x - a.x, last.z - a.z);
      if (d > 0.45) m.over45++;
      m.maxStep = Math.max(d, m.maxStep);
    }
    prior.set(a.id, a);
    for (let j = 0; j < i; j++) {
      const b = list[j],
        d = Math.hypot(b.x - a.x, b.z - a.z);
      if (d < 0.3) m.under30++;
      if (d < 0.5) m.under50++;
      m.closest = Math.min(d, m.closest);
    }
  });
}
for (const seed of [497, 2143, 9037]) {
  const w = valley(true);
  w.seed = seed;
  const baseline = metrics(),
    current = metrics(),
    old = new Map(),
    next = new Map();
  let samples = 0;
  for (let t = 0; t < 1200; t++) {
    tick(w);
    samples += w.guests.length;
    sample(
      w.guests.map((g) => ({ id: g.id, ...legacy(w, g) })),
      old,
      baseline,
    );
    if (!process.env.LEGACY)
      sample(
        w.guests.map((g) => ({ id: g.id, x: g.walk.x, z: g.walk.z })),
        next,
        current,
      );
  }
  const { cash, sales, views, tickets, spent } = w;
  console.log(
    JSON.stringify({
      seed,
      samples,
      cash,
      sales,
      views,
      tickets,
      spent,
      baseline,
      current,
    }),
  );
  if (!process.env.LEGACY) {
    assert.ok(current.under50 < baseline.under50);
    assert.ok(current.over45 < baseline.over45);
  }
}
