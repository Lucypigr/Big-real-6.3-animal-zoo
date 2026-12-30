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
const triple = process.argv.includes("--three");
const rows = [];
for (const species of Object.keys(catalog).filter(extinct)) {
  for (const site of sites.keys()) {
    for (const next of sites.keys()) {
      if (site === next) continue;
      const last = triple ? 3 - site - next : next;
      const w = fresh();
      w.seed = rows.length + 7;
      assert.equal(establish(w), "");
      const cash = w.cash;
      assert.equal(
        explore(w, species, site, next, triple ? last : undefined),
        "",
      );
      assert.equal(cash - w.cash, triple ? 150 : 115);
      advance(w, 60);
      assert.ok(pending(w));
      const answer = (i) => sectionFor(w.institute.seed, 1, i).answer;
      assert.equal(trialDig(w, answer(site)), "");
      advance(w, 80);
      assert.equal(w.institute.current.dig.site, next);
      assert.equal(w.institute.digs?.length ?? 0, 0);
      advance(w, 60);
      assert.ok(pending(w));
      if (triple) {
        assert.equal(trialDig(w, answer(next)), "");
        advance(w, 140);
        assert.ok(pending(w));
        assert.equal(w.institute.current.dig.site, last);
        assert.equal(w.institute.digs, undefined);
      }
      const outcomes = [];
      for (const offset of [1, 0]) {
        const v = copy(w);
        const row = (answer(last) + offset) % 3;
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
        if (triple)
          assert.deepEqual(r.second, {
            site: next,
            decision: "試掘",
            row: answer(next),
          });
        assert.equal(r.site, last);
        assert.equal(r.row, row);
        assert.equal(r.at, triple ? 420 : 280);
        assert.equal(nextTask(saved, species), r.found ? "考證" : "發掘");
        if (!r.found)
          assert.equal(
            explore(saved, species, next, site, triple ? last : undefined),
            "",
          );
        outcomes.push(Number(r.found));
      }
      assert.ok(outcomes[0] <= outcomes[1]);
      rows.push({ species, site, next, ...(triple ? { last } : {}), outcomes });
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
  evidence(triple ? "three-dig" : "cross-dig"),
  JSON.stringify({ ...report, rows }) + "\n",
);
