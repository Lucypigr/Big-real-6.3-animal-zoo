import { isCetacean } from "../src/cetaceans.ts";
import { pondPlan } from "../src/pondPlan.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
import { demo, tick, catalog, edit } from "../src/world.ts";
import { begin } from "../src/family.ts";
import { mammalCare, hasMeal, nursingStatus, nurse } from "../src/nursing.ts";
import { decode } from "../src/archive.ts";
import { evidence } from "./evidence.mjs";

const rows = [];
// Start one tick before a real successful transfer. Vary only the disqualifying
// condition, and check both the visible explanation and the authoritative state.
function exceptions(saved,id) {
  const cases = [
    [/未開啟/, w => delete w.nursing],
    [/健康不足/, (_,d) => d.health=89],
    [/口渴/, (_,d) => d.thirst=40],
    [/體力不足/, (_,d) => d.energy=19],
    [/需要進食/, (_,d) => d.hunger=42],
    [/吃飽/, (_,d,c) => c.hunger=14.99],
    [/下一餐/, (_,d) => d.journal=[]],
  ];
  if (isCetacean(saved.animals[0].species)) {
    cases.push([/母豚需先換氣/, (_,d)=>d.lastAir=0]);
    cases.push([/幼豚需先換氣/, (_,d,c)=>c.lastAir=0]);
  }
  for(const [reason,change] of cases){
    const w=structuredClone(saved);
    const index=new Map(w.animals.map(a=>[a.id,a]));
    const d=w.animals[0], c=index.get(id);
    change(w,d,c);
    w.time++;
    assert.match(nursingStatus(w,d,c),reason,d.species);
    const before=structuredClone([d,c]);
    nurse(w,index);
    assert.deepEqual([d,c],before,d.species+" "+reason);
  }
  return cases.length;
}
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
    const blocked=exceptions(saved,child.id);
    const replay = reload(saved);
    tick(replay);
    assert.deepEqual(replay, w);
    const after=reload(w);
    nurse(after,new Map(after.animals.map(a=>[a.id,a])));
    assert.deepEqual(after,w,species+" 重載同一秒不得再次哺乳");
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
      pending, status, blocked,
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
