import { gatePlan, blockedSites, detourPlan } from "../src/accessPlan.ts";
import { tick, links, receivingEdges, setCircuit } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const data = fs.readFileSync(process.argv[2]);
const copy = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
const runs = [];
for (const mode of ["不改建", "只改門", "先租車再檢查", "巡迴加卸貨通道"]) {
  let w = copy(JSON.parse(data));
  const before = w.cash;
  if (mode === "先租車再檢查" || mode === "巡迴加卸貨通道")
    assert.equal(setCircuit(w, true), "");
  const plan = mode === "巡迴加卸貨通道" ? detourPlan(w) : gatePlan(w);
  if (mode !== "不改建") w = copy(plan.draft);
  const food = w.land.flatMap((c, p) => (c.type === "食臺" ? [p] : []));
  const row = {
    mode,
    paid: before - w.cash,
    gates: mode === "不改建" ? [] : plan.changes,
    blocked: blockedSites(w),
    minStock: {},
    minHealth: 100,
    steps: 0,
    decks: 0,
    samples: [],
  };
  for (let i = 1; i <= 9000; i++) {
    const { p, work, job, delivered } = w.keeper;
    tick(w);
    const k = w.keeper;
    if (p !== k.p) {
      assert.ok(links(w, p).includes(k.p));
      row.steps++;
      if (w.land[k.p].type === "觀景臺") row.decks++;
    }
    if (k.delivered !== delivered)
      assert.ok(receivingEdges(w, job).includes(k.p) && work === 9);
    for (const f of food)
      row.minStock[f] = Math.min(row.minStock[f] ?? Infinity, w.land[f].stock);
    row.minHealth = Math.min(row.minHealth, ...w.animals.map((a) => a.health));
    if (i % 300 === 0) w = copy(w);
    if (i % 900 === 0)
      row.samples.push({
        tick: w.time,
        cash: w.cash,
        animals: w.animals.length,
        zero: w.animals.filter((a) => a.health === 0).length,
        delivered: k.delivered,
        cart: k.cart?.drops,
      });
  }
  console.log(mode, row.paid, row.blocked, row.minHealth, row.samples.at(-1));
  runs.push(row);
}
fs.writeFileSync(
  process.argv[3],
  JSON.stringify(
    { fixture: createHash("sha256").update(data).digest("hex"), runs },
    null,
    2,
  ) + "\n",
);
