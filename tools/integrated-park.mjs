import { buildCable, switchCable, maintainCable } from "../src/cable.ts";
import { drill, protect, weatherHold } from "../src/hazards.ts";
import { establish } from "../src/institute.ts";
import { install, train, launch, discovered } from "../src/research.ts";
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
  assert.equal(layLine(w, 22, 97), "");
  assert.equal(operate(w), "");
  assert.equal(recruit(w), "");
  assert.equal(startWatch(w), "");
  let reopened = 0,
    loads = 0,
    peak = w.guests.length;
  for (let i = 0; i < 9000; i++) {
    if (!w.cable && w.cash > 1000) {
      assert.equal(buildCable(w, 97, 187), "");
      assert.equal(switchCable(w), "");
    }
    if (w.cable && !w.institute && w.cash > 1000) {
      assert.equal(establish(w), "");
      assert.equal(install(w), "");
      assert.equal(train(w, "技術研究員"), "");
      assert.equal(launch(w, "設施"), "");
    }
    if (i === 4300) drill(w);
    if (i === 4420) protect(w);
    tick(w);
    if (
      w.cable &&
      w.open &&
      !w.watch?.incident &&
      !weatherHold(w) &&
      w.cash > 100
    ) {
      const l = w.cable.line;
      if (l.mode === "待修") assert.equal(maintainCable(w), "");
      if (["停駛", "風停", "欠費"].includes(l.mode)) switchCable(w);
      if (w.transport.line.mode === "停駛") operate(w);
    }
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
  assert.equal(w.hazards?.completed, 1);
  assert.ok(w.hazards.last.protected);
  assert.ok(
    w.cable?.completed > 0 && discovered(w, "設施"),
    JSON.stringify([w.cable?.completed, w.cash, w.research?.completed]),
  );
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
    cable: w.cable.completed,
    served: w.land[8].rested,
    rides: w.transport.completed,
    cash: w.cash,
    vet: w.vet.checks,
    views: w.views,
  });
}
