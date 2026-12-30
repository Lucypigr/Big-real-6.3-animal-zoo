import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { evidence, version } from "./evidence.mjs";
import { catalog, fresh, tick } from "../src/world.ts";
import { extinct, establish, explore, nextTask } from "../src/institute.ts";
import { sectionFor } from "../src/strata.ts";
import { sites, pending, trialDig } from "../src/dig.ts";
import { decode } from "../src/archive.ts";
const copy = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
function advance(w, count) {
  for (let i = 0; i < count; i++) tick(w);
}
const rows = [];
for (const species of Object.keys(catalog).filter(extinct)) {
  for (const site of sites.keys()) {
    for (const next of sites.keys()) {
      if (site === next) continue;
      const w = fresh();
      w.seed = rows.length + 7;
      assert.equal(establish(w), "");
      const cash = w.cash;
      assert.equal(explore(w, species, site, next), "");
      assert.equal(cash - w.cash, 115);
      advance(w, 60);
      assert.ok(pending(w));
      const answer = (i) => sectionFor(w.institute.seed, 1, i).answer;
      assert.equal(trialDig(w, answer(site)), "");
      advance(w, 80);
      assert.equal(w.institute.current.dig.site, next);
      assert.equal(w.institute.digs?.length ?? 0, 0);
      advance(w, 60);
      assert.ok(pending(w));
      const outcomes = [];
      for (const offset of [1, 0]) {
        const v = copy(w);
        const row = (answer(next) + offset) % 3;
        assert.equal(trialDig(v, row), "");
        advance(v, 80);
        const saved = copy(v);
        assert.equal(saved.institute.digs.length, 1);
        const r = saved.institute.digs[0];
        assert.deepEqual(r.first, {
          site,
          decision: "試掘",
          row: answer(site),
        });
        assert.equal(r.site, next);
        assert.equal(r.row, row);
        assert.equal(r.at, 280);
        assert.equal(nextTask(saved, species), r.found ? "考證" : "發掘");
        if (!r.found) assert.equal(explore(saved, species, next, site), "");
        outcomes.push(Number(r.found));
      }
      assert.ok(outcomes[0] <= outcomes[1]);
      rows.push({ species, site, next, outcomes });
    }
  }
}
const changed = rows.filter((r) => r.outcomes[0] !== r.outcomes[1]).length;
assert.ok(changed > 0);
const report = {
  version,
  routes: rows.length,
  changed,
  branches: ["錯層", "吻合"],
};
console.log(report);
writeFileSync(
  evidence("cross-dig"),
  JSON.stringify({ ...report, rows }) + "\n",
);
