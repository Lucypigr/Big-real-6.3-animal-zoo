import assert from "node:assert/strict";
import { demo, tick } from "../src/world.ts";
import { decode } from "../src/archive.ts";
import { enableClimate } from "../src/climate.ts";
import { moult, moultText } from "../src/moult.ts";
const rows = [];
for (const species of ["梅花鹿", "白尾鹿", "印度花鹿", "北極狐"]) {
  const w = demo(species);
  enableClimate(w);
  const original = moult(w.animals[1], 0),
    bands = new Set();
  let copy,
    last = original,
    cast = 0;
  const checkpoints = [];
  for (let t = 1; t <= 7200; t++) {
    tick(w);
    if (t === 1063)
      copy = decode(JSON.stringify({ world: w, date: "2026-12-30" })).world;
    else if (copy) tick(copy);
    const phase = moult(w.animals[1], t);
    bands.add(phase.band);
    if (phase.antler < last.antler) cast++;
    if (t % 600 === 300)
      checkpoints.push([t, moultText(w, w.animals[1]).trim()]);
    last = phase;
  }
  assert.deepEqual(w, copy);
  assert.deepEqual(original, last);
  assert.equal(cast, species === "北極狐" ? 0 : 1);
  assert.equal(bands.size, species === "印度花鹿" ? 1 : 9);
  rows.push({
    species,
    cast,
    stages: bands.size,
    checkpoints,
    finalHealth: w.animals.map((a) => a.health),
    cash: w.cash,
  });
}
console.log(JSON.stringify(rows, null, 2));
