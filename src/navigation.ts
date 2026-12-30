export const mainTabs=["建造","動物","營運","研究","更多"] as const;
export type Root=typeof mainTabs[number];
export const lessonName="沉浸式新手教學（測試版）";
// A shelf retains the original handlers, including conditional actions and prices.
export const shelves:Record<string,[Root,string,string[]]>={
 "道路與圍欄":["建造","建造",["步道","圍欄","工作門","路線施工","拆除"]],
 "遊客服務設施":["建造","建造",["觀景臺","茶屋","禮品店","驛站","模組茶屋","模組禮品店","模組驛站","拆除"]],
 "棲地與富化":["建造","建造",["棲地富化","樹棲攀爬架"]],
 "園區藍圖":["建造","建造",["自訂藍圖","雙岸擴建","樹冠猴園","雙岸羚谷","八區藍圖","二疊紀藍圖","雙狐繁育園"]],
 "餵食與治療":["動物","照護",["食臺","補料","治療"]],
 "遊客與服務":["營運","營運",["展區客流","離園回饋","茶屋調度","禮品店營運","團體與驛站","餐飲與衛生站","林間旅宿"]],
 "員工與後勤":["營運","營運",["員工管理","員工班表","入口倉","補給通道檢查","聘請補給員","停止自動補給","指定補貨","補給排程","跟拍補給員"]],
 "財務與策略":["營運","營運",["帳本與貸款","門票設定","合約與捐款"]],
 "園區交通":["營運","營運",["遊園接駁","觀光船","雲谷纜車","繫留氣球"]],
 "環境與設施":["營運","營運",["環境清潔","水電管網","雨水排水","園區氣象","園區熱圖","陣雨","降雨 90 秒","提早放晴"]],
 "畫質與音效":["更多","營運",["輕量","平衡","高畫質","極致","效能實測","環境音"]],
 "示範園區":["更多","存檔",[]],
};
export const archiveKeys=["存入甲","載入甲","甲備份","存入乙","載入乙","乙備份","匯出","匯入","讀自動檔","自動備份","切換前","回到沙盒前","沙盒前備份"];
export const links:Record<Root,string[]>={
 建造:["地景","道路與圍欄","園區擴地","遊客服務設施","棲地與富化","園區藍圖"],
 動物:["引進動物","動物清單","餵食與治療","福利巡查","獸醫巡診","繁育與家譜","混養管理","救援與檢疫"],
 營運:["營運報表","即時營運圖","遊客與服務","員工與後勤","財務與策略","園區交通","環境與設施","安全中心"],
 研究:["圖鑑與研究","化石與復育","科研計畫","保育追蹤","現場導覽","兩站觀察課"],
 更多:["存檔","示範園區",lessonName,"實習手冊","建園指引","新遊戲","多園區","園區與情境交換","畫質與音效","閱讀與輔助","自訂鏡頭","自然導覽"],
};
export const routes:Record<string,string>={
 地景:"地景",引進動物:"照護",動物清單:"個體",福利巡查:"巡查",獸醫巡診:"獸醫",繁育與家譜:"家譜",混養管理:"混養",
 安全中心:"安全中心",即時營運圖:"營運圖",營運報表:"營運",
 圖鑑與研究:"圖鑑",救援與檢疫:"圖鑑",化石與復育:"圖鑑",保育追蹤:"圖鑑",科研計畫:"圖鑑",
 現場導覽:"現場導覽",兩站觀察課:"兩站觀察課",存檔:"存檔",實習手冊:"實習",建園指引:"指引",新遊戲:"新旅程",多園區:"分園",園區與情境交換:"交換",閱讀與輔助:"閱讀與輔助",自訂鏡頭:"自訂鏡頭",旅程目標:"旅程",
};
export const hints:Record<string,string>={
 地景:"高低差・池塘・植樹・區域筆刷",道路與圍欄:"步道・工作門・棧橋",遊客服務設施:"觀景臺・商店・模組建築",棲地與富化:"攀爬架・玩具・遮蔭",園區藍圖:"自訂與預設配置",引進動物:"物種・年齡・性別",動物清單:"個體・活動紀錄・同伴",福利巡查:"健康與棲地評估",繁育與家譜:"遺傳・配對・母幼巡查",救援與檢疫:"救援及護送現代物種",化石與復育:"發掘・考證・培育",存檔:"儲存・載入・備份・匯入匯出",示範園區:"快速體驗不同物種",畫質與音效:"畫質預設・效能實測・環境音",閱讀與輔助:"字級・對比・減少動態"
};
export function matching(name:string,query:string){
 const all=[name,hints[name]??"",...(shelves[name]?.[2]??[])].join(" ");
 return all.includes(query.trim());
}
export function filterShelf(section:HTMLElement,tab:string,shelf:string){
 const spec=shelves[shelf];
 const archived=tab==="存檔";
 const intro=tab==="照護" && !spec;
 if(!spec&&!archived&&!intro&&tab!=="營運")return;
 const bin=document.createElement("div");bin.hidden=true;
 let demo=false;
 for(const el of Array.from(section.children) as HTMLElement[]){
   const name=el.textContent!.replace(/ \$\d+$/,"");
   let show=false;
   if(archived){
    if(el.tagName==="HR")demo=!demo;
    show=spec?demo&&el.tagName!=="HR":el.tagName==="P"||archiveKeys.includes(name);
   }else if(intro){
    show=!["食臺","補料","治療","樹棲攀爬架","棲地富化"].includes(name);
   }else if(spec){
    show=spec[2].includes(name)||el.classList.contains("mix")&&shelf==="畫質與音效";
   }else show=el.id==="report"||el.id==="surveyAlert";
   if(!show)bin.append(el);
 }
 section.append(bin);
}

