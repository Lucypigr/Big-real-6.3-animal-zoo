import { decode } from "../src/archive.ts";
import { edit, tick } from "../src/world.ts";
import { layLine, operate, maintain } from "../src/transport.ts";
import { startWatch, alarm } from "../src/safety.ts";
import { enableClimate } from "../src/climate.ts";
import { recruit } from "../src/vet.ts";
import { openLedger, statement } from "../src/finance.ts";
import { found, visit } from "../src/federation.ts";
import maps from "../src/estate.json" with { type: "json" };
import assert from "node:assert/strict";
const copy = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
for (const map of maps) {
  let w = copy(map);
  const from = map.time;
  w.parties = true;
  openLedger(w);
  enableClimate(w);
  assert.equal(edit(w, 8, "驛站"), "");
  assert.equal(layLine(w, 22, 187), "");
  assert.equal(operate(w), "");
  assert.equal(recruit(w), "");
  assert.equal(startWatch(w), "");
  let reopened = 0,
    loads = 0,
    peak = w.guests.length;
  for (let i = 0; i < 9000; i++) {
    tick(w);
    if (w.transport.line.mode === "待修" && w.cash > 100) {
      assert.equal(maintain(w), "");
      if (w.transport.line.mode !== "行駛" && w.transport.line.mode !== "停靠")
        operate(w);
    }
    if (
      i > 1200 &&
      !w.watch.drills &&
      !w.watch.incident &&
      w.guests.some((g) => g.outing?.rest)
    )
      alarm(w);
    if (!w.open && !w.watch.incident) {
      w.open = true;
      reopened++;
      operate(w);
    }
    if (i % 61 === 0) {
      w = copy(w);
      loads++;
    }
    peak = Math.max(peak, w.guests.length);
    assert.equal(statement(w).closing, w.cash);
  }
  assert.equal(w.time - from, 9000);
  assert.ok(w.transport.completed > 0 && w.land[8].rested > 0 && reopened > 0);
  if (w.cash >= 1200) {
    assert.equal(found(w, 6), "");
    const satellite = visit(copy(w), 1);
    tick(satellite);
    const returned = copy(visit(satellite, 0));
    assert.equal(returned.peers[0].time, 1);
    assert.deepEqual({ ...returned, peers: [] }, { ...copy(w), peers: [] });
  }
  console.log({
    start: from,
    loads,
    peak,
    reopened,
    served: w.land[8].rested,
    rides: w.transport.completed,
    cash: w.cash,
    vet: w.vet.checks,
    views: w.views,
  });
}
