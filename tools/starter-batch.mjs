import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { regions } from "../src/expedition.ts";
import { newPark } from "../src/regions.ts";
import { starterSite } from "../src/starterSite.ts";
import { site } from "../src/lessonSite.ts";
import { begin, progress } from "../src/tutorial.ts";
import { edit, hire, supply, tick } from "../src/world.ts";
import { version, evidence } from "./evidence.mjs";
const rows = [];
for (const [region, name] of regions.entries()) {
  const w = newPark("沙盒", 0, region, 27);
  begin(w);
  w.training.page = 1;
  const blocked = !site(w).tool;
  let count = 0;
  while (!w.animals.length) {
    assert.ok(++count <= 26);
    const spot = starterSite(w);
    assert.ok(spot.tool, spot.label);
    assert.equal(edit(w, spot.p, spot.tool), "");
  }
  const built = w.cash;
  hire(w, true);
  const tray = w.land.findIndex((c) => c.type === "食臺");
  const door = w.land.findIndex((c) => c.type === "工作門");
  const initial = w.land[tray].stock;
  assert.equal(supply(w, tray), "");
  const through = [];
  for (let i = 0; i < 300 && !w.keeper.delivered; i++) {
    tick(w);
    if (w.keeper.p !== through.at(-1)) through.push(w.keeper.p);
  }
  assert.ok(through.includes(door));
  assert.equal(w.keeper.delivered, 1);
  assert.ok(w.land[tray].stock > initial);
  const delivered = w.time;
  w.open = true;
  for (let i = 0; i < 1300; i++) tick(w);
  assert.ok(progress(w)[5] && progress(w)[6]);
  const { views, tickets, sales, cash } = w;
  rows.push({
    name,
    blocked,
    count,
    built,
    through,
    delivered,
    views,
    tickets,
    sales,
    cash,
  });
}
writeFileSync(
  evidence("starter"),
  JSON.stringify({ version, seed: 27, openTicks: 1300, rows }, null, 2) + "\n",
);
console.table(rows);
