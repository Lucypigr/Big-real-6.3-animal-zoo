// Paired trials on the same starter parks. Invitations and guest arrivals
// depend on live visibility, so the groups may diverge after the first turn.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { evidence } from "./evidence.mjs";
import { demo, tick } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { promote, results } from "../src/marketing.ts";
import { sign, switchStudy, suggestion } from "../src/crowdNoise.ts";
import { statement } from "../src/finance.ts";
import { bovids } from "../src/bovids.ts";
const report = [];
for (const species of bovids) {
  const original = demo(species);
  original.parties = true;
  assert.equal(switchStudy(original), "");
  assert.equal(promote(original, species, 10), "");
  const trials = [];
  for (const plan of ["基準", "僅觀景臺", "依熱圖追加"]) {
    let w = structuredClone(original);
    const deck = w.land.findIndex((c) => c.type === "觀景臺");
    if (plan !== "基準") assert.equal(sign(w, deck, true), "");
    let highSeconds = 0,
      total = 0,
      samples = 0,
      peak = 0;
    for (let step = 1; step <= 1800; step++) {
      tick(w);
      if (
        plan === "依熱圖追加" &&
        step % 300 === 0 &&
        w.quiet.zones.length < 3
      ) {
        const hot = suggestion(w);
        if (hot && hot[1] >= 2) assert.equal(sign(w, hot[0], true), "");
      }
      if (step % 10 === 0)
        for (const a of w.animals) {
          const pressure = a.tension ?? 0;
          if (pressure >= 25) highSeconds++;
          peak = Math.max(peak, pressure);
          total += pressure;
          samples++;
        }
      if (step % 150 === 0) {
        const restored = decode(
          JSON.stringify({ world: w, date: "2026-12-30" }),
        ).world;
        assert.deepEqual(restored, w);
        w = restored;
        assert.equal(statement(w).closing, w.cash);
      }
    }
    const c = w.campaign;
    const { entered, sales, pending } = results(c);
    assert.ok(entered > 0 && c.left === entered && !pending);
    const health = Math.min(...w.animals.map((a) => a.health));
    assert.equal(health, 100);
    trials.push({
      plan,
      zones: w.quiet.zones,
      highSeconds,
      samples,
      mean: total / samples,
      peak,
      entered,
      seen: c.seen,
      sales,
      views: w.views,
      health,
      cash: w.cash,
    });
  }
  // A single sign can change where visitors and animals congregate.
  // Keep the full result even where protecting only the deck raised exposure.
  assert.ok(
    trials[2].mean < trials[0].mean && trials[2].mean < trials[1].mean,
    species,
  );
  report.push({ species, trials });
  console.log(
    species,
    trials.map((t) => [t.highSeconds, t.mean, t.entered, t.seen, t.health]),
  );
}
writeFileSync(
  process.argv[2] ?? evidence("quiet"),
  JSON.stringify(report, null, 2) + "\n",
);
