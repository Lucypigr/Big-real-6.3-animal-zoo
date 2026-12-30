import {chromium} from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import {links,shelves} from "../src/navigation.ts";
const legacy=fs.readFileSync("docs/ui/legacy.txt","utf8").trim().split("\n").flatMap(line=>{
 const i=line.indexOf(" ");return JSON.parse(line.slice(i+1)).map(label=>[line.slice(0,i),label]);
});
const b=await chromium.launch({executablePath:"/usr/bin/chromium",args:["--no-sandbox","--enable-unsafe-swiftshader"]});
const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
const errors=[];
p.on("pageerror",e=>errors.push(e.message));
try{
 await p.goto(process.env.URL+"/?lab&gl2");
 await p.waitForFunction(()=>window.lab?.frames.length>2,null,{timeout:90000});
 await p.getByRole("button",{name:"暫停",exact:true}).tap();
 const data=await p.evaluate(({links,shelves})=>{
  lab.v.engine.stopRenderLoop();
  const $=s=>document.querySelector(s);
  const observed={}, checks={}, panels={};
  const accessible=(b)=>b.getClientRects().length>0;
  const name=b=>b.getAttribute("aria-label")||b.textContent;
  const choices=()=>[...document.querySelectorAll("section button")].filter(accessible);
  const pick=label=>{
   const b=choices().find(b=>name(b)===label);
   if(!b)throw Error("無此入口 "+label+" / "+$("#heading").textContent);
   b.click();
  };
  const open=root=>{
   $("#dismiss").click();
   [...document.querySelectorAll("footer button")].find(b=>name(b)===root).click();
  };
  function record(path){
   for(const b of choices()){
    if(!b.onclick&&b.type!=="submit")throw Error("缺少操作 "+name(b));
    const key=name(b);
    if(!observed[key])observed[key]=path.concat(key);
   }
  }
  let dialog="";
  window.confirm=s=>{dialog=s;return false};
  for(const [root,keys] of Object.entries(links)){
   open(root);record([root]);
   for(const key of keys){
    if(key==="自然導覽")continue;
    open(root);pick(key);record([root,key]);
    if(key==="示範園區"||key==="引進動物"){
      const input=$("section .roster-search input");
      input.value="赤狐";input.dispatchEvent(new Event("input"));record([root,key]);
      pick("清除篩選");
      if(input.value!=="")throw Error("清除篩選失敗");
    }
    for(const el of choices()){
     const label=name(el);
     if(key==="示範園區" && !label.startsWith("示範園含")&&!label.startsWith("示範園全")){
       dialog="";el.click();
       if(!dialog.includes(label))throw Error("切園 "+label);
       checks[label]="切換確認後取消";
     }else if(["地景","道路與圍欄","遊客服務設施","引進動物","餵食與治療"].includes(key)&&/ \$\d+$/.test(label)){
       open(root);pick(key);pick(label);
       if(!$("section").hidden||!$("output").textContent.includes(label.split(" ")[0])&&label!=="工作門 $45")throw Error("未選取 "+label);
       checks[label]="工具已選取";
     }else if(shelves[key]&&key!=="示範園區"&&key!=="畫質與音效"&&!/\$|拆除|降雨|陣雨|補貨|跟拍|停止|聘請|放晴/.test(label)){
       open(root);pick(key);pick(label);
       if(!$("section").hidden&&$("#heading").textContent===key)throw Error("面板未切換 "+label);
       panels[label]=$("#heading").textContent;
     }
    }
   }
  }
  const switches={};
  function verify(key,valid){
    pick(key);
    if(!valid())throw Error("切換失敗 "+key);
    switches[key]="狀態已切換";
  }
  for(const [root,sub,options] of [
   ["動物","引進動物",["引進幼體","引進成體","引進雌性","引進雄性","自動性別"]],
   ["更多","示範園區",["示範園含幼體","示範園全成體"]],
   ["更多","畫質與音效",["輕量","高畫質","極致","平衡","環境音"]]
  ]){
    open(root);pick(sub);
    for(const key of options)verify(key,()=>choices().find(b=>name(b)===key)?.getAttribute("aria-pressed")==="true");
    if(sub==="畫質與音效")pick("環境音");
  }
  open("營運");verify("暫停入園",()=>!lab.world().open);verify("開園",()=>lab.world().open);
  pick("環境與設施");verify("降雨 90 秒",()=>lab.world().rainUntil);verify("提早放晴",()=>!lab.world().rainUntil);
  open("營運");pick("員工與後勤");verify("停止自動補給",()=>!lab.world().staff);verify("聘請補給員",()=>lab.world().staff);
  verify("指定補貨",()=>$("section").hidden&&$("output").textContent.includes("送達"));
  return {observed,checks,panels,switches};
 },{links,shelves});
 const rows=legacy.map(([from,key])=>{
  let route=data.observed[key];
  if(key==="回覆調查隊")route=["營運","營運報表",key];
  if(!route)throw Error("unmapped "+key);
  if(key==="清除篩選")route=from==="存檔"?["更多","示範園區",key]:["動物","引進動物",key];
  return [from,key,route.join(" → "),data.switches[key]??data.checks[key]??(data.panels[key]?"已開啟 "+data.panels[key]:key==="回覆調查隊"?"調查隊待回覆時顯示":"已核對入口")];
 });
 assert.deepEqual(errors,[]);
 const table=["# 0.2.154 功能入口對照","", "以 0.2.153 暫停中的初始園區為基準，重複入口保留原始列。工具選取與切換確認不代表實際放置或逐園驗收。","", "| 原頁 | 原操作 | 新路徑 | 檢查 |","|---|---|---|---|",...rows.map(row=>"|"+row.join("|")+"|")];
 fs.writeFileSync("docs/ui/routes.md",table.join("\n")+"\n");
 console.log("PASS",rows.length,Object.keys(data.checks).length,Object.keys(data.panels).length,Object.keys(data.switches).length);
}finally{await b.close()}
