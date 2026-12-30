import {chromium} from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import {demo,tick} from "../src/world.ts";
import {begin} from "../src/family.ts";
import {recruit} from "../src/vet.ts";
const dir=process.env.OUT;
fs.mkdirSync(dir,{recursive:true});
const w=demo("平原斑馬");
w.nursing=true;
assert.equal(begin(w,1,2),"");
while(w.time<2000&&!w.animals.some(a=>a.parents))tick(w);
const calf=w.animals.find(a=>a.parents);
assert.ok(calf);
assert.equal(recruit(w),"");
w.vet.auto=false;
const b=await chromium.launch({executablePath:"/usr/bin/chromium",args:["--no-sandbox","--enable-unsafe-swiftshader"]});
try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  p.setDefaultTimeout(90000);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("dialog",d=>d.accept());
  const tap=async(...steps)=>{
    for(const name of steps){
      console.log(String(name));
      await p.getByRole("button",{name,exact:typeof name==="string"}).tap();
    }
  };
  await p.addInitScript(world=>localStorage.setItem("biosphere.1.乙",JSON.stringify({world,date:"2026-12-30"})),w);
  await p.goto(process.env.URL+"/?lab&gl2");
  await p.waitForFunction(()=>window.lab?.frames.length>2);
  await tap("暫停","更多","存檔","載入乙");
  const panel=()=>tap("動物","繁育與家譜","母幼巡查",/平原斑馬 幼體 #/);
  await panel();
  await tap("母幼一起預約巡診");
  const booked=await p.evaluate(()=>lab.world());
  assert.deepEqual(booked.vet.orders,[calf.id,1]);
  // Run the actual simulation offline between the two player interactions.
  while(booked.time-w.time<6000&&booked.vet.history.length<2)tick(booked);
  assert.deepEqual(booked.vet.history.map(r=>r.id),[calf.id,1]);
  await p.evaluate(world=>localStorage.setItem("biosphere.1.甲",JSON.stringify({world,date:"2026-12-30"})),booked);
  await tap("更多","存檔","載入甲");
  await panel();
  const text=await p.locator("section").innerText();
  assert.match(text,/母獸 · 上次 健檢正常/);
  assert.match(text,/幼體 · 上次 健檢正常/);
  await p.screenshot({path:dir+"/result.jpg"});
  assert.deepEqual(errors,[]);
  console.log("PASS",booked.time-w.time);
}finally{await b.close()}
