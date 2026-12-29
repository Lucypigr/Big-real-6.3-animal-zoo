// Admit actual paying groups through the normal gate. Never duplicate guests.
import assert from "node:assert/strict";
import { tick } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import maps from "../src/estate.json" with { type: "json" };
import { invite } from "../src/openDay.ts";
const copy = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
for (const map of maps)
  for (const limit of [0, 120]) {
    let w = copy(map);
    w.pricing.fee = 25;
    w.parties = true;
    const { time, views, tickets, sales } = w;
    let peak = w.guests.length;
    const costs = [];
    for (let i = 0; i < 1800; i++) {
      if (limit && i % 600 === 0) assert.equal(invite(w, limit), "");
      const before = performance.now();
      tick(w);
      costs.push(performance.now() - before);
      peak = Math.max(peak, w.guests.length);
      if (i % 150 === 149) w = copy(w);
    }
    const remaining = w.guests.length;
    const totals = {
      seed: map.seed,
      time,
      animals: w.animals.length,
      limit,
      peak,
      remaining,
      admitted: (w.tickets - tickets) / 25,
      views: w.views - views,
      sales: w.sales - sales,
    };
    w.open = false;
    for (let i = 0; i < 2400 && w.guests.length; i++) tick(w);
    assert.equal(copy(w).guests.length, 0);
    costs.sort((a, b) => a - b);
    console.log(
      JSON.stringify({
        ...totals,
        exitTicks: w.time - time - 1800,
        p95ms: +costs[1710].toFixed(3),
      }),
    );
  }
