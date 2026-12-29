import estates from "../src/estate.json" with { type: "json" };
import { edit, tick, serviceRules } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import assert from "node:assert/strict";
for (const count of [1, 2])
  for (const seed of [497, 123, 876]) {
    const w = decode(
      JSON.stringify({ world: estates[0], date: "2026-12-29" }),
    ).world;
    w.seed = seed;
    if (count === 2) assert.equal(edit(w, 8, "茶屋"), "");
    const start = structuredClone(w);
    const stores = count === 1 ? [6] : [6, 8];
    const purchases = [0, 0],
      peak = [0, 0],
      loads = [0, 0],
      waits = [];
    let missed = 0,
      foodEmpty = 0,
      minHealth = 100,
      empty = 0,
      maxGuests = 0;
    for (let i = 0; i < 6000; i++) {
      const customers = w.guests
        .filter((g) => g.phase === 1)
        .map((g) => [g, g.goal, g.budget, g.wait]);
      tick(w);
      for (const [g, p, budget, wait] of customers)
        if (g.phase !== 1) {
          if (g.budget === budget) missed++;
          else {
            assert.equal(budget - g.budget, serviceRules.茶屋.fee);
            purchases[stores.indexOf(p)]++;
            waits.push(wait + 1);
          }
        }
      stores.forEach((p, j) => {
        peak[j] = Math.max(peak[j], w.land[p].queue.length);
        loads[j] = Math.max(
          loads[j],
          w.guests.filter((g) => g.phase === 1 && g.goal === p).length,
        );
        if (!w.land[p].stock) empty++;
      });
      for (const c of w.land) if (c.type === "食臺" && !c.stock) foodEmpty++;
      maxGuests = Math.max(maxGuests, w.guests.length);
      for (const a of w.animals) minHealth = Math.min(minHealth, a.health);
      if (i % 500 === 0)
        assert.deepEqual(
          decode(JSON.stringify({ world: w, date: "2026-12-29" })).world,
          w,
        );
    }
    const sales = w.sales - start.sales;
    assert.equal(sales, 12 * (purchases[0] + purchases[1]));
    assert.equal(w.cash, 6000 + w.sales + w.tickets - w.spent);
    const delta = w.cash - start.cash;
    waits.sort((a, b) => a - b);
    w.open = false;
    let clear = 0;
    while (w.guests.length && clear < 1500) {
      tick(w);
      clear++;
    }
    assert.equal(w.guests.length, 0);
    console.log(
      JSON.stringify({
        count,
        seed,
        purchases,
        missed,
        peak,
        loads,
        p95: waits[Math.floor(waits.length * 0.95)],
        sales,
        delta,
        empty,
        foodEmpty,
        minHealth,
        maxGuests,
        clear,
      }),
    );
  }
