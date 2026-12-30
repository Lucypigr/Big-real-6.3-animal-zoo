import assert from "node:assert/strict";
import { demo, tick } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { elephants } from "../src/elephants.ts";
import { heatAt, fanRate } from "../src/earCooling.ts";
import { skyAt } from "../src/climate.ts";

const rows = [];
for (const species of elephants) {
  const w = demo(species);
  w.climate = { version: 1, region: 4, seed: 4 };
  const days = [];
  let copy;
  for (let day = 1; day <= 12; day++) {
    let strokes = 0,
      rests = 0,
      drinks = 0,
      relief = 0;
    const { temp } = skyAt(w.climate, w.time);
    for (let i = 0; i < 600; i++) {
      const before = w.animals.map((a) => a.action);
      const level = heatAt(w);
      for (const a of w.animals) {

        const rate = fanRate(a, species, level, w.time);
        assert.ok(rate.relief >= 0 && rate.relief < 1);
        if (!level) {
          assert.equal(rate.relief, 0);
          continue;
        }
        if (rate.weight) strokes++;
        else rests++;
        relief += rate.relief;
      }
      tick(w);
      if (w.time === 813)
        copy = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
      else if (copy) tick(copy);
      for(const [j,a] of w.animals.entries())
        if(a.action==="飲水"&&before[j]!==a.action)drinks++;
    }
    days.push({
      day,
      temp,
      activeTicks: strokes,
      restTicks: rests,
      drinks,
      meanHeatRelief: strokes ? +(relief / (strokes + rests)).toFixed(4) : 0,
    });
  }
  assert.deepEqual(copy, w);
  assert.ok(days.some((d) => d.activeTicks > 0 && d.restTicks > 0));
  assert.ok(days.some((d) => !d.activeTicks));
  assert.ok(days.some((d) => d.drinks));
  rows.push({
    species,
    days,
    finalHealth: w.animals.map((a) => a.health),
    cash: w.cash,
  });
}
console.log(JSON.stringify(rows, null, 2));
