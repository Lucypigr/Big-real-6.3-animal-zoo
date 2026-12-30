import assert from "node:assert/strict";
import { catalog, demo, tick } from "../src/world.ts";
import { request, recruit } from "../src/vet.ts";
import { borrow, rollLedger } from "../src/finance.ts";
import {
  lifespan,
  toggleLife,
  windowTicks,
  quietRemaining,
} from "../src/lifetime.ts";
import { decode } from "../src/archive.ts";

const failures = [],
  counts = {};
const reload = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
for (const species of Object.keys(catalog)) {
  try {
    const w = demo(species);
    w.open = false;
    const a = w.animals[0],
      end = lifespan(a);
    assert.ok(Number.isFinite(end));
    // Some demonstration parks already opened a ledger when building climbing frames.
    // Advance every ledger boundary crossed by the synthetic age fixture.
    if (w.finance)
      for (w.time = 600; w.time < end - windowTicks; w.time += 600)
        rollLedger(w);
    w.time = end - windowTicks;
    if (w.cash < 500) assert.equal(borrow(w, 3600), "");
    toggleLife(w);
    w.life.quiet = true;
    assert.equal(recruit(w), "");
    w.vet.auto = false;
    assert.equal(request(w, a.id), "");
    while (w.time < end && !a.farewellAt) tick(w);
    assert.ok(a.farewellAt, w.vet.status);
    const loaded = reload(w);
    assert.equal(quietRemaining(loaded, loaded.animals[0]), 600);
    while (loaded.time < end) tick(loaded);
    const record = reload(loaded).life.records.find(
      (r) => r.animal.id === a.id,
    );
    assert.equal(record.at, end);
    assert.equal(record.reason, "高齡");
    assert.equal(record.animal.farewellAt, a.farewellAt);
    const group = catalog[species].domain;
    counts[group] = (counts[group] ?? 0) + 1;
  } catch (e) {
    failures.push([species, e.message]);
  }
}
console.log({ counts, failures });
if (failures.length) process.exitCode = 1;
