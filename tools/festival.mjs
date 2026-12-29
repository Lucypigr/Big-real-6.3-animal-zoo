// Congestion fixture built by spending actual gate receipts on the outer ring.
// Do not distribute it as a recommended husbandry layout.
import assert from "node:assert/strict";
import { edit, tick } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import maps from "../src/estate.json" with { type: "json" };
import { invite } from "../src/openDay.ts";
import fs from "node:fs";
const copy = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
let w = copy(maps[0]);
w.pricing.fee = 35;
w.parties = true;
function day() {
  assert.equal(invite(w, 200), "");
  for (let i = 0; i < 600; i++) tick(w);
  w = copy(w);
}
for (let i = 0; i < 5 && w.cash < 7500; i++) day();
console.log("earned", w.cash, w.time);
for (const edge of [14, 0]) {
  for (
    let p = edge === 14 ? 8 : 5;
    p >= 0 && p <= 14;
    p += edge === 14 ? 1 : -1
  )
    assert.equal(edit(w, p, "步道"), "");
  for (let z = 1; z < 14; z++)
    assert.equal(edit(w, 15 * z + edge, z % 3 === 1 ? "步道" : "觀景臺"), "");
}
if (!process.env.SINGLE) {
  for (const spots of [
    [57, 56, 55],
    [92, 93, 94],
    [146, 145, 147],
    [182, 183, 184],
    [190, 191, 192],
  ]) {
    assert.ok(spots.some((p) => !edit(w, p, "食臺")));
  }
}
const residents = [...w.animals];
for (let loop = 0; loop < 2; loop++)
  for (const a of residents) {
    if (w.animals.length >= 20) break;
    if (
      !process.env.SINGLE &&
      !process.env.DENSE &&
      ["錦鯉", "虹鱒", "北極紅點鮭"].includes(a.species) &&
      w.animals.filter((b) => b.species === a.species).length >= 2
    )
      continue;
    if (w.cash < 900) day();
    const left = a.p % 15 < 7;
    const row = Math.floor((Math.floor(a.p / 15) - 1) / 3) * 3 + 2;
    const spots = Array.from(
      { length: 8 },
      (_, j) => 15 * (row + Math.floor(j / 4)) + (left ? 2 : 9) + (j % 4),
    );
    spots.some((p) => !edit(w, p, a.species));
  }
w = copy(w);
const start = w.time,
  animals = w.animals.length,
  times = [],
  tickets = w.tickets;
let peak = 0;
for (let i = 0; i < 1800; i++) {
  if (i % 600 === 0) assert.equal(invite(w, 200), "");
  if (!process.env.SINGLE && i % 50 === 0)
    for (const [p, c] of w.land.entries())
      if (c.type === "食臺" && c.stock < 4)
        assert.equal(edit(w, p, "補料"), "");
  const t = performance.now();
  tick(w);
  times.push(performance.now() - t);
  if (w.guests.length > peak) {
    peak = w.guests.length;
    if (process.env.OUT && peak >= 100)
      fs.writeFileSync(process.env.OUT, JSON.stringify(copy(w)));
  }
  if (i % 150 === 149) w = copy(w);
}
console.log(
  w.animals
    .filter((a) => a.health < 99)
    .map((a) => [a.species, a.id, a.p, Math.floor(a.health), a.action]),
);
const weakest = Math.min(...w.animals.map((a) => a.health));
w.open = false;
for (let i = 0; i < 2400 && w.guests.length; i++) tick(w);
console.log(
  JSON.stringify({
    start,
    animals,
    peak,
    weakest,
    admitted: (w.tickets - tickets) / 35,
    p95: times.sort((a, b) => a - b)[1710],
    exit: w.time - start - 1800,
    remaining: w.guests.length,
  }),
);
assert.equal(copy(w).guests.length, 0);
