import { marketPark } from "../src/expansion.ts";
import { edit, tick } from "../src/world.ts";
import { tileAt } from "../src/board.ts";
import { decode } from "../src/archive.ts";
import { shadeAt, groundAnimal, sunnyHeat } from "../src/shade.ts";
import { skyAt } from "../src/climate.ts";
import assert from "node:assert/strict";
const initial = marketPark();
for (const [i, j] of [
  [31, 9],
  [31, 13],
  [35, 13],
  [34, 8],
  [20, 8],
  [21, 10],
])
  assert.equal(edit(initial, tileAt(i, j), "林木"), "");
assert.equal(edit(initial, tileAt(30, 9), "食臺"), "");
assert.equal(edit(initial, tileAt(31, 10), "池塘"), "");
assert.equal(edit(initial, tileAt(5, 8), "食臺"), "");
assert.equal(edit(initial, tileAt(6, 7), "池塘"), "");
initial.climate = { version: 1, region: 4, seed: 3 };
for (const seed of [497, 1241, 3051, 8069]) {
  for (const enabled of [false, true]) {
    let w = structuredClone(initial);
    w.seed = seed;
    if (enabled) w.climate.shade = true;
    let sunny = 0,
      shaded = 0,
      cover = 0,
      peak = 0,
      minHealth = 100;
    for (let i = 0; i < 1800; i++) {
      tick(w);
      peak = Math.max(peak, w.guests.length);
      const hot = sunnyHeat(w, skyAt(w.climate, w.time), false);
      for (const a of w.animals) {
        minHealth = Math.min(minHealth, a.health);
        if (hot && groundAnimal(a)) {
          sunny++;
          const amount = shadeAt(w, a.p);
          if (amount > 0) shaded++;
          cover += amount;
        }
      }
      if (i % 600 === 299) {
        const restored = decode(
          JSON.stringify({ world: w, date: "2026-12-31" }),
        ).world;
        assert.deepEqual(restored, w);
        w = restored;
      }
    }
    assert.ok(sunny > 0 && peak > 0 && w.sales > 0 && minHealth > 90);
    console.log(
      JSON.stringify({
        seed,
        enabled,
        sunny,
        shaded,
        meanCover: +(cover / sunny).toFixed(4),
        peak,
        sales: w.sales,
        minHealth,
      }),
    );
  }
}
