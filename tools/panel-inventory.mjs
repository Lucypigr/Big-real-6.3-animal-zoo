// Verify that each original screen and its delegated renderers survived the reorganization.
import fs from "node:fs";
import assert from "node:assert/strict";
import ts from "typescript";
const baseline="bca4ae6";
function scan(source){
 const ast=ts.createSourceFile("main.ts",source,ts.ScriptTarget.Latest,true);
 const pages=new Map(), calls=new Set();
 function walk(node,page){
   if(ts.isIfStatement(node)){
     const name=node.expression.getText().match(/^tab\s*===\s*"([^"]+)"$/)?.[1];
     if(name){
       if(!pages.has(name))pages.set(name,new Set());
       walk(node.thenStatement,name);
       if(node.elseStatement)walk(node.elseStatement,page);
       return;
     }
   }
   if(ts.isCallExpression(node)){
     const fn=node.expression.getText();
     if(/^\w+Panel$/.test(fn)){
       calls.add(fn);
       pages.get(page)?.add(fn+"()");
     }
     if(fn==="action"&&node.arguments.length){
       const arg=node.arguments[0];
       pages.get(page)?.add(ts.isStringLiteral(arg)?arg.text:"動態選項");
     }
   }
   ts.forEachChild(node,n=>walk(n,page));
 }
 walk(ast);
 return {pages,calls};
}
const before=scan(fs.readFileSync(0,"utf8"));
const after=scan(fs.readFileSync("src/main.ts","utf8"));
const rows=["# 子頁面與條件式操作","","以 "+baseline+" 的 src/main.ts 比對分頁判斷與面板函式。這是原始碼核對，遊戲內驗證範圍見 [入口對照](routes.md)。動態選項包含按個體、事件與資源出現的操作。","","|原分頁識別字|現行識別字|直接操作或委派函式|","|---|---|---|"];
for(const fn of before.calls)assert.ok(after.calls.has(fn),fn);
for(const name of before.pages.keys()){
 assert.ok(after.pages.has(name),name);
 rows.push("|"+name+"|"+name+"|"+([...after.pages.get(name)].join("、")||"依當前狀態顯示")+"|");
}
fs.writeFileSync("docs/ui/panels.md",rows.join("\n")+"\n");
console.log(before.pages.size,before.calls.size);
