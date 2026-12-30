import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { evidence, version } from "./evidence.mjs";
import { demo, tick, edit } from "../src/world.ts";
import { cetaceans, pods } from "../src/cetaceans.ts";
import { begin } from "../src/family.ts";
import { pondPlan } from "../src/pondPlan.ts";
import { decode } from "../src/archive.ts";
import { holdTicks } from "../src/nursing.ts";
const rows = [];
for (const species of cetaceans) {
  const base = pondPlan(demo(species), 1).next;
  for (const extra of [false, true]) {
    const w = structuredClone(base);
    if (extra) assert.equal(edit(w, 124, "食臺"), "");
    const addedCost = base.cash - w.cash;
    w.nursing = true;
    assert.equal(begin(w, 1, 2), "");
    const feed = [];
    let waiting = 0,
      minHealth = 100;
    for (let i = 1; i <= 9000; i++) {
      tick(w);
      const calf = w.animals.find((a) => a.parents);
      if (!calf) continue;
      const pair = [w.animals[0], calf];
      minHealth = Math.min(minHealth, ...pair.map((a) => a.health));
      if (pair.some((a) => a.action === "等候餵食")) waiting++;
      const evt = calf.journal?.at(-1);
      if (evt?.at === w.time && evt.kind === "接受哺乳") {
        assert.ok(
          pair.every(
            (a) =>
              !a.t &&
              !a.path.length &&
              w.time - a.lastAir + holdTicks < pods[species].dive,
          ),
        );
        feed.push(i);
      }
      if (i % 600 === 0)
        assert.deepEqual(
          decode(JSON.stringify({ world: w, date: "2026-12-30" })).world,
          w,
        );
    }
    if (extra) assert.ok(feed.length);
    rows.push({
      species,
      extra,
      addedCost,
      feed,
      waiting,
      minHealth,
      cash: w.cash,
    });
  }
}
console.log(rows);
writeFileSync(
  evidence("pod-care"),
  JSON.stringify({ version, ticks: 9000, rows }, null, 2) + "\n",
);
