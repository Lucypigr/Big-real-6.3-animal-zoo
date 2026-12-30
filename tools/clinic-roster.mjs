import { borrow } from "../src/finance.ts";
import assert from "node:assert/strict";
import { catalog } from "../src/fauna.ts";
import { demo, tick, hire } from "../src/world.ts";
import { recruit, request } from "../src/vet.ts";
import { clinicPlan, pharmacyPlan, requestPack, reservePack } from "../src/clinic.ts";
import { decode } from "../src/archive.ts";

const failures=[];
const roster=Object.keys(catalog);
assert.ok(roster.length);
for(const species of roster){
  try {
    const base=demo(species);
    hire(base,false);
    base.open=false;
    if(base.cash<900) assert.equal(borrow(base,3600),"");
    assert.equal(recruit(base),"");
    base.vet.auto=false;
    const site=clinicPlan(base,21);
    assert.ok(site.world,site.error);
    const lot=pharmacyPlan(site.world,20);
    assert.ok(lot.world,lot.error);
    const w=lot.world;
    for(let n=0;n<3;n++) assert.equal(reservePack(w),"");
    assert.equal(requestPack(w),"");
    const a=w.animals[0];
    assert.equal(a.species,species);
    a.health=52;
    assert.equal(request(w,a.id),"");
    while(w.time<1800&&!w.vet.treatments)tick(w);
    const saved=decode(JSON.stringify({world:w,date:"2026-12-30"})).world;
    assert.equal(saved.vet.treatments,1,saved.vet.status);
    assert.equal(saved.vet.stock,4);
    assert.equal(saved.vet.clinic.pharmacy.reserve,6);
    assert.ok(saved.animals.find(b=>b.id===a.id).health>52);
  } catch(e) {failures.push([species,e.message]);}
}
console.log({tested:roster.length,failed:failures.length,failures:failures.slice(0,6)});
if(failures.length)process.exitCode=1;
