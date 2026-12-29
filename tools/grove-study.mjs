// Compare one- and two-sided access, using the same paid layout and public
// transaction paths. The no-upkeep run intentionally exhausts the hardware.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { fresh, tick } from "../src/world.ts";
import { primates } from "../src/primates.ts";
import { decode } from "../src/archive.ts";
import { grove } from "../src/grove.ts";
import { bridgeRemaining, changeBridge } from "../src/treetop.ts";
import { remaining, changeCanopy } from "../src/climbingFrame.ts";
import { evidence } from "./evidence.mjs";
const results = [];
for (const species of primates)
  for (const strategy of ["停用棧道", "不維護", "到期維護"]) {
    const plan = grove(fresh(), species);
    let w = plan.world;
    if (strategy === "停用棧道")
      for (const l of w.treetop.lines)
        assert.equal(changeBridge(w, l.from, l.to, "停用"), "");
    w.open = true;
    let low = 100,
      minimum = w.cash,
      seen = 0,
      reloads = 0,
      crossings = 0,
      paid = 0;
    const directions = {};
    for (let i = 0; i < 18000; i++) {
      if (strategy === "到期維護") {
        for (const [k, s] of Object.entries(w.canopy.sites))
          if (!remaining(s) && !changeCanopy(w, +k, "維護")) paid += 25;
        for (const l of w.treetop.lines)
          if (!bridgeRemaining(l) && !changeBridge(w, l.from, l.to, "維護"))
            paid += 30;
      }
      const before = w.land.map((c) => c.sightings ?? 0);
      const moving = w.animals.map((a) =>
        a.climb?.cross?.to !== undefined ? a.p : undefined,
      );
      tick(w);
      minimum = Math.min(minimum, w.cash);
      for (let j = 0; j < w.animals.length; j++) {
        const a = w.animals[j];
        low = Math.min(low, a.health);
        if (moving[j] !== undefined && !a.climb?.cross) {
          assert.equal(a.journal.at(-1).kind, "跨架抵達");
          const k = moving[j] + "→" + a.p;
          directions[k] = (directions[k] ?? 0) + 1;
          crossings++;
        }
      }
      for (const [p, c] of w.land.entries())
        if (c.sightings > before[p] && c.lastView?.action === "穿越樹冠")
          seen++;
      if (
        w.time % 300 === 0 ||
        w.animals.some((a) => a.climb?.cross?.ticks === 24)
      ) {
        const reloaded = decode(
          JSON.stringify({ world: w, date: "2026-12-30" }),
        ).world;
        assert.deepEqual(w, reloaded);
        w = reloaded;
        reloads++;
      }
    }
    const { time, views, tickets, sales, cash, spent, treetop, canopy } = w;
    assert.equal(cash, 6000 + tickets + sales - spent);
    assert.equal(
      crossings,
      treetop.lines.reduce((n, l) => n + l.uses, 0),
    );
    assert.equal(paid, canopy.repairs * 25 + treetop.repairs * 30);
    if (strategy === "停用棧道") {
      assert.equal(crossings, 0);
      assert.equal(seen, 0);
    } else {
      assert.ok(treetop.lines.every((l) => l.uses > 0));
      assert.ok(seen > 0);
    }
    results.push({
      species,
      strategy,
      time,
      cost: plan.cost,
      low,
      minimum,
      cash,
      views,
      tickets,
      sales,
      spent,
      paid,
      reloads,
      crossings,
      directions,
      seen,
      canopy,
      treetop,
    });
    console.log(species, strategy, low, minimum, cash, crossings, seen);
  }
writeFileSync(evidence("grove"), JSON.stringify(results, null, 2) + "\n");