// Hand-drawn monoline symbols share a 24-unit canvas.
const symbols:Record<Root,string>={
建造:"M2 20h20M5 20V9l7-5 7 5v11M2 10l10-7 10 7M10 20v-6h4v6M5 12h2m10 0h2",
動物:"M7 14q5-8 10 0c5 5 1 8-3 6l-2-.5-2 .5c-4 2-8-1-3-6ZM4 8c-3-1-2 5 0 5s2-4 0-5M9 3c-3 0-2 6 0 6s2-6 0-6M15 3c-2 0-2 6 0 6s3-6 0-6M20 8c-2 1-2 5 0 5s3-6 0-5",
營運:"M3 4v16h18M7 16v-4m5 4V9m5 7v-6M6 8l6-5 5 3 4-3",
研究:"M16 15l6 6M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M7 13q-2-6 7-7-1 9-7 7m-1 2 5-6",
更多:"M4 3h5v6H3V4q0-1 1-1Zm11 0h5q1 0 1 1v5h-6ZM3 15h6v6H4q-1 0-1-1Zm12 0h6v5q0 1-1 1h-5Z"
};
export function footer(open:(root:Root)=>void){
 const nav=document.querySelector("footer")!;
 for(const root of mainTabs){
  const b=document.createElement("button");
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+symbols[root]+'"/></svg>'+root;
  b.onclick=()=>open(root);nav.append(b);
 }
}
export function hub(section:HTMLElement,root:Root,items:string[],go:(key:string)=>void){
 const input=document.createElement("input");
 input.type="search";input.placeholder="搜尋"+root+"功能";input.setAttribute("aria-label",input.placeholder);
 const list=document.createElement("div"); list.className="choices";
 section.append(input,list);
 const empty=document.createElement("small");
 empty.textContent="找不到相符的功能，請換個關鍵字。";empty.hidden=true;
 section.append(empty);
 const rows=items.map(name=>{
  const b=document.createElement("button");
  b.textContent=name;b.setAttribute("aria-label",name);
  if(hints[name]){const hint=document.createElement("span");hint.textContent=hints[name];b.append(hint)}
  b.onclick=()=>go(name);list.append(b);return b;
 });
 input.oninput=()=>{
  rows.forEach((b,i)=>b.hidden=!matching(items[i],input.value));
  empty.hidden=rows.some(b=>!b.hidden);
 };
}
