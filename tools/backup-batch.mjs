import assert from "node:assert/strict";
import { demo,tick,catalog } from "../src/world.ts";
import { assign } from "../src/workzones.ts";
import { recruit,recruitPartner,inspectFence,toggleBackup,reserved } from "../src/personnel.ts";
import {decode} from "../src/archive.ts";
const rows=[];
for(const species of Object.keys(catalog)){
  const w=demo(species);
  while (w.cash<180 && w.time<3000) tick(w);
  assert.equal(recruit(w),"",species);
  assert.equal(recruitPartner(w),"",species);
  assert.equal(inspectFence(w,65),"",species);
  assert.equal(assign(w,"維護員",[[65,65]]),"",species);
  assert.equal(assign(w,"維護乙",[[50,50]]),"",species);
  const team=w.personnel, b=team.partner, start=w.time;
  team.shift="停班";
  assert.equal(toggleBackup(w,true),"");
  for(let t=0;t<1600&&!b.covering;t++) tick(w);
  assert.equal(b.staff.job,65,species+" "+b.status);
  assert.equal(b.covering,true);
  assert.equal(team.hours,0);
  assert.equal(reserved(team),1);
  const sent=w.time;
  team.shift="全天";
  const copy=decode(JSON.stringify({world:w,date:"2026-12-30"})).world;
  for(let t=0;t<500&&!b.covered;t++){
    tick(w); tick(copy);
    assert.notEqual(team.staff.job,65);
  }
  assert.deepEqual(w,copy);
  assert.equal(b.covered,1,species);
  assert.equal(team.stock+b.repairs+team.repairs,3);
  assert.equal(team.wear[65],undefined);
  rows.push({species,start,sent,done:w.time,stock:team.stock,repairs:b.repairs,paid:b.paid});
}
console.log(JSON.stringify(rows,null,2));
