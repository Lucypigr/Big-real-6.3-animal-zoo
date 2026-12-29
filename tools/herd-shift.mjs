// Paired, deterministic runs. A shallow read-only observation view lets the
// control group use exactly the same distance metric without changing AI.
import { fresh, tick } from "../src/world.ts";
import { herdPark } from "../src/riverPark.ts";
import { enableHerd, herds } from "../src/herd.ts";
import { decode } from "../src/archive.ts";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { evidence } from "./evidence.mjs";
const result = [];
const initial = herdPark(fresh()).world;
for (const seed of new Set([initial.seed, 497, 20261228, 4294967295])) {
  for (const active of [false, true]) {
    let w = structuredClone(initial);
    w.seed = seed;
    w.open = true;
    enableHerd(w, active);
    let min = 100,
      sum = 0,
      far = 0,
      contact = 0,
      samples = 0;
    const leaders = new Set(),
      minutes = [];
    for (let i = 1; i <= 9000; i++) {
      tick(w);
      for (const a of w.animals) min = Math.min(min, a.health);
      if (i % 10) continue;
      const g = herds(
        active ? w : { ...w, society: { ...w.society, herds: true } },
      ).get(1);
      assert.ok(g.leader);
      leaders.add(g.leader.id);
      for (const a of w.animals) {
        if (a === g.leader) continue;
        const d = g.distance.get(a.p);
        assert.ok(Number.isFinite(d));
        sum += d;
        if (d > g.radius) far++;
        samples++;
        if (a.contact) contact++;
      }
      if (i % 300 === 0)
        w = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
      if (i % 600 === 0)
        minutes.push({
          time: i,
          far,
          contact,
          cash: w.cash,
          views: w.views,
          min,
          delivered: w.keeper.delivered,
        });
    }
    assert.equal(samples, 1800);
    result.push({
      seed,
      active,
      leaders: [...leaders],
      meanDistance: sum / samples,
      samples,
      minutes,
    });
    console.log(seed, active, min, sum / samples, far, contact, w.cash);
  }
}
writeFileSync(evidence("herd"), JSON.stringify(result, null, 2) + "\n");
