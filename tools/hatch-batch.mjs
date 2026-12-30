import { pondPlan } from "../src/pondPlan.ts";
import fs from "node:fs";
import { pending, respondDig, sites } from "../src/dig.ts";
import { explore } from "../src/institute.ts";
import assert from "node:assert/strict";
import { demo, edit, tick } from "../src/world.ts";
import { rigContracts, catalog } from "../src/fauna.ts";
import { recruit } from "../src/vet.ts";
import {
  establish,
  commission,
  extinct,
  nextTask,
  supplies,
} from "../src/institute.ts";
import { fitHatch } from "../src/hatch.ts";
import { clinicPlan } from "../src/clinic.ts";
import { receive } from "../src/transfer.ts";
import { borrow } from "../src/finance.ts";
import { decode } from "../src/archive.ts";
const reload = (world) => {
  const out = decode(JSON.stringify({ world, date: "2026-12-30" })).world;
  assert.deepEqual(out, world);
  return out;
};
const rows = [];
for (const { species, family } of rigContracts.values()) {
  if (!extinct(species)) continue;
  const row = { species, family, domain: catalog[species].domain, results: [] };
  rows.push(row);
  try {
    let w = demo(species, false, true);
    const initial = row.domain === "水生" ? 3 : 2;
    assert.equal(w.animals.length, initial);
    assert.equal(borrow(w, 3600), "");
    if (species === "細吻魚龍") {
      const q = pondPlan(w,1);
      assert.ok(q.next,q.issue);
      row.expanded = q.cells;
      w = reload(q.next);
    }
    if (species === "異齒龍") {
      assert.equal(edit(w, 95, "食臺"), "");
      row.tray = 95;
    }
    assert.equal(establish(w), "");
    assert.equal(recruit(w), "");
    w = clinicPlan(w, 21).world;
    assert.equal(fitHatch(w), "");
    for (let i = 0; i < 16; i++) {
      const task = nextTask(w, species);
      if (!task) break;
      if (task === "培育")
        for (let n = 0; w.vet.clinic.hatch.staff && n < 500; n++) tick(w);
      if (!w.institute.materials) assert.equal(supplies(w), "");
      const map = process.env.MAP && task === "發掘";
      if (map) {
        if (w.institute.materials < 2) assert.equal(supplies(w), "");
        assert.equal(
          explore(
            w,
            species,
            sites.findIndex((r) => r.domain === row.domain),
          ),
          "",
        );
      } else
        assert.equal(commission(w, species, task, false, task === "培育"), "");
      for (let n = 0; n < 500 && w.institute.current.due; n++) {
        tick(w);
        if (map && pending(w)) {
          w = reload(w);
          assert.equal(respondDig(w, "裝備"), "");
        }
        if (n === 30 && task === "培育") w = reload(w);
      }
      row.results.push(w.institute.current.phase);
    }
    assert.equal(w.institute.current.phase, "可安置");
    let reason;
    for (let p = 0; p < w.land.length; p++) {
      if (
        p % 15 < 4 ||
        p % 15 > 10 ||
        p < 79 ||
        !["草地", "池塘"].includes(w.land[p].type) ||
        w.animals.some((a) => a.p === p || a.path[0] === p)
      )
        continue;
      if ((row.domain === "水生") !== (w.land[p].type === "池塘")) continue;
      const msg = receive(w, p);
      if (!msg) {
        row.cell = p;
        break;
      }
      reason ??= msg;
    }
    assert.ok(row.cell, reason);
    w = reload(w);
    assert.equal(w.animals.length, initial + 1);
    const a = w.animals.at(-1);
    assert.equal(a.species, species);
    assert.equal(a.rearedSince, w.time);
    assert.equal(
      w.institute.cases.find((c) => c.species === species).admitted,
      1,
    );
    if (process.env.MAP) {
      row.digs = w.institute.digs;
      assert.ok(row.digs.at(-1).found);
      if (
        process.env.BIRTH &&
        ["基龍", "喙嘴翼龍", "普通魚龍"].includes(species)
      )
        fs.writeFileSync(
          process.env.BIRTH + "/" + species + ".json",
          JSON.stringify(w),
        );
    }
    const positions = new Set([a.p]);
    for (let n = 0; n < 600; n++) {
      tick(w);
      positions.add(a.p);
    }
    assert.ok(positions.size > 1);
    row.visited = positions.size;
    row.health = a.health;
    row.uses = w.institute.incubations;
    reload(w);
  } catch (e) {
    row.error = e.message.slice(0, 120);
    console.error(species, row.error);
    process.exitCode = 1;
  }
}
console.log(JSON.stringify(rows, null, 2));
