// Each pair is born in its demo habitat. Exercise the same orders and
// dispatch code as the panel, including a reload before the first visit.
import assert from "node:assert/strict";
import fs from "node:fs";
import {demo,tick,edit,catalog} from "../src/world.ts";
import {isCetacean} from "../src/cetaceans.ts";
import {pondPlan} from "../src/pondPlan.ts";
import {mammalCare} from "../src/nursing.ts";
import {pairVisit,visitNote} from "../src/pairVisit.ts";
import {begin} from "../src/family.ts";
import {recruit} from "../src/vet.ts";
import {decode} from "../src/archive.ts";
import {evidence} from "./evidence.mjs";
const rows=[];
for(const species of Object.keys(catalog).filter(mammalCare)){
  const start=demo(species);
  let w=isCetacean(species)?pondPlan(start,1).next:start;
  if(isCetacean(species))assert.equal(edit(w,124,"食臺"),"");
  w.nursing=true;
  assert.equal(begin(w,1,2),"");
  while(w.time<9000&&!w.animals.some(a=>a.parents))tick(w);
  const child=w.animals.find(a=>a.parents);
  assert.ok(child,species);
  assert.equal(recruit(w),"",species);
  w.vet.auto=false;
  const at=w.time;
  const message=pairVisit(w,child.id);
  if(!message.includes("新增")){
    assert.deepEqual(w.vet.orders,[]);
    rows.push({species,at,message});
    continue;
  }
  const ids=[child.id,child.parents.dam];
  assert.deepEqual(w.vet.orders,ids);
  assert.match(pairVisit(w,child.id),/皆已安排/);
  w=decode(JSON.stringify({world:w,date:"2026-12-30"})).world;
  assert.deepEqual(w.vet.orders,ids);
  while(w.time-at<6000&&w.vet.history.length<2)tick(w);
  const visits=w.vet.history.map(r=>({id:r.id,wait:r.at-at,outcome:r.outcome}));
  const pending=ids.filter(id=>!visits.some(r=>r.id===id));
  for(const id of pending)assert.ok(w.vet.orders.includes(id)||w.vet.target===id);
  assert.equal(new Set(visits.map(r=>r.id)).size,visits.length);
  assert.deepEqual(visits.map(r=>r.id).sort((a,b)=>a-b),[...ids].sort((a,b)=>a-b),species);
  assert.ok(visits.every(r=>r.outcome==="正常"||r.outcome==="已治療"),species);
  rows.push({species,at,visits,pending:pending.map(id=>[id,visitNote(w,id)]),status:w.vet.status});
}
fs.writeFileSync(evidence("pair-visits"),JSON.stringify(rows,null,2)+"\n");
console.log(rows.length,rows.filter(r=>r.visits?.length===2).length);
assert.ok(rows.every(r=>r.visits?.length===2),"有母幼未完診，請核對候診或動線");
