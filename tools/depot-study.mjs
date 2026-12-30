import estates from "../src/estate.json" with { type: "json" };
import { decode } from "../src/archive.ts";
import { supplyAll, tick } from "../src/world.ts";
import { toggleDepot } from "../src/depot.ts";
import { evidence, version } from "./evidence.mjs";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
const cases = [];
for (const world of estates) {
  const runs = [];
  for (const mode of ["預設", "提前", "手動", "缺貨快運"]) {
    const w = decode(JSON.stringify({ world, date: "2026-12-30" })).world;
    assert.equal(toggleDepot(w), "");
    const stops = supplyAll(w).added;
    assert.equal(stops.length, 7);
    const d = w.depot;
    if (mode === "提前") d.ahead = true;
    if (mode === "手動" || mode === "缺貨快運") d.auto = false;
    if (mode === "缺貨快運") d.rescue = true;
    const drops = [];
    let arrival = null;
    for (let i = 1; i <= 3000; i++) {
      const last = d.used;
      tick(w);
      if (d.arrivals > 1) arrival ??= i;
      if (d.used > last) drops.push(i);
      assert.equal(d.used + d.stock, 6 * d.arrivals);
      if (d.used === 7) break;
    }
    assert.equal(d.expedited, Number(mode === "缺貨快運"));
    assert.equal(d.used, mode === "手動" ? 6 : 7);
    runs.push({
      mode,
      stops,
      arrival,
      drops,
      expedited: d.expedited,
      remaining: w.keeper.requested,
    });
  }
  assert.ok(runs[1].arrival < runs[0].arrival);
  assert.deepEqual(runs[0].drops.slice(0, 6), runs[1].drops.slice(0, 6));
  cases.push({ seed: world.seed, start: world.time, runs });
}
writeFileSync(
  evidence("depot"),
  JSON.stringify({ version, cases }, null, 2) + "\n",
);
console.log(
  cases.map((c) => c.runs.map((r) => [r.mode, r.arrival, r.drops.at(6)])),
);
