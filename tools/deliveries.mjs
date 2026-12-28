import { demo, tick } from "../src/world.ts";
import assert from "node:assert/strict";
for (const seed of [497, 20261228, 4294967295])
  for (const s of ["灣鱷", "異齒龍", "錦鯉"]) {
    const w = demo(s);
    w.seed = seed;
    let peakThirst = 0,
      overlap = 0,
      maxWait = 0,
      wait = 0,
      peakHunger = 0,
      minHealth = 100,
      last = 0;
    const deliveries = {};
    for (let i = 0; i < 18000; i++) {
      const k = w.keeper,
        job = k.job;
      tick(w);
      if (k.delivered > last) {
        assert.notEqual(job, null);
        assert.equal(k.delivered, last + 1);
        deliveries[job] = (deliveries[job] || 0) + 1;
        last = k.delivered;
      }
      wait = k.status === "等待動物讓路" ? wait + 1 : 0;
      maxWait = Math.max(maxWait, wait);
      const cells = [k.p, ...(k.t ? [k.path[0]] : [])];
      for (const a of w.animals) {
        if (cells.includes(a.p) || (a.t && cells.includes(a.path[0])))
          overlap++;
        peakThirst = Math.max(peakThirst, a.thirst);
        minHealth = Math.min(minHealth, a.health);
        peakHunger = Math.max(peakHunger, a.hunger);
      }
    }
    console.log(
      JSON.stringify({
        s,
        seed,
        ticks: w.time,
        overlap,
        maxWait,
        peakHunger,
        minHealth,
        peakThirst,
        deliveries,
        cash: w.cash,
        sales: w.sales,
      }),
    );
    assert.equal(overlap, 0);
    assert.ok(minHealth > 0 && peakHunger < 100 && peakThirst < 100);
    assert.ok(
      w.land.every(
        (c, p) => !["茶屋", "食臺"].includes(c.type) || deliveries[p] > 0,
      ),
    );
  }
