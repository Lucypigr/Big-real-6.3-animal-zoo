import { planDeck } from "../src/canopyDeck.ts";
// Run the same park with different upkeep policies. Do not give the keeper
// a free repair or trigger the climb directly.
import { demo, tick } from "../src/world.ts";
import { primates } from "../src/primates.ts";
import { decode } from "../src/archive.ts";
import { changeCanopy, remaining } from "../src/climbingFrame.ts";
import { evidence } from "./evidence.mjs";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const rows = [];
for (const name of primates)
  for (const [upkeep, view] of [
    [false, false],
    [true, false],
    [true, true],
  ]) {
    let world = demo(name);
    const p = Number(Object.keys(world.canopy.sites)[0]);
    const offer = view ? planDeck(world, p) : undefined;
    if (view) {
      assert.ok(offer.next);
      world = offer.next;
    }
    let observed = 0;
    const visits = {},
      starts = {},
      ends = {};
    let low = 100,
      firstService = 0,
      restores = 0,
      next = 0;
    for (let i = 0; i < 18000; i++) {
      const s = world.canopy.sites[p];
      if (upkeep && !remaining(s) && !changeCanopy(world, p, "維護")) {
        firstService ||= world.time;
      }
      const count = view ? (world.land[offer.deck].sightings ?? 0) : 0;
      tick(world);
      if (
        view &&
        world.land[offer.deck].sightings > count &&
        ["攀上樹架", "高臺觀望", "攀下樹架"].includes(
          world.land[offer.deck].lastView.action,
        )
      )
        observed++;
      let occupied = 0;
      for (const a of world.animals) {
        low = Math.min(low, a.health);
        const c = a.climb;
        if (c) {
          occupied++;
          assert.equal(a.p, p);
          assert.ok(a.t === 0 && a.path.length === 0);
          if (!c.elapsed) {
            assert.ok(!starts[a.id]);
            starts[a.id] = world.time;
          }
          if (
            a.journal?.at(-1)?.kind === "登上樹架" &&
            a.journal.at(-1).at === world.time
          ) {
            assert.equal(a.action, "高臺觀望");
            visits[a.id] = (visits[a.id] ?? 0) + 1;
          }
        }
        if (a.landed === world.time) {
          assert.ok(starts[a.id]);
          delete starts[a.id];
          ends[a.id] = (ends[a.id] ?? 0) + 1;
        }
      }
      assert.ok(occupied <= 1);
      if (world.time % 300 === 0 || (occupied && world.time > next)) {
        const loaded = decode(
          JSON.stringify({ world, date: "2026-12-30" }),
        ).world;
        assert.deepEqual(loaded, world);
        world = loaded;
        next = world.time + 83;
        restores++;
      }
    }
    const { canopy, guests, time, cash, spent, tickets, sales } = world;
    assert.equal(cash, 6000 - spent + tickets + sales);
    assert.equal(
      canopy.sites[p].uses,
      Object.values(ends).reduce((sum, v) => sum + v, 0),
    );
    assert.ok(
      upkeep
        ? canopy.repairs > 0 && canopy.sites[p].uses > 12
        : canopy.sites[p].uses === 12,
    );
    assert.equal(Object.keys(visits).length, 2);
    if (view)
      assert.ok(observed > 0 && observed <= world.land[offer.deck].sightings);
    rows.push({
      name,
      upkeep,
      view,
      deck: offer?.deck,
      setup: offer?.cost,
      sightings: view ? world.land[offer.deck].sightings : undefined,
      observed,
      time,
      visits,
      ends,
      repairs: canopy.repairs,
      firstService,
      low,
      restores,
      cash,
      spent,
      tickets,
      sales,
      guests: guests.length,
    });
    console.log(name, upkeep, canopy.sites[p].uses, low, cash);
  }
writeFileSync(evidence("climb-study"), JSON.stringify(rows, null, 2) + "\n");
