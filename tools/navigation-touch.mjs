import {chromium} from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import {links,mainTabs,shelves} from "../src/navigation.ts";
const out=process.env.OUT||"/tmp/ui154";
fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:"/usr/bin/chromium",args:["--no-sandbox","--enable-unsafe-swiftshader"]});
const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
const errors=[];
p.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
p.on("dialog",d=>d.accept());
p.setDefaultTimeout(45000);
const tap=async(name)=>{console.log(name);await p.getByRole("button",{name,exact:true}).tap()};
const shot=name=>p.screenshot({path:out+"/"+name+".jpg"});
const report={};
async function check(key){
 const info=await p.evaluate(()=>{
  const s=document.querySelector("section"),d=document.querySelector("#drawer");
  const labels=Array.from(s.querySelectorAll("button")).filter(b=>b.getClientRects().length).map(b=>b.getAttribute("aria-label")||b.textContent);
  const r=d.getBoundingClientRect(),a=document.querySelector("aside").getBoundingClientRect(),f=document.querySelector("footer").getBoundingClientRect();
  return {heading:document.querySelector("#heading").textContent,labels,
   overflow:s.scrollWidth-s.clientWidth,overlap:r.right>a.left+1||r.bottom>f.top||r.top<0};
 });
 report[key]=info;fs.writeFileSync(out+"/inventory.json",JSON.stringify(report,null,2));
 if(info.overflow>1||info.overlap)console.log("LAYOUT",key,info.overflow,info.overlap);
}
try{
await p.goto(process.env.URL+"/?lab&gl2");
await p.waitForFunction(()=>window.lab?.frames.length>2,null,{timeout:90000});
await tap("暫停");
for(const [width,height] of [[844,390],[390,844]]){
 await p.setViewportSize({width,height});
 await shot(width+"main");
 for(const name of mainTabs){
  await tap(name);await check(width+name);await shot(width+name);
  for(const label of links[name]){
    if(label==="自然導覽"||width===390&&!["餵食與治療","員工與後勤","引進動物","畫質與音效","示範園區","道路與圍欄","圖鑑與研究"].includes(label))continue;
    await tap(label);await check(width+label);
    if(["引進動物","員工與後勤","道路與圍欄","存檔","畫質與音效"].includes(label))await shot(width+label);
    await tap("上一層");
    assert.equal(await p.locator("#heading").textContent(),name);
  }
  await tap("關閉面板");
 }
}
assert.deepEqual(errors,[]);
assert.ok(Object.values(report).every(r=>r.overflow<=1&&!r.overlap));
console.log("PASS",Object.keys(report).length);
} catch(e){await shot("error");throw e} finally{await b.close()}
