import { borrow, terms } from "../src/finance.ts";
import assert from "node:assert/strict";
import { catalog, demo, tick, links } from "../src/world.ts";
import { startWatch, openBreach } from "../src/safety.ts";
import { inspectFence, recruit } from "../src/personnel.ts";
import { decode } from "../src/archive.ts";
const rows = [];
for (const [species, info] of Object.entries(catalog)) {
  const domain = info.domain;
  let w = demo(species);
  const row = { species, domain };
  rows.push(row);
  if (w.cash < 180) {
    row.loan = terms[0];
    assert.equal(borrow(w, row.loan), "");
  }
  assert.equal(recruit(w), "", species);
  w.personnel.shift = "停班";
  assert.equal(startWatch(w), "", species);
  const p = [66, 68, 69, 70].find(
    (p) =>
      w.land[p].type === "圍欄" &&
      w.land[p - 15].type === "步道" &&
      w.land[p + 15].type === "草地" &&
      links(w, p).includes(p + 15),
  );
  assert.notEqual(p, undefined, species + " 示範園無合適巡檢段");
  row.p = p;
  assert.equal(inspectFence(w, p), "", species);
  const seen = new Set();
  const stages = new Set();
  for (let i = 0; i < 2200; i++) {
    tick(w);
    const e = w.watch.incident;
    if (e) {
      assert.equal(e.door, p, species);
      const a = w.animals.find((a) => a.id === e.id);
      const crossing = a.p === p && !seen.has(e.stage);
      if (crossing) {
        assert.equal(openBreach(w), p);
        assert.equal(w.guests.length, 0);
        seen.add(e.stage);
      }
      if (crossing || !stages.has(e.stage)) {
        stages.add(e.stage);
        try {
          const loaded = decode(
            JSON.stringify({ world: w, date: "2026-12-30" }),
          ).world;
          assert.deepEqual(loaded, w);
          w = loaded;
        } catch (error) {
          console.error(species, w.time, e, a.action);
          throw error;
        }
      }
    }
    if (w.watch.report) break;
  }
  if (domain === "水生") {
    assert.equal(stages.size, 0);
    assert.equal(w.personnel.wear[p], 12);
    row.status = "水生未穿越陸地";
  } else if (w.watch.report) {
    assert.deepEqual([...seen], ["越界", "引導"]);
    assert.equal(stages.size, 6);
    assert.equal(w.watch.report.cause, "圍欄破裂");
    assert.equal(w.watch.report.cost, 110);
    assert.equal(w.personnel.stock, 3);
    assert.equal(w.open, false);
    row.status = "雙向穿越並結案";
    row.elapsed = w.watch.report.elapsed;
    row.evacuated = w.watch.report.count;
  } else {
    row.status = w.watch.incident ? "未結案" : "未觸發";
    console.error(species, row.status);
  }
}
const counts = {};
for (const { status } of rows) counts[status] = (counts[status] ?? 0) + 1;
console.log(JSON.stringify({ counts, rows }, null, 2));
assert.ok(!counts["未觸發"] && !counts["未結案"]);
