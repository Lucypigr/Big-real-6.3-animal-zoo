import { isCetacean } from "../src/cetaceans.ts";
import { pondPlan } from "../src/pondPlan.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
import { demo, tick, catalog, edit } from "../src/world.ts";
import { begin } from "../src/family.ts";
import { mammalCare, hasMeal, nursingStatus } from "../src/nursing.ts";
import { decode } from "../src/archive.ts";
import { evidence } from "./evidence.mjs";

const rows = [];
const reload = (world) =>
  decode(JSON.stringify({ world, date: "2026-12-30" })).world;
for (const species of Object.keys(catalog).filter(mammalCare)) {
  const base = demo(species);
  const w = isCetacean(species) ? pondPlan(base,1).next : base;
  assert.ok(w,species);
  if (isCetacean(species)) assert.equal(edit(w,124,"食臺"),"");
  w.nursing = true;
  assert.equal(begin(w, 1, 2), "");
  const dam = w.animals[0];
  let saved;
  while (w.time < 9000) {
    const child = w.animals.find((a) => a.parents);
    if (child?.contact?.peer === dam.id && w.time - child.contact.since === 8)
      saved = structuredClone(w);
    tick(w);
    const event = child?.journal?.at(-1);
    if (event?.kind !== "接受哺乳" || event.at !== w.time) continue;
    assert.equal(saved.time, w.time - 1);
    assert.ok(hasMeal(saved.animals[0]));
    const status=nursingStatus(w,dam,child);
    assert.match(status,/本次已哺乳/,species);
    const pending=nursingStatus(saved,saved.animals[0],saved.animals.find(a=>a.id===child.id));
    const replay = reload(saved);
    tick(replay);
    assert.deepEqual(replay, w);
    delete saved.nursing;
    tick(saved);
    const prior = saved.animals.find((a) => a.id === child.id);
    assert.equal(prior.hunger - child.hunger, 15);
    assert.equal(dam.hunger, saved.animals[0].hunger + 15);
    assert.deepEqual(w.land, saved.land);
    assert.equal(event.value, dam.id);
    assert.equal(dam.journal.at(-1).value, child.id);
    assert.equal(dam.journal.at(-1).kind, "哺乳給");
    assert.equal(hasMeal(dam), false);
    assert.deepEqual(reload(w), w);
    rows.push({
      species,
      pending, status,
      at: w.time,
      dam: dam.id,
      child: child.id,
      meal: dam.journal.filter((e) => e.kind === "進食").at(-1).at,
      childHunger: [prior.hunger, child.hunger],
      motherHunger: [saved.animals[0].hunger, dam.hunger],
    });
    break;
  }
  assert.equal(rows.at(-1)?.species, species, species);
}
console.log(rows.length, Math.max(...rows.map((r) => r.at)));
fs.writeFileSync(evidence("nursing"), JSON.stringify(rows, null, 2) + "\n");
