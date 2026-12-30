import assert from "node:assert/strict";
import { catalog } from "../src/fauna.ts";
import { demo, tick } from "../src/world.ts";
import { recruit, bookInjuries } from "../src/vet.ts";
import { borrow } from "../src/finance.ts";
import { protect } from "../src/hazards.ts";
import { decode } from "../src/archive.ts";

// Isolate the response to the first weather pulse from seasonal economy.
// Test the seasonal trigger separately in test/hazards.ts.
const counts = { cold: 0, heat: 0, aquatic: 0 },
  failures = [];
for (const species of Object.keys(catalog)) {
  for (const kind of ["寒流", "熱浪"]) {
    try {
      const w = demo(species);
      w.open = false;
      w.time = 99;
      if (w.cash < 500) assert.equal(borrow(w, 3600), "");
      assert.equal(recruit(w), "");
      w.vet.auto = false;
      w.hazards = {
        version: 1,
        enabled: false,
        completed: 0,
        prevented: 0,
        current: {
          kind,
          start: 100,
          practice: false,
          protected: false,
          cells: [],
          exposed: 0,
          disrupted: false,
        },
      };
      const a = w.animals[0];
      const aquatic = catalog[species].domain === "水生";
      const heat = kind === "熱浪";
      if (heat) a.thirst = aquatic ? 0 : 80;
      else a.hunger = 80;
      tick(w);
      assert.equal(protect(w), "臨時溫控站已部署");
      if (heat && aquatic) {
        assert.equal(a.thirst, 0);
        assert.equal(a.weatherInjury, undefined);
        assert.equal(bookInjuries(w, "weatherInjury").added, 0);
        counts.aquatic++;
        continue;
      }
      assert.equal(a.weatherInjury.kind, kind);
      assert.equal(bookInjuries(w, "weatherInjury").added, 1);
      while (w.time < 1300 && !w.vet.treatments) tick(w);
      if (species === "巴西龜" && heat)
        console.log("巴西龜熱浪治療耗時", w.time - 100, "ticks");
      const saved = decode(
        JSON.stringify({ world: w, date: "2026-12-30" }),
      ).world;
      assert.equal(saved.vet.stock, 1, saved.vet.status);
      assert.equal(
        saved.vet.history[0].finding,
        heat ? "熱浪脫水" : "寒流失養",
      );
      assert.equal(saved.vet.history[0].weatherInjury.need, 80);
      assert.equal(saved.animals[0].weatherInjury, undefined);
      counts[heat ? "heat" : "cold"]++;
    } catch (e) {
      failures.push([species, kind, e.message]);
    }
  }
}
console.log(counts, failures.length, failures.slice(0, 8));
if (failures.length) process.exitCode = 1;
