import {test} from "node:test";
import assert from "node:assert/strict";
import {fresh,demo,edit} from "../src/world.ts";
import {site} from "../src/lessonSite.ts";
import {begin,progress} from "../src/tutorial.ts";
import {expand,remainingDens,foxDens} from "../src/blueprint.ts";
test("從空地逐格定位，照價施工後續建只付缺額，預覽不修改世界",()=>{
 const w=fresh();begin(w);w.training!.page=1;
 const first=structuredClone(w);
 const lot=site(w);
 assert.deepEqual(first,w);
 assert.equal(lot.tool,"茶屋");assert.equal(edit(w,lot.p,lot.tool!),"");
 assert.equal(progress(w)[1],false);
 const route=remainingDens(w);assert.ok(route[0].cost<foxDens[0].cost);
 const result=expand(w,0,false,route);
 assert.ok(result.world,result.error);
 assert.equal(result.world.cash,first.cash-foxDens[0].cost);
 assert.equal(result.world.animals.length,4);
 assert.ok(progress(result.world)[1]);
});
test("逐格教學入口能連通兩站及引進首隻動物，補料後才完成第四課",()=>{
 const w=fresh();begin(w);
 for(const page of [1,2,3]){
  w.training!.page=page;
  for(let i=0;i<100&&!progress(w)[page];i++){
    const choice=site(w);
    assert.ok(choice.tool,choice.label);
    assert.equal(edit(w,choice.p,choice.tool),"");
  }
  assert.ok(progress(w)[page]);
 }
 assert.equal(w.animals.length,1);
});
test("已有設施時拒絕覆蓋，補料優先存量不足的食臺，十課均能定位",()=>{
 const w=fresh();begin(w);w.training!.page=1;
 assert.equal(edit(w,6,"林木"),"");
 assert.equal(site(w).tool,undefined);
 assert.ok(expand(w,0,false,remainingDens(w)).error);
 const park=demo("赤狐");begin(park);
 for(let i=0;i<10;i++){
  park.training!.page=i;
  const before=structuredClone(park);
  const spot=site(park);
  assert.ok(park.land[spot.p]&&spot.label);assert.deepEqual(park,before);
 }
 park.training!.page=3;
 const trays=park.land.flatMap((c,i)=>c.type==="食臺"?[i]:[]);
 park.land[trays.at(-1)!].stock=0;
 assert.equal(site(park).p,trays.at(-1));
});
