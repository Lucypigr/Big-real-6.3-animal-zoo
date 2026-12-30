import fs from "node:fs";
import assert from "node:assert/strict";
import { catalog } from "../src/world.ts";
const [before, after] = process.argv.slice(2);
function stats(dir, name) {
  const frames = JSON.parse(
    fs.readFileSync(dir + "/" + catalog[name].asset + ".json"),
  );
  assert.equal(frames.length, 12);
  const soles = frames.map((r) => r.gaps);
  for (const row of soles) {
    assert.equal(row.length, 4);
    assert.ok(row.every(Number.isFinite));
  }
  const contact = soles.map((row) => Math.min(...row));
  const penetration = soles.flat().map((g) => Math.max(0, -g));
  return {
    soles,
    deepest: Math.max(...penetration),
    total: penetration.reduce((a, b) => a + b, 0),
    worstClearance: Math.max(0, ...contact),
    over30: penetration.filter((d) => d > 30).length,
  };
}
const results = [];
for (const species of ["亞洲象", "棕熊", "歐羅巴龍", "臺灣獼猴"]) {
  const baseline = stats(before, species),
    candidate = stats(after, species);
  console.error(
    species,
    baseline.deepest,
    candidate.deepest,
    baseline.total,
    candidate.total,
    candidate.worstClearance,
  );
  if (species === "臺灣獼猴") assert.deepEqual(candidate, baseline);
  else {
    assert.ok(
      candidate.deepest < baseline.deepest,
      species + " peak pad penetration",
    );
    assert.ok(
      candidate.total < baseline.total,
      species + " cumulative pad penetration",
    );
    assert.ok(candidate.worstClearance <= 30, species + " lost support");
  }
  results.push({ species, baseline, candidate });
}
if (process.env.EXTENDED)
  for (const species of [
    "非洲草原象",
    "長毛象",
    "亞洲黑熊",
    "洞熊",
    "馬扎爾龍",
    "阿馬加龍",
  ]) {
    const candidate = stats(after, species);
    results.push({ species, candidate });
    console.error(species, candidate.deepest, candidate.worstClearance);
  }
console.log(JSON.stringify(results, null, 2));
