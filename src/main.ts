import { width as sideOf, tileAt } from "./board.ts";
import {expandPark,largePark,marketPark,roadside,planLot,directions,venue as isVenue,door} from "./expansion.ts";
import { validSize } from "./board.ts";
import { resetWorkzone } from "./workzones.ts";
import {footer, hub, filterShelf, shelves, links, routes, type Root} from "./navigation.ts";
import {valley as trainingValley,script,type Beat} from "./handover.ts";
import {siteGrid} from "./siteGridView.ts";
import {describeSite} from "./siteGrid.ts";
import {naturalTree,treeLoss} from "./woodland.ts";
import { teaStudyPanel } from "./teaStudyPanel.ts";
import { siteStudyPanel } from "./siteStudyPanel.ts";
import {isBenthos} from "./catsharks.ts";
import {branchRunPanel} from "./branchRunPanel.ts";
import {mealRunPanel} from "./mealRunPanel.ts";
import {pantryPanel} from "./pantryPanel.ts";
import {mealLabel,orderMeal} from "./nutrition.ts";
import {relayPanel} from "./relayPanel.ts";
import {intakePanel} from "./intakePanel.ts";
import { cashPanel } from "./cashStudyPanel.ts";
import {coolingText} from "./earCooling.ts";
import { moultText } from "./moult.ts";
import { fishTags } from "./fishTags.ts";
import {pending as surveyPending,sites as digSites} from "./dig.ts";
import {studyPanel} from "./supplyStudyPanel.ts";
import {sluicePanel} from "./sluicePanel.ts";
import {boundaryPark,partition} from "./partition.ts";
import { clinicPanel } from "./clinicPanel.ts";
import {grovePanel} from "./grove.ts";
import {climbPose,recallClimber,bridgeProgress} from "./climb.ts";
import {depotPanel} from "./depotPanel.ts";
import {deliveryPrice, bulk, normal, installation} from "./depot.ts";
import { trendsPanel } from "./trendsPanel.ts";
import { incidentsPanel } from "./incidentsPanel.ts";
import {amenityPanel} from "./amenityPanel.ts";
import {lodgePanel} from "./riverLodge.ts";
import {boatPanel,boatStatus} from "./boatPanel.ts";
import {balloonPanel,balloonStatus} from "./balloonPanel.ts";
import {meter,measurePanel,interrupt} from "./meter.ts";
import {riverPanel} from "./riverPark.ts";
import {bondPanel} from "./bondPanel.ts";
import {hadrosaurs} from "./hadrosaurs.ts";
import {ankylosaurs} from "./ankylosaurs.ts";
import {rosterFilter,entry as demoSpecies} from "./rosterFilter.ts";
import { remainingDens } from "./blueprint.ts";
import {starterSite} from "./starterSite.ts";
import {site,type Spot} from "./lessonSite.ts";
import { triagePanel } from "./triagePanel.ts";
import { lifespan as naturalLifespan, windowTicks as careWindow } from "./lifetime.ts";
import { farewellPanel } from "./farewellPanel.ts";
import { memorialPanel } from "./memorial.ts";
import { visitQuote } from "./vetAccess.ts";
import { accessPanel, supplyRisk } from "./accessPlan.ts";
import { fundingPanel } from "./fundingPanel.ts";
import { settlement, supportIncome } from "./funding.ts";
import { coursePanel } from "./coursePanel.ts";
import { RoadsPanel } from "./roadsPanel.ts";
import { bookmarkPanel, recall, slots } from "./bookmarks.ts";
import { innPanel } from "./innPanel.ts";
import {giftPanel} from "./giftPanel.ts";
import { dromaeosaurs } from "./dromaeosaurs.ts";
import { surveyPanel } from "./surveyPanel.ts";
import { drivePanel } from "./drivePanel.ts";
import type { Vehicle } from "./drive.ts";
import { capacities, dayReport, invite, endDay, inSession } from "./openDay.ts";
import { ceratopsians } from "./ceratopsians.ts";
import { stegosaurs } from "./stegosaurs.ts";
import {canopyLife,remaining as remainingFrame} from "./climbingFrame.ts";
import {underBridge,bridgeRemaining,bridgeLife} from "./treetop.ts";
import {canopyPanel} from "./canopyPanel.ts";
import { enrichmentPanel } from "./enrichmentPanel.ts";
import { shiftsPanel } from "./shiftsPanel.ts";
import { personnelPanel } from "./personnelPanel.ts";
import { perchPond, setMixing, divert, mixingText, newThreat, firstThreat } from "./mixing.ts";
import { terrapins } from "./terrapins.ts";
import { pondPlan } from "./pondPlan.ts";
import { BrushPanel, mark } from "./brushPanel.ts";
import { exchangePanel } from "./exchangePanel.ts";
import { saveKey as key, rotate, resume, fits, fileLimit } from "./storage.ts";
import { cablePanel, cableStatus } from "./cablePanel.ts";
import { WorkshopPanel } from "./workshopPanel.ts";
import { outingReport } from "./outing.ts";
import { begin, handbook } from "./tutorial.ts";
import { hazardText, toggleDisasters, drill, protect } from "./hazards.ts";
import { bulletin, enableClimate } from "./climate.ts";
import { ridePanel } from "./ridePanel.ts";
import { groupPanel } from "./groupPanel.ts";
import { title as parkTitle } from "./federation.ts";
import { vetPanel, vetStatus } from "./vetPanel.ts";
import {shelterPanel} from "./shelterPanel.ts";
import { safetyPanel } from "./safetyPanel.ts";
import { utilityPanel, utilityStatus } from "./utilityPanel.ts";
import { marketingPanel } from "./marketingPanel.ts";
import { docentPanel, guideStatus } from "./docentPanel.ts";
import { drainagePanel } from "./drainagePanel.ts";
import { cleaningPanel } from "./cleaningPanel.ts";
import { status as cleaningStatus } from "./cleaning.ts";
import { protectSwitch } from "./sandbox.ts";
import { itineraries, journeyPanel } from "./journeyPanel.ts";
let journey = itineraries();
import { speciesStudyPanel } from "./speciesStudyPanel.ts";
import { siteSpecies } from "./siteSpecies.ts";
import { admission, type Party } from "./admission.ts";
import { fieldPanel, type FieldState } from "./fieldPanel.ts";
import { receive, dispatch, escortStatus } from "./transfer.ts";
let candidate: {studySpecies?:boolean; compareSpecies?:boolean; species: keyof typeof catalog; site?:number; second?:number; split?:boolean; compact?:boolean; side?:number; expand?:boolean; party:Party} | undefined;
let field: FieldState = { filter: "全錄" };
import { financePanel } from "./financePanel.ts";
import { bears } from "./bears.ts";
import { felids } from "./felids.ts";
import { foxes } from "./foxes.ts";
import { fossilNames } from "./permian.ts";
import { isGrazer } from "./equids.ts";
import { DraftPanel } from "./draftPanel.ts";
import { BuildHistory, isEdit, location as plotName } from "./plots.ts";
import { tour } from "./documentary.ts";
import { stopRain, showerTicks } from "./rain.ts";
import { feedback } from "./reviews.ts";
import { treatment } from "./recovery.ts";
import {
  lastView,
  recentPair,
  watching,
  observe,
  describeView,
} from "./observation.ts";
import { forecastPanel } from "./forecastPanel.ts";
import { serviceMap } from "./serviceMap.ts";
import { supplyPanel } from "./supplyPanel.ts";
import { photograph } from "./lens.ts";
import { teaReport, teaPrice, teaPrices, setTeaPrice, teaRevenue, totalCups } from "./tea.ts";
import { trayDraft, waterDraft } from "./rearing.ts";
import { rearingPanel } from "./rearingPanel.ts";
import { familyPanel } from "./familyPanel.ts";
import { begin as pairAnimals, familyContact, familyEvent, type Sex } from "./family.ts";
import { dashboard, inspection } from "./inspection.ts";
import {
  alertable,
  disturbance,
  describe,
  limit,
  healthText,
} from "./journal.ts";
import { care, levelShore } from "./care.ts";
import {
  budget,
  expand,
  nextPhase,
  phases,
  coalForest,
  foxDens,
} from "./blueprint.ts";
import estates from "./estate.json";
import { valley } from "./reserve.ts";
import { growth, growthText } from "./growth.ts";
import { flightSegment, flightFrame, flightProgress, practiceStroke } from "./flight.ts";
import { partner, shoal, waterAlert } from "./observe.ts";
import { behaviour as activity } from "./encounters.ts";
import { presets, rememberQuality } from "./quality.ts";
import { guide } from "./guide.ts";
import { ParkClock } from "./clock.ts";
const clock = new ParkClock(performance.now());
import { nature } from "./sound.ts";
import { accessibility } from "./access.ts";
const audio = nature();
const access = accessibility(audio);
import { decode } from "./archive.ts";
import {
  hire,
  serviceRules,
  x,
  z,
  route,
  gate,
  visibleAnimals,
  supply,
  scheduled,
  keeperText, apron,
  pondAccess,
  catalog,
  demo,
  fresh,
  tick,
  edit,
  fares,
  toolCost,
  displaySpecies,
  type World,
  type Tool,
} from "./world.ts";
import { view } from "./view.ts";
const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
let preference: Sex | undefined;
let juvenile = false,
  mixed = false;
let w = demo(),
  speed = 1,
  paused = false,
  tool: Tool | "車站" | "護送" | "安置" | "派工" | null = null,
  tab = "",
  focusIndex = -1;
let noteTimer=0;
const note=(s:string)=>{
 const feedback=$("#feedback");
 if(tab && !section.hidden){
   feedback.textContent=s;
   feedback.hidden=false;
 }
 const out=$("output");
 if(out.textContent===s&&!out.classList.contains("quiet"))return;
 out.textContent=s;out.classList.remove("quiet");
 clearTimeout(noteTimer);noteTimer=window.setTimeout(()=>{out.classList.add("quiet");feedback.hidden=true},4300);
};
const section = $("section");
let edits = new BuildHistory();
let savedHistory:{edits:BuildHistory,world:World}|undefined;
let grid:ReturnType<typeof siteGrid>|undefined;
let gridOn=false,lotTurn=0,deepLot=true,lotSelection=-1;
const lotBar=document.createElement("div");
lotBar.id="lotBar";lotBar.hidden=true;
const rotateLot=document.createElement("button"),depthLot=document.createElement("button");
lotBar.append(rotateLot,depthLot);document.body.append(lotBar);
function lotControls(){
  lotBar.hidden=!tool||!isVenue(tool)||!section.hidden||!!lessonSpot?.tool;
  if(lotBar.hidden){lotSelection=-1;return}
  rotateLot.textContent="↻ 入口朝"+directions[lotTurn];
  depthLot.textContent=deepLot?"雙格後場":"單格";
}
function changeLot(){
  grid?.clear();lotSelection=-1;lotControls();syncGrid();note("先點選空地，確認入口朝向步道");
}
rotateLot.onclick=()=>{lotTurn=(lotTurn+1)%4;changeLot()};
depthLot.onclick=()=>{deepLot=!deepLot;changeLot()};
const gridTabs=new Set(["地景","建造","照護","路線施工","區域筆刷","自訂藍圖","模組茶屋","棲地富化","樹棲攀爬架","施工補給","引進試算","擴池","擴欄","林間旅宿","餐飲與衛生站"]);
function syncGrid(){
  if(!grid)return;
  const button=$("#grid");
  const visible=gridTabs.has(tab)||tab==="@建造";
  if(button.hidden===visible)button.hidden=!visible;
  if(button.getAttribute("aria-pressed")!==String(gridOn))button.setAttribute("aria-pressed",String(gridOn));
  button.classList.toggle("on",gridOn);
  grid.show(visible&&gridOn ? roads.preview??brush.preview??w:undefined,
    visible&&gridOn&&paused&&tool&&isEdit(tool as Tool)?tool as Tool:undefined,lotTurn,deepLot);
}
function approveTrees(next:World){
  const loss=treeLoss(w,next);
  return !loss.length||confirm("施工範圍將清除 "+loss.length+" 棵樹（"+loss.map(plotName).join("、")+"）。要繼續嗎？");
}
const roads = new RoadsPanel(section, {
  view: () => v,
  world: () => w,
  note,
  back: () => {
    tab = "建造";
    render();
  },
  commit: (next) => {
    if (tab !== "路線施工" || !paused) return;
    if (!approveTrees(next)) return;
    edits.record(w, JSON.stringify(w), next);
    applyLayout(next, "施工完成 · 暫停時可從建造撤銷整段");
    audio.build();
  },
});
const brush = new BrushPanel(section, {
  view: () => v,
  world: () => w,
  notify: note,
  back: () => {
    tab = "地景";
    render();
  },
  commit: (next) => {
    if (tab !== "區域筆刷" || !paused) return;
    if (!approveTrees(next)) return;
    edits.record(w, JSON.stringify(w), next);
    applyLayout(next, "地景完成 · 暫停時可從地景撤銷");
    audio.build();
  },
});
let workshopKind: import("./workshop.ts").Venue = "茶屋";
const workshop = new WorkshopPanel(section, {
  world: () => w,
  notify: note,
  preview: (p, h) => v.previewHouse(p, h),
  back: () => {
    tab = "建造";
    render();
  },
  commit: (next) => {
    if (tab !== "模組茶屋" || !paused) return;
    if (!approveTrees(next)) return;
    edits.record(w, JSON.stringify(w), next);
    applyLayout(next, "施工完成 · 暫停中可從建造撤銷");
    audio.build();
  },
});
const drafts = new DraftPanel(section, {
  world: () => w,
  notify: note,
  back: () => {
    tab = "建造";
    render();
  },
  commit: (next) => {
    if (tab !== "自訂藍圖" || !paused) return;
    if (!approveTrees(next)) return;
    edits.record(w, JSON.stringify(w), next);
    applyLayout(next, "藍圖完成，暫停中可從建造撤銷");
    audio.build();
  },
});
function applyLayout(next: World, label: string) {
  w = next;
  v.focus();
  focusIndex = -1;
  v.rebuild();
  tool = null;
  tab = "";
  render();
  note(label);
}
let deckMode: "追蹤動物" | "遊客視角" | "目擊追蹤" | "互動同框" = "追蹤動物";
function behaviour(a: (typeof w.animals)[number]) {
  if (a.climb) {
    const c=a.climb;
    const route=c.cross ? " "+plotName(c.site)+" → "+plotName(c.cross.to)+" "+Math.round(bridgeProgress(c)*100)+"%" : "";
    return a.action+route+" · "+climbPose(c,0,1).y.toFixed(1)+" 公尺"+
      (c.recall ? (c.cross?" · 到對岸後下架":" · 準備下架") : "");
  }
  if (a.contact) {
    const b = w.animals.find((b) => b.id === a.contact!.peer);
    const label = b && familyContact(a, b, w.time);
    if (label) return label + " " + b!.id;
  }
  return (
    (treatment(a, w.time)
      ? "治療後觀察 · "
      : alertable(a) && disturbance(a, w.time)
        ? "施工警戒 · "
        : "") + activity(a) + (a.tension ? " · 人聲壓力 " + a.tension : "")
  );
}
function scopeReadout() {
  const scope = v.scope;
  if (!scope) return;
  const n = w.land
    .slice(0, scope.tile + 1)
    .filter((c) => c.type === "觀景臺").length;
  const available = visibleAnimals(w, scope.tile);
  const a = available.find((a) => a.id === scope.id);
  const text = !scope.automatic
    ? "自由環視"
    : a
      ? a.contact
        ? describeView(w, observe(w.time, a, available))
        : a.species + " " + a.id + " · " + behaviour(a)
      : "等待動物靠近";
  note("觀景臺 " + n + " · " + text);
  const target = $("#portrait");
  target.textContent =
    scope.automatic && available.length > 1 ? "下一隻" : "對準";
}
function visitDeck(i: number, index: number) {
  const options = visibleAnimals(w, i);
  const animal = watching(w, i, options)?.animal ?? options[0];
  focusIndex = animal ? w.animals.indexOf(animal) : -1;
  v.focus(animal?.id);
  if (!animal) {
    v.cam.target.copyFrom(v.position(i));
    v.cam.radius = 13;
    v.cam.beta = 0.73;
  }
  tab = "";
  render();
  note(
    "觀景臺 " +
      index +
      " · " +
      (animal ? "追蹤 " + animal.species : "目前看不到動物"),
  );
}
let stationPick: ((p: number) => void) | undefined;
function inspectActor(id:number){
  if(tab||tool)return;
  if(id>0){
    const i=w.animals.findIndex(a=>a.id===id);
    if(i<0)return;
    focusIndex=i;root="動物";v.focus(id);tab="個體";render();
  }else{
    const job:Record<number,string>={[-1]:"員工與後勤",[-2]:"安全中心",[-4]:"獸醫巡診",[-7]:"員工管理",[-8]:"環境清潔",[-9]:"現場導覽",[-15]:"員工管理",[-16]:"獸醫巡診",[-17]:"圖鑑與研究",[-18]:"餐飲與衛生站",[-19]:"入口倉"};
    const role=job[id];if(!role)return;
    root=role==="獸醫巡診"?"動物":role==="現場導覽"||role==="圖鑑與研究"?"研究":"營運";
    v.focus(id);openLink(role);
  }
}
let sitePicked=0;
function pick(p: number) {
  if (lessonSpot?.tool && p!==lessonSpot.p) return note("請點指引標記，或按回手冊離開");
  if (tool === "車站") {
    tool = null;
    section.hidden = false;
    const choose = stationPick;
    stationPick = undefined;
    return choose?.(p);
  }
  if(tab==="引進試算" && candidate && paused){
    candidate.site=p;
    candidate.studySpecies=false;
    delete candidate.side;delete candidate.second;
    candidate.compact=false;
    render();
    return;
  }
  if (tab === "路線施工") return roads.pick(p);
  if (tab === "區域筆刷") return brush.pick(p);
  if (tab === "模組茶屋") return workshop.pick(p);
  if (tab === "自訂藍圖") return drafts.pick(p);
  const c = w.land[p];
  if(!tool&&!tab&&!lesson){
    const animal=w.animals.find(a=>a.p===p);
    if(animal)return inspectActor(animal.id);
    if(w.vet?.staff.p===p)return inspectActor(-4);
    if(w.keeper?.p===p)return inspectActor(-1);
    if(["茶屋","禮品店","驛站","食臺","觀景臺","工作門","入口"].includes(c.type)||w.amenities?.sites[p]||w.vet?.clinic?.site===p){
      sitePicked=p;root=c.type==="食臺"?"動物":"營運";tab="設施管理";render();return;
    }
  }
  if (tool === "護送") {
    const error = dispatch(w,p);
    if(error)return note(error);
    edits.clear();
    tool=null;
    v.focus(-17);
    render();
    return note(escortStatus(w));
  }
  if (tool === "安置") {
    const error = receive(w, p);
    if (error) return note(error);
    edits.clear();
    tool = null;
    focusIndex = w.animals.length - 1;
    v.rebuild();
    v.focus(w.animals[focusIndex].id);
    render();
    note("安置完成 · 已開始追蹤幼體");
    return;
  }
  if (tool === "派工") {
    const err = supply(w, p);
    note(err || "補給已排程");
    if (!err) tool = null;
    return;
  }
  if(tool&&!lessonSpot?.tool&&isVenue(tool)){
    if(!paused)$("#pause").click();
    const plan=planLot(w,p,tool,lotTurn,deepLot);
    if(!plan.world){lotSelection=-1;grid?.select(-1);return note(plan.error)}
    const next=plan.world,loss=treeLoss(w,next);
    if(lotSelection!==p){
      lotSelection=p;grid?.select(p);
      const dock=apron(next,p);
      return note(plotName(p)+" · "+tool+" "+(deepLot?"1×2":"1×1")+" · "+directions[lotTurn]+"門接 "+plotName(door(p,lotTurn))+
        (dock===undefined?"":" · 後門員工道 "+plotName(dock))+
        (loss.length?" · 清樹 "+loss.length+" 棵":"")+" · 再點正門施工");
    }
    if(!approveTrees(next))return;
    grid?.clear();edits.record(w,JSON.stringify(w),next);
    applyLayout(next,tool+" 完工 · "+directions[lotTurn]+"側入場");audio.build();return;
  }
  if (tool) {
    if (!lessonSpot?.tool && isEdit(tool)) {
      if(gridOn && gridTabs.has(tab)){
        if(!paused)$("#pause").click();
        syncGrid();
        const check=describeSite(w,p,tool);
        const again=grid?.select(check.error?-1:p);
        if(check.error || !again)return note(check.text);
      }else if(naturalTree(w,p) || c.type==="林木"){
        const check=describeSite(w,p,tool);
        if(check.error)return note(check.text);
        if(check.clearing && !confirm(plotName(p)+" · "+tool+" 將清除 1 棵樹。要繼續嗎？"))return;
      }
      const selected = tool;
      let risk = supplyRisk(w, p, selected);
      if (risk && !paused) {
        $("#pause").click();
        // Pausing can advance the world by a final tick.
        risk = supplyRisk(w, p, selected);
      }
      if (risk) {
        pendingRisk = { tile: p, selected, risk, source: JSON.stringify(w) };
        tool = null;
        tab = "施工補給";
        render();
        return;
      }
    }
    const before = paused && isEdit(tool) ? JSON.stringify(w) : undefined;
    const error = lessonSpot?.tool ? edit(w,p,tool) : edit(w, p, tool, juvenile, preference);
    if (error) return note(error);
    grid?.clear();
    if (before) edits.record(w, before, w);
    else edits.clear();
    audio.build();
    v.rebuild();
    if (lessonSpot?.tool) {
      const completed=tool;
      leaveLesson();
      tab="實習";
      render();
      note(completed+" ✓ · 已更新實習進度");
      return;
    }
    note(
      tool +
        (juvenile && Object.hasOwn(catalog, tool) ? "幼體" : "") +
        " ✓ · 點選其他區塊可繼續",
    );
  } else if(!tab&&w.watch?.sluice?.door===p){
    v.visitSite(p,true);focusIndex=-1;
    note("水閘救援站 · "+(w.watch.incident?.door===p?w.watch.incident.stage:"隔離中")+" · 營運 → 安全中心");
  } else if(!tab&&underBridge(w,p)){
    const l=underBridge(w,p)!;
    v.visitSite(p,true);focusIndex=-1;
    note("樹冠棧道 · 耐久 "+bridgeRemaining(l)+"/"+bridgeLife);

  } else if(w.canopy?.sites[p]&&!tab){
    const s=w.canopy.sites[p];
    v.visitSite(p,true);focusIndex=-1;
    note("樹棲攀爬架 · "+(!remainingFrame(s)?"待修":s.open?"開放":"停用")+" · 耐久 "+remainingFrame(s)+"/"+canopyLife);
  } else if (c.type === "觀景臺" && !tab) {
    visitDeck(
      p,
      w.land.slice(0, p + 1).filter((c) => c.type === "觀景臺").length,
    );
  } else if (c.span) {
    note("棧橋 · 橋下"+c.span.bed+" · 路線施工選跨水棧橋，點原兩岸可整橋拆除");
  } else if (c.type === "池塘") {
    const { cells, count, stations } = pondAccess(w, p);
    note(
      "連通池塘 " +
        cells.size +
        " 格 · 動物 " +
        count +
        " · 可用岸邊食臺 " +
        stations.size +
        (cells.size - count <= 1 ? " · 請預留空水道" : ""),
    );
  } else
    note(
      (w.vet?.clinic?.site===p?"診療站":w.amenities?.sites[p]?.kind??c.type) +
        " · 高度 " +
        c.h +
        (c.type === "禮品店" || c.type === "驛站" || c.type === "茶屋" || c.type === "食臺"
          ? " · 庫存 " + c.stock
          : "") +
        " · 排隊 " +
        c.queue.length,
    );
}
let v: Awaited<ReturnType<typeof view>>;
function bind(s: string, fn: () => void) {
  $(s).onclick = fn;
}

function serialize() {
  return JSON.stringify({
    date: new Date().toISOString(),
    world: w,
    motion: v.motion(),
  });
}
const storyKey="biosphere.valley.v1", returnKey=storyKey+".return";
const title="沉浸式新手教學（測試版）";
type Lesson={chapter:number,step:number,checkpoint:string,past:string[],skips:number[]};
type Original={raw:string,paused:boolean,speed:number,grid:boolean};
let lesson:Lesson|undefined,original:Original|undefined;
const letter=document.createElement("article");
letter.id="valley";letter.hidden=true;
document.body.append(letter);
function pauseLesson(){
 paused=true;$("#pause").textContent="繼續";
}
function archiveLesson(){
 if(!lesson)return false;
 try{
  const raw=serialize();
  decode(raw);
  localStorage.setItem(storyKey,JSON.stringify({...lesson,raw}));
  return true;
 }catch{note("教學未能儲存，請確認瀏覽器空間。原園存檔未變。");return false}
}
function restoreOriginal(){
 if(!original)return;
 if(!archiveLesson()&&!confirm("本次教學進度未存下。仍要離開？"))return;
 const back=original,d=decode(back.raw);
 lesson=original=undefined;
 try{sessionStorage.removeItem(returnKey)}catch{}
 destination?.dispose(false,true);destination=undefined;
 letter.hidden=true;document.body.classList.remove("learning");
 gridOn=back.grid;grid?.clear();
 paused=back.paused; speed=back.speed;
 $("#speed").textContent=speed+"×";$("#pause").textContent=paused?"繼續":"暫停";
 replace(savedHistory?.world??d.world,d.motion);
 if(savedHistory){edits=savedHistory.edits;savedHistory=undefined}
 note("已返回原園區");
}
function beginStory(resume:boolean){
 try{
  const data=resume?JSON.parse(localStorage.getItem(storyKey)??"null"):null;
  const next:Lesson=resume?data:{chapter:0,step:0,checkpoint:"",past:[],skips:[]};
  if(!Number.isInteger(next.chapter)||!script[next.chapter]||!Number.isInteger(next.step)||next.step<0||next.step>script[next.chapter].length-2||!Array.isArray(next.skips))throw Error();
  if(resume){
   decode(next.checkpoint);
   if(!Array.isArray(next.past)||next.past.length!==next.chapter)throw Error();
   for(const entry of next.past)decode(entry);
  }
  const park=resume?decode(data.raw):{world:trainingValley(),motion:undefined};
  if(!original){
   const back={raw:serialize(),paused,speed,grid:gridOn};
   decode(back.raw);
   sessionStorage.setItem(returnKey,JSON.stringify(back));
   original=back;
   savedHistory={edits,world:w};edits=new BuildHistory();
  }
  lesson=next;
  pauseLesson();speed=1;$("#speed").textContent="1×";gridOn=false;grid?.clear();
  replace(park.world,park.motion);
  if(!resume)next.checkpoint=serialize();
  document.body.classList.add("learning");letter.hidden=false;
  showBeat();archiveLesson();
 }catch{note("無法開啟教學，請檢查儲存空間或教學檔。原園檔案保留。")}
}
function startChapter(skip=false){
 const l=lesson!;
 if(l.chapter===script.length-1){if(skip)l.skips.push(l.chapter);restoreOriginal();return}
 if(skip)l.skips.push(l.chapter);
 l.past.push(l.checkpoint);
 pauseLesson();l.chapter++;l.step=0;l.checkpoint=serialize();
 tab="";tool=null;render();edits.clear();showBeat();archiveLesson();
}
let destination:ReturnType<typeof mark>|undefined;
function locateBeat(){
 destination?.dispose(false,true);destination=undefined;
 if(!lesson)return;
 const site=(script[lesson.chapter].slice(2) as Beat[])[lesson.step]?.[3];
 if(site===undefined)return;
 if([83,151,152,105,92,56].includes(site))destination=mark(v,[site]);
 focusIndex=-1;v.visitSite(site);
 v.cam.target.copyFrom(v.position(site));v.cam.radius=innerWidth>innerHeight?21:17;v.cam.beta=.52;
}
function showBeat(locate=true){
 const l=lesson!;
 const [name,success,...beats]=script[l.chapter],beat=beats[l.step];
 if(locate)locateBeat();
 letter.replaceChildren();
 letter.dataset.chapter=String(l.chapter+1);letter.dataset.step=String(l.step);
 letter.className="";
 const control=(label:string,fn:()=>void)=>{
  const b=document.createElement("button");b.textContent=label;b.onclick=fn;letter.append(b);return b;
 };
 const head=control("秋禾  ⁄  "+(l.chapter+1)+" · "+name,()=>letter.classList.toggle("folded"));
 head.className="letterHead";head.title="收合或展開交接本";
 const text=document.createElement("p"),guide=document.createElement("strong");
 text.textContent=beat?beat[0]:success;
 guide.textContent=beat?beat[1]:l.chapter===11?(l.skips.length?"巡園結束 · 跳過 "+l.skips.length+" 章":"十二章完成 · 霧溪谷交接完畢"):"✓ "+name+" · 交接完成";
 letter.append(text,guide);
 if(beat&&l.step&&!beat[3]&&[5,6,10,11].includes(l.chapter))guide.title="若離開原面板，可從下方功能列重新進入。";
 if(!beat)control(l.chapter===11?"返回原園區":"下一章",()=>startChapter()).className="on";
 if(beat?.[3]!==undefined)control("定位",locateBeat);
 control("交接本",()=>{pauseLesson();tab="存檔";tool=null;render()});
 letter.scrollTop=0;
}
function observeStory(clicked="",zoom=false){
 const l=lesson;
 if(!l)return;
 const beat=(script[l.chapter][l.step+2] as Beat|undefined);
 if(!beat||!beat[2]({w,tab,follow:v.following,grid:gridOn,clicked,zoom}))return;
 l.step++;
 pauseLesson();
 if(l.step===script[l.chapter].length-2){tab="";tool=null;render()}
 showBeat();archiveLesson();
}
document.addEventListener("click",event=>{
 if(!lesson||!(event.target instanceof Element)||letter.contains(event.target))return;
 const label=event.target.closest("button")?.textContent??"";
 if(label==="專員護送")locateBeat();
 observeStory(label);
});
window.addEventListener("pagehide",()=>{if(lesson)archiveLesson()});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&lesson)archiveLesson()});
function storyMenu(p:HTMLElement,action:(label:string,fn:()=>void,active?:boolean)=>HTMLElement){
 const l=lesson;
 p.textContent="霧溪谷：園長的交接\n"+(l?"第 "+(l.chapter+1)+" 章 · "+script[l.chapter][0]+"　獨立進度":"跟著林秋禾巡園，從早班走到最後一把鑰匙。十二章另存，原園區會留在原地。");
 if(l){
  action("繼續教學",()=>{tab="";render();showBeat()},true);
  action("儲存教學",()=>{if(archiveLesson())note("已儲存交接進度")});
  action("返回原園區",restoreOriginal);
  action("重試本章",()=>{
   if(!confirm("回到本章開頭？本章練習將重來。"))return;
   const d=decode(l.checkpoint);l.step=0;gridOn=false;grid?.clear();pauseLesson();replace(d.world,d.motion);showBeat();archiveLesson();
  });
  if(l.chapter)action("回到前章",()=>{
   if(!confirm("還原上一章開頭的園況？這會回退教學進度。"))return;
   const raw=l.past.at(-1)!;
   const d=decode(raw);
   l.chapter--;l.step=0;l.checkpoint=raw;l.past.pop();l.skips=l.skips.filter(n=>n<l.chapter);
   gridOn=false;grid?.clear();pauseLesson();replace(d.world,d.motion);showBeat();archiveLesson();
  });
  action("重看對話",()=>{
   const [name,success,...beats]=script[l.chapter];
   const last=Math.min(l.step,beats.length-1);
   const preview=(i:number)=>{
    section.replaceChildren(p);
    p.textContent=name+"　"+(i+1)+" / "+(last+1)+"\n"+beats[i][0]+"\n"+beats[i][1]+(l.step===beats.length&&i===last?"\n"+success:"");
    if(i)action("上一段",()=>preview(i-1));
    if(i<last)action("下一段",()=>preview(i+1));
    action("回交接本",render);
   };
   preview(0)
  });
  action("跳過本章",()=>{if(confirm("保留現況並略過本章？後續若需要，仍須自行完成前置工作。"))startChapter(true)});
 }
 let exists=false;
 try{exists=!!localStorage.getItem(storyKey)}catch{}
 if(!l&&exists)action("繼續教學",()=>beginStory(true),true);
 action(exists||l?"重新開始":"開始教學",()=>{
  if((exists||l)&&!confirm("重新開始會替換教學進度，原園區不變。"))return;
  beginStory(false);
 },!l&&!exists);
 if(!l)action("返回原園區",()=>{tab="";render()});
}

let pauseAutosave = false;
function save(slot: string) {
  if(lesson){if(slot!=="自動"){note("請先從交接本返回原園區再切換園區");return false}return archiveLesson()}
  try {
    const raw = serialize();
    rotate(localStorage, key + slot, raw);
    if (slot === "甲" || slot === "乙") pauseAutosave = false;
    if (slot !== "自動") note("已儲存 " + slot);
    return true;
  } catch (e) {
    note(
      e instanceof Error && !(e instanceof DOMException)
        ? e.message
        : "存檔空間不足或瀏覽器限制",
    );
    return false;
  }
}
function syncRain() {
  audio.weather(v.weather(!!w.rainUntil));
}
function replace(next: World, motion?: unknown) {
  edits.clear();
  audio.clear();
  w = next;
  pondSubject = undefined;
  deckMode = "追蹤動物";
  preference = undefined;
  juvenile = false;
  mixed = false;
  const fraction = v.reset(motion);
  syncRain();
  clock.reset(performance.now(), fraction);
  tool = null;
  tab = "";
  focusIndex = -1;
  render();
  note(
    !w.animals.length
      ? "空地新園 · 營運可查看建園指引"
      : "霧溪谷 · " + (w.open ? "開園中" : "休園中"),
  );
}
function read(slot: string) {
  try {
    const data = decode(localStorage.getItem(key + slot) ?? "null");
    if (data?.world?.version !== 1 || !validSize(data.world.land.length))
      throw Error();
    if (
      confirm(
        "載入 " +
          new Date(data.date).toLocaleString() +
          " 的進度？目前進度將先備份。",
      )
    ) {
      if (protectSwitch(w, data.world, save)) replace(data.world, data.motion);
    }
  } catch {
    note("找不到有效存檔，請試備份");
  }
}
let rearingPair: [number,number] | undefined;
let teaSite = -1;
let shopRole:"售貨員"|"房務員"="售貨員";
let closeForecast: (() => void) | undefined;
let refreshCare: (() => void) | undefined;
let screening: ReturnType<typeof tour> | undefined;
function finishTour() {
  if (!screening) return;
  screening = undefined;
  $("#documentary").hidden = true;
  document.body.classList.remove("touring");
  focusIndex = -1;
  v.focus();
  render();
  note("導覽結束 · 單指旋轉，雙指縮放與平移");
}
function cut() {
  if (!screening) return;
  const { index, subjects } = screening;
  const current = subjects[index - 1];
  focusIndex = current ? w.animals.findIndex((a) => a.id === current.id) : -1;
  if (current && focusIndex < 0) return finishTour();
  v.focus(current?.id ?? 0);
  $("#chapter small").textContent =
    index +
    1 +
    " / " +
    (subjects.length + 1) +
    "　" +
    (current?.label ?? "自然導覽");
  $("#chapter strong").textContent = current?.species ?? "霧溪谷";
  $("#tourNext").textContent =
    index === subjects.length ? "再看一次" : "下一景";
  $("#tourPause").textContent = paused ? "繼續園區" : "暫停園區";
}
function startTour() {
  if (!w.animals.length) return note("請先引進動物");
  screening = tour(w.animals, access.reduced());
  tab = "";
  tool = null;
  cut();
  render();
  document.body.classList.add("touring");
  $("#documentary").hidden = false;
  $("#tourNext").focus({ preventScroll: true });
}
function direct(dt: number) {
  if (!screening) return;
  if (!screening.advance(dt)) {
    if (!screening.next()) {
      finishTour();
      return;
    }
    cut();
  }
  const shot = screening.frame();
  const a = w.animals[focusIndex];
  const caption = a
    ? growth(a, w.time).stage + "　·　" + behaviour(a)
    : screening.subjects.length + " 種生物　·　" + w.animals.length + " 隻動物";
  const line = $("#chapter span");
  if (line.textContent !== caption) line.textContent = caption;
  $("#timeline").style.transform = "scaleX(" + shot.progress + ")";
  $("#shade").style.opacity = String(shot.fade);
  return shot;
}
let driveVehicle: Vehicle = "接駁";
let leaveDrive: (() => void) | undefined;
function showShot(i:number) {
  if (!recall(i,v.cam,()=>v.focus())) return note("機位尚未記錄或無法讀取");
  tab="";
  tool=null;
  focusIndex=-1;
  render();
  note("機位"+slots[i]);
}
let vetSelection: number | undefined;
let accessPatient: number | undefined;
let pondSubject: number | undefined;
let memorialId:number|undefined;
function attendCritical(id:number) {
  focusIndex = w.animals.findIndex(a=>a.id===id);
  if (focusIndex < 0) return;
  v.focus(id);
  tab = "檢查";
  render();
}
function showMemorial(id?:number){
  memorialId=id;
  tab="生命紀念簿";
  render();
}
const lessonCard=document.createElement("div"), lessonMark=document.createElement("div");
lessonCard.id="lessonCard";
lessonMark.id="lessonMark";
lessonCard.hidden=lessonMark.hidden=true;
document.querySelector("canvas")!.after(lessonMark,lessonCard);
let lessonSpot:Spot|undefined;
function leaveLesson(){
  if(!lessonSpot)return;
  if(tool===lessonSpot.tool)tool=null;
  lessonSpot=undefined;
  lessonCard.hidden=lessonMark.hidden=true;
}
function fieldLesson(compact=false,outer=false){
  tool=null;
  tab="";
  focusIndex=-1;
  render();
  const target=lessonSpot=compact?starterSite(w,outer):site(w);
  v.visitSite(target.p);
  if (compact && target.tool) {
    v.cam.beta = 0.24;
    v.cam.radius = innerWidth < innerHeight ? 17 : 13;
  }
  if(target.tool)tool=target.tool;
  const title=document.createElement("span"),back=document.createElement("button");
  title.textContent=(target.tool?"點標記 · ":"")+target.label;
  back.textContent="回手冊";
  back.onclick=()=>{tab="實習";render()};
  lessonCard.replaceChildren(title,back);
  lessonCard.hidden=false;
  lessonMark.textContent=(x(target.p)+1)+" · "+(z(target.p)+1);
  note(target.tool?"只在點選標記格後扣款":"已定位 · 可調整視角查看");
}
const searchState={query:"",filter:""};
let pendingRisk: {
  tile: number;
  selected: Tool;
  risk: NonNullable<ReturnType<typeof supplyRisk>>;
  source: string;
} | undefined;
let shoreSide = 0;
let shoreMark: ReturnType<typeof mark> | undefined;
function followCourier(){
  if(!w.depot?.courier)return;
  tab="";tool=null;focusIndex=-19;v.focus(-19);render();
}
let root:Root="營運", shelf="", parentSheet="", lastTab="";
const directory=()=>tab==="@"+root;
function openMenu(name:Root){
  if(v.scope)v.focus();
  const closing=tab==="@"+name;
  root=name;shelf=parentSheet="";tool=null;
  tab=closing?"":"@"+name;
  render();
}
function openLink(name:string){
  tool=null;
  shelf=name;
  parentSheet="";
  if(name==="回覆調查隊"){
    const c=w.institute?.current;
    if(!c?.dig||!surveyPending(w))return;
    field={filter:"史前",species:c.species,digSite:c.dig.site};
    shelf="";tab="圖鑑";render();return;
  }
  if(name==="自然導覽"){startTour();return;}
  if(name==="新遊戲")journey=itineraries();
  if(name==="多園區")edits.clear();
  if(name==="開園"||name==="暫停入園"){
    if(w.watch?.incident)return note("救援中，請等待保全返回入口");
    w.open=!w.open;note(w.open?"已開園":"已暫停入園");shelf="";render();return;
  }
  if(name==="撤銷"||name==="重做"){
    const next=paused&&edits.step(w,name==="撤銷"?"undo":"redo");
    if(next)applyLayout(next,"已"+name+"施工與費用");
    else note("請先暫停，並確認有可用的施工紀錄");
    return;
  }
  tab=shelves[name]?.[1]??routes[name]??name;
  if(tab==="圖鑑"){
    field={filter:name==="化石與復育"?"史前":name==="救援與檢疫"?"現代":"全錄"};
    if(name==="科研計畫"&&w.institute)field.research=true;
    if(name==="保育追蹤"&&w.institute)field.tracking=true;
    if(!w.institute&&["科研計畫","保育追蹤"].includes(name))note("請先設置研究站");
  }
  render();
}
function closePanel(){tool=null;tab="";shelf=parentSheet="";render();}
function backPanel(){
  if(parentSheet){const old=parentSheet;parentSheet="";openLink(old);return;}
  if(directory()){closePanel();return;}
  tab="@"+root;shelf="";tool=null;render();
}
function render(){
  if(tab!==lastTab){
    if(shelf && tab!==(shelves[shelf]?.[1]??routes[shelf]??shelf)){
      if(shelves[shelf])parentSheet=shelf;
      shelf="";
    }
    if(!tab){parentSheet="";shelf="";}
    if(tab==="營運"&&!shelf){root="營運";tab="@營運";parentSheet="";}
    if(tab==="建造"&&!shelf){tab="@建造";root="建造";parentSheet="";}
    if(tab==="照護"&&!shelf){root="動物";shelf="引進動物";}
    lastTab=tab;
  }
  if(tab==="營運"&&!shelf){tab="@營運";root="營運";}
  $("aside").classList.remove("expanded");
  $("#camera").setAttribute("aria-expanded","false");
  section.classList.toggle("directory",directory());
  renderPanel();
  if(!section.hidden&&(!lesson||tab!=="存檔")&&["存檔","照護","建造","營運"].includes(tab))filterShelf(section,tab,shelf);
  $("#heading").textContent=directory()?root:(shelf||tab);
  $("#previous").toggleAttribute("disabled",directory());
  for(const b of document.querySelectorAll<HTMLButtonElement>("footer button")){
    const active=!!tab&&b.textContent===root;
    b.classList.toggle("on",active);b.setAttribute("aria-pressed",String(active));
  }
  syncGrid();
  updateTool();
}
function updateTool(){
  lotControls();
  const b=$("#cancelTool");
  const active=!!tool&&section.hidden&&!lessonSpot?.tool;
  if(b.hidden===active)b.hidden=!active;
  if(active&&b.dataset.tool!==tool){b.dataset.tool=tool!;b.textContent=tool+"　× 完成";}
}
function renderPanel() {

  if(tab!=="引進試算" && tab!=="取食比較")candidate=undefined;
  if (tab !== "施工補給") pendingRisk = undefined;
  shoreMark?.dispose(false,true);
  shoreMark = undefined;
  if(tab!=="存檔"&&tab!=="照護")searchState.query=searchState.filter="";
  leaveLesson();
  leaveDrive?.();
  leaveDrive = undefined;
  if (tool === "車站") tool = null;
  stationPick = undefined;
  roads.leave();
  brush.leave();
  workshop.leave();
  drafts.leave();
  closeForecast?.();
  closeForecast = undefined;
  refreshCare = undefined;
  section.classList.toggle("logbook", tab === "活動");
  const portrait = $("#portrait");
  const rim=$("#fish-rim");
  const swimmer=w.animals[focusIndex];
  const flyer=swimmer && v.following===swimmer.id &&
    !v.close && catalog[swimmer.species].domain==="飛行";
  const outlined=flyer ? v.highlightFlight : v.highlightFish;
  rim.hidden=!!tab||!!tool||(!v.school.length&&!flyer);
  rim.classList.toggle("on",outlined);
  rim.setAttribute("aria-pressed",String(outlined));
  if (!swimmer || swimmer.id !== v.following || v.companion) pondSubject = undefined;
  const returning = !!swimmer && pondSubject === swimmer.id;
  $("#regroup").textContent = returning ? "巡查" : "同框";
  $("#pond-vet").hidden = !returning || !!tab || !!tool || v.close;
  $("#regroup").hidden=!!tab||!!tool||!!v.scope||!!v.companion||v.close||!swimmer||
    v.following!==swimmer.id||shoal(w,swimmer,returning).length<3;
  $("#track").textContent = v.scope ? "換臺" : "追蹤";
  portrait.hidden =
    (!v.scope && !w.animals[focusIndex]) || !!v.companion || !!tab;
  $("#photo").hidden = !v.close || !!tab;
  $("#lens").hidden = !v.close || !v.lens.supported || !!tab;
  $("#lens").classList.toggle("on", v.lens.enabled);
  $("#lens").setAttribute("aria-pressed", String(v.lens.enabled));
  portrait.textContent = v.close ? "全身" : "特寫";
  if (v.scope) scopeReadout();
  section.replaceChildren();
  section.scrollTop = 0;
  section.hidden = !tab;
  document
    .querySelectorAll("footer button")
    .forEach((b) => b.classList.toggle("on", b.textContent === tab));
  const action = (name: string, fn: () => void, active = false) => {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = fn;
    b.classList.toggle("on", active);
    section.append(b);
    return b;
  };
  const p = document.createElement("p");
  section.append(p);
  const choices: Record<string, Tool[]> = {
    地景: ["升高", "降低", "池塘", "林木", "拆除"],
    建造: ["步道", "圍欄", "工作門", "觀景臺", "茶屋", "禮品店", "驛站", "拆除"],
    照護: [
      "食臺", "補料", "治療",
      ...(Object.keys(catalog).reverse() as Tool[]),
    ],
  };
  if(directory()){
    p.remove();
    const items=[...links[root]];
    if(root==="營運")items.unshift(w.open?"暫停入園":"開園");
    if(root==="營運"&&surveyPending(w))items.splice(1,0,"回覆調查隊");
    if(root==="建造"&&paused){
      const available=edits.available(w);
      if(available.undo)items.unshift("撤銷");
      if(available.redo)items.unshift("重做");
    }
    if(root==="更多"&&w.expedition)items.unshift("旅程目標");
    if(root==="更多"&&lesson)items.splice(0,items.length,title,"畫質與音效","閱讀與輔助","自訂鏡頭");
    hub(section,root,items,openLink);
  }else if(tab==="園區擴地"){
    const n=sideOf(w);
    p.textContent=n+" × "+n+" · "+w.land.length+" 格。原有園區保留在西南側。分區可直接移動鏡頭。";
    if(n<45)action("擴建至 "+(n+15)+"×"+(n+15),()=>{
      if(!paused)$("#pause").click();
      if(!confirm("免費開放東側與北側土地。暫停時可撤銷，繼續營運後保留新園界。"))return;
      const next=expandPark(w);
      try{decode(JSON.stringify({date:new Date().toISOString(),world:next}))}catch{return note("擴地後存檔未通過檢查，原園區保持不變")}
      edits.record(w,JSON.stringify(w),next);
      applyLayout(next,"已擴地 · 建造 → 園區擴地可切換分區");v.district(tileAt(n,n));
    });
    if(w.institute||w.depot)action("入口後勤區",()=>{closePanel();v.focus();v.cam.target.copyFrom(v.position(gate));v.cam.target.z-=3.1;v.cam.alpha=Math.PI/2;v.cam.beta=.59;v.cam.radius=innerWidth<innerHeight?36:17});
    action("俯瞰全園",()=>{closePanel();v.focus();v.cam.target.set((n-15)*1.5,0,(n-15)*1.5);v.cam.beta=.3;v.cam.alpha=-Math.PI/2;v.cam.radius=Math.min(n>15?550:76,n*4.9/Math.min(1,innerWidth/innerHeight))});
    for(let j=n-15;j>=0;j-=15)for(let i=0;i<n;i+=15){
      action((i===0&&j===0?"入口區":String.fromCharCode(65+i/15)+(1+j/15))+" · "+plotName(tileAt(i+7,j+7)),()=>{
        closePanel();v.district(tileAt(i+7,j+7))
      });
    }
  }else if(tab==="設施管理"){
    const n=sitePicked,c=w.land[n];
    const label=w.vet?.clinic?.site===n?"診療站":w.amenities?.sites[n]?.kind??c.type;
    const update=()=>p.textContent=label+" · "+plotName(n)+"　排隊 "+c.queue.length+" 人"+
      (["食臺","茶屋","驛站","禮品店"].includes(c.type)?" · 庫存 "+c.stock:"");
    update();refreshCare=update;
    const target=w.vet?.clinic?.site===n?"獸醫巡診":w.amenities?.sites[n]?"餐飲與衛生站":
      c.type==="茶屋"?"茶屋調度":c.type==="禮品店"?"禮品店營運":c.type==="食臺"?"餵食與治療":
      c.type==="驛站"?"團客":c.type==="工作門"?"安全中心":c.type==="入口"?"門票設定":"客流";
    if(c.type==="觀景臺")action("從觀景臺追蹤",()=>visitDeck(n,w.land.slice(0,n+1).filter(c=>c.type==="觀景臺").length));
    action(target==="客流"?"展區客流":target==="團客"?"團體與驛站":target,()=>openLink(target));
    if(c.type==="驛站")action("林間旅宿",()=>openLink("林間旅宿"));
    if(w.staff&&["茶屋","禮品店","食臺","驛站"].includes(c.type))action("指定補貨",()=>{
      const err=supply(w,n);if(!err)closePanel();note(err||"補給已排程");
    });
    action("定位設施",()=>{closePanel();v.visitSite(n,true);});
  }else if(tab==="取食比較" && candidate && candidate.site!==undefined){
    const current=candidate;
    closeForecast=intakePanel(w,current.species,candidate.site,current.party,p,action,(next,side,second)=>{
      if(tab!=="取食比較"||current!==candidate||!paused)return;
      if(next!==undefined){current.site=next;current.side=side;current.second=second;}
      tab="引進試算";render();
    },current.expand,current.second,current.split);
  } else if(tab==="引進試算" && candidate){
    const current=candidate;
    const {species,site,party,side,second}=current;
    const work=catalog[species].domain==="陸地"?"擴欄":"擴池";
    if (current.compareSpecies && site !== undefined) {
      if(current.studySpecies){
        closeForecast=speciesStudyPanel(w,species,site,party,p,action,choice=>{
          if(!paused || tab!=="引進試算" || current!==candidate || current.site!==site)return;
          if(choice)candidate={species:choice,site,party};
          else current.studySpecies=false;
          render();
        });
        return;
      }
      action("比較兩天營運",()=>{current.studySpecies=true;render()});
      p.textContent = "同址比較 · "+(party==="一對" ? "雌雄一對" : "單隻"+party)+"\n比較相同體型類別的引進條件，點地圖可換位置。試算不扣款。";
      action("返回原試算",()=>{current.compareSpecies=false;render()});
      for(const row of siteSpecies(w,species,site,party)){
        const label=document.createElement("h3");
        label.textContent=row.title;
        section.append(label);
        const detail=document.createElement("p");
        detail.textContent=row.lines?.join("\n") ?? row.issue ?? "無法引進";
        section.append(detail);
        if(row.lines)action("試算"+row.species,()=>{
          if(!paused || tab!=="引進試算" || current!==candidate || current.site!==site)return;
          candidate={species:row.species,site,party};
          render();
        },row.species===species);
      }
      return;
    }
    const plan=site===undefined?undefined:admission(w,species,site,party,side,second);
    p.textContent="成體引進試算 · 已暫停，尚未扣款\n"+
      (plan?.lines?.join("\n")??(species+" · "+catalog[species].domain+" · 每隻 $"+catalog[species].cost+
        "\n"+(plan?.issue??"點選地圖上的落腳處。一對會在同區尋找第二格。")));
    if(current.compact && plan?.next){
      shoreMark=mark(v,[...plan.places,...plan.expansion,...plan.wall],{changed:plan.places,errors:new Map(),wall:plan.wall});
      p.textContent=plan.lines[0]+(plan.expansion.length?" · "+work+" "+plan.expansion.length+" 格":"");
      action("展開試算",()=>{current.compact=false;render();});
      action("取消並返回圖鑑",()=>{tab="圖鑑";render();});
      return;
    }
    for(const mode of ["雌","雄","一對"] as const){
      action(mode==="一對"?"雌雄一對":"單隻"+mode,()=>{
        current.party=mode;delete current.side;delete current.second;render();
      },mode===party).setAttribute("aria-pressed",String(mode===party));
    }
    if(site!==undefined && side===undefined && second===undefined)
      action("同址比較物種",()=>{current.compareSpecies=true;render()});
    if(plan?.next){
      shoreMark=mark(v,[...plan.places,...plan.expansion,...plan.wall],{changed:plan.places,errors:new Map(),wall:plan.wall});
      if(side===undefined)action("比較兩天取食",()=>{current.expand=false;current.split=false;tab="取食比較";render();});
      if(side===undefined&&party==="一對"&&catalog[species].domain==="陸地")
        action("比較分開落腳",()=>{current.expand=false;current.split=true;tab="取食比較";render();});
      if(["水生","陸地"].includes(catalog[species].domain) && (plan.gap||side!==undefined))
        action("比較"+work+"與取食",()=>{current.expand=true;current.split=false;tab="取食比較";render();});
      if(side!==undefined)action("移除"+work,()=>{delete current.side;render();});
      action("收合看位置",()=>{current.compact=true;render();});
      const source=JSON.stringify(w);
      action((side===undefined?"確認引進 $":"確認"+work+"及引進 $")+plan.cost,()=>{
        if(!paused||tab!=="引進試算"||candidate!==current||site!==current.site||party!==current.party||side!==current.side||second!==current.second)return;
        if(JSON.stringify(w)!==source){render();note("園況已變動，請重新確認");return;}
        if(!approveTrees(plan.next))return;
        edits.clear();
        w=plan.next;
        focusIndex=w.animals.indexOf(plan.added[0]);
        v.rebuild();
        v.focus(plan.added[0].id,plan.added[1]?.id);
        tab="";render();
        note((plan.expansion.length?"已"+work+" "+plan.expansion.length+" 格 · ":"")+"已引進"+species+" "+plan.added.length+" 隻 · 園區已暫停");
      },true);
    } else if(site!==undefined)shoreMark=mark(v,[site],{changed:[],errors:new Map([[site,"無法引進"]])});
    if(site!==undefined)action("重新選址",()=>{delete current.site;delete current.side;delete current.second;render();});
    action("取消並返回圖鑑",()=>{tab="圖鑑";render();});
  } else if (tab === "施工補給" && pendingRisk) {
    const { tile, selected, risk, source } = pendingRisk;
    note("施工預覽 · 尚未扣款");
    const { lost, repair, cost } = risk;
    const doors = repair.changes.map(c => c.tile);
    const combined = !repair.blocked.length && doors.length > 0;
    const cells = [tile, ...lost, ...(combined ? doors : [])];
    shoreMark = mark(v, cells, { changed: [tile], errors: new Map(lost.map(n => [n, "中斷"])) });
    p.textContent = "補給將中斷 · 已暫停\n黃框 " + plotName(tile) + " " + selected +
      " $" + cost + "\n紅框 " + lost.map(n => w.land[n].type + " " + plotName(n)).join("、") +
      " 將無法送貨。" + (combined
        ? "\n可將 " + doors.map(plotName).join("、") + " 的圍欄改為工作門，另付 $" + repair.cost + "，維持配送。"
        : "\n" + repair.reason + "。可先另闢補給通道。");
    const commit = (next: World, intact: boolean) => {
      if (tab !== "施工補給" || !paused || source !== JSON.stringify(w)) return;
      if(!approveTrees(next))return;
      edits.record(w, source, next);
      applyLayout(next, intact ? "施工完成，補給通路已保留" : "補給中斷 · 營運 → 員工與後勤 → 補給通道檢查");
      audio.build();
    };
    action("取消施工", () => { tab = ""; render(); note("已取消，沒有扣款"); });
    if (combined) action("施工並加門 $" + (cost + repair.cost), () => commit(repair.draft, true));
    action("接受斷路，僅施工 $" + cost, () => commit(risk.draft, false));
  } else if (choices[tab]) {
    p.textContent =
      tab === "建造"
        ? "從入口鋪步道，連接觀景臺、茶屋。臺旁三格內需有動物。路線施工可鋪員工道、跨水棧橋。"
        : tab === "照護"
          ? "各物種請分區。猛禽在相鄰草地短飛，喝水需同高池岸。魚類需兩格相連的同高池塘，岸邊放同高食臺，多尾請分散投餌。史前動物為推測重建。"
          : "選工具後點地面，按「完成」收起工具。";
    if (tab === "建造")
      action("路線施工", () => {
        if (!paused) $("#pause").click();
        v.focus();
        focusIndex = -1;
        tool = null;
        tab = "路線施工";
        render();
      });
    if(tab==="照護"||tab==="建造")action("樹棲攀爬架",()=>{
      if(!paused)$("#pause").click();
      tab="樹棲攀爬架";tool=null;render();
    });
    if (tab === "照護" || tab === "建造")
      action("棲地富化", () => {
        if (!paused) $("#pause").click();
        tool = null;
        tab = "棲地富化";
        render();
      });
    if (tab === "照護") {
      for (const young of [false, true]) {
        const toggle = action(
          young ? "引進幼體" : "引進成體",
          () => {
            juvenile = young;
            render();
          },
          juvenile === young,
        );
        toggle.setAttribute("aria-pressed", String(juvenile === young));
      }
      for (const choice of [undefined, "雌", "雄"] as const) {
        action(
          choice ? "引進" + choice + "性" : "自動性別",
          () => {
            preference = choice;
            render();
          },
          preference === choice,
        ).setAttribute("aria-pressed", String(preference === choice));
      }
      if (juvenile)
        p.textContent = "幼體已能自行覓食，較常進食與休息。" + p.textContent;
    }
    if (tab === "地景")
      action("區域筆刷", () => {
        if (!paused) $("#pause").click();
        tool = null;
        v.focus();
        focusIndex = -1;
        tab = "區域筆刷";
        render();
      });
    if (tab === "照護") section.append(document.createElement("hr"));
    if (tab === "建造")
      for (const kind of ["茶屋", "禮品店", "驛站"] as const) action("模組"+kind, () => {
        workshopKind = kind;
        if (!paused) $("#pause").click();
        v.focus();
        focusIndex = -1;
        tool = null;
        tab = "模組茶屋";
        render();
      });
    if (tab === "建造" && w.land[67].type==="觀景臺" && w.land[48].type==="茶屋")
      action("雙岸擴建",()=>{
        if(!paused)$("#pause").click();
        tool=null;
        tab="雙岸擴建";
        render();
      });
    if (tab === "建造")
      action("樹冠猴園", () => {
        if(!paused)$("#pause").click();
        tool=null;tab="樹冠猴園";render();
      });
    if (tab === "建造")
      action("雙岸羚谷", () => {
        if(!paused)$("#pause").click();
        tool=null;
        tab="雙岸羚谷";
        render();
      });
    if (tab === "建造")
      action("八區藍圖", () => {
        tab = "藍圖";
        render();
      });
    if (tab === "建造")
      action("二疊紀藍圖", () => {
        tab = "古林";
        render();
      });
    if (tab === "建造")
      action("雙狐繁育園", () => {
        tab = "狐園";
        render();
      });
    let filter: ReturnType<typeof rosterFilter> | undefined;
    for (const t of choices[tab]) {
      const species=Object.hasOwn(catalog,t)?t as keyof typeof catalog:undefined;
      if(species && !filter) filter=rosterFilter(section,searchState);
      const button=action(
        t + " $" + toolCost(t),
        () => {
          tool = t;
          if(isVenue(t)){gridOn=true;lotSelection=-1;deepLot=t!=="觀景臺"}
          if(gridOn && isEdit(t) && !paused)$("#pause").click();
          grid?.clear();
          syncGrid();
          section.hidden = true;
          note(
            gridOn&&isEdit(t)?"綠可建 · 紅受限 · 橙清樹。點一格看原因，再點施工。":t === "工作門"
              ? "點圍欄改建工作門，兩側留通道"
              : "使用 " + t + " · 請點園地",
          );
        },
        tool === t,
      );
      if(species)filter!.items.set(button,species);
    }
    filter?.update();
    if (tab === "建造" || tab === "地景") {
      section.append(document.createElement("hr"));
      action("自訂藍圖", () => {
        if (!paused) $("#pause").click();
        v.focus();
        focusIndex = -1;
        tab = "自訂藍圖";
        tool = null;
        render();
      });
      if (paused) {
        const available = edits.available(w);
        for (const op of ["undo", "redo"] as const) {
          const label = op === "undo" ? "撤銷" : "重做";
          action(label, () => {
            const next = paused && edits.step(w, op);
            if (next) applyLayout(next, "已" + label + "施工與費用");
            else render();
          }).disabled = !available[op];
        }
      }
      const tip = document.createElement("p");
      tip.textContent = paused
        ? "暫停時可撤銷逐格施工與自訂藍圖。繼續、切園或其他營運操作後會清除紀錄。"
        : "先按暫停再施工，可撤銷與重做。開啟自訂藍圖會暫停。";
      section.append(tip);
    }
  } else if(tab==="雙岸擴建"){
    lodgePanel(w,p,action,(next)=>{
      if(!approveTrees(next))return;
      edits.record(w,JSON.stringify(w),next);
      applyLayout(next,"氣球與旅宿已開放，營運可檢修與調價");
      audio.build();
    },()=>{tab="建造";render();});
  } else if(tab==="樹冠猴園"){
    grovePanel(w,p,action,next=>{
      if(!paused||tab!=="樹冠猴園")return;
      if(!approveTrees(next))return;
      edits.record(w,JSON.stringify(w),next);
      applyLayout(next,"樹冠猴園完工 · 請至營運開園並繼續");
      audio.build();
    },()=>{tab="建造";render()});
  } else if(tab==="雙岸羚谷"){
    riverPanel(w,p,action,(next)=>{
      if(!approveTrees(next))return;
      edits.record(w,JSON.stringify(w),next);
      applyLayout(next,"雙岸羚谷完工 · 請至營運開園並繼續");
      audio.build();
    },()=>{tab="建造";render();});
  } else if (tab === "路線施工") {
    roads.open();
  } else if (tab === "區域筆刷") {
    brush.open();
  } else if (tab === "模組茶屋") {
    workshop.open(workshopKind);
  } else if (tab === "自訂藍圖") {
    drafts.open();
  } else if (tab === "藍圖" || tab === "古林" || tab === "狐園") {
    const ancient = tab === "古林";
    const foxPark = tab === "狐園";
    const route = foxPark ? remainingDens(w) : ancient ? coalForest : phases;
    const stage = nextPhase(w, route);
    p.textContent = stage
      ? foxPark
        ? "雙狐繁育園 · 從空地開始。赤狐與北極狐各一對，每區設兩座食臺和兩處水源。請先聘補給員、開園，再到營運的「繁育與家譜」配對。"
        : ancient
          ? "二疊紀古林 · 兩期四區。從空地開始，與八區藍圖共用地塊。各區有工作門、飲水岸和食臺。"
          : "每期含兩座圍場、動物及配套。首期另含茶屋與第二尾錦鯉。"
      : foxPark
        ? "雙狐繁育園已建成"
        : ancient
          ? "二疊紀四區已建成"
          : "八區已建成";
    if (foxPark && route !== foxDens) p.textContent = "續建雙狐繁育園 · 保留已完成的相符設施，只收取缺少的部分。將引進赤狐與北極狐各一對。";
    if (stage) {
      const funds = document.createElement("p");
      funds.id = "phaseFunds";
      section.append(funds);
      refreshCare = () => {
        const { balance, cycle } = budget(w, stage);
        const text =
          (balance < 0 ? "還差 $" + -balance : "完工餘額 $" + balance) +
          " · 每 10 秒支出 $" +
          cycle +
          "（完工後，不含送貨）" +
          (balance >= 0 && balance < cycle + deliveryPrice(w)
            ? "\n餘額不足一期維護與一次送貨"
            : "");
        if (funds.textContent !== text) funds.textContent = text;
      };
      refreshCare();
      const warning = document.createElement("p");
      section.append(warning);
      warning.hidden = true;
      action("興建第 " + (stage.index + 1) + " 期 · $" + stage.cost, () => {
        const result = expand(w, stage.index, !foxPark && juvenile, route);
        if (!result.world) {
          warning.hidden = result.error.startsWith("資金不足");
          warning.textContent = result.error;
          section.scrollTop = 0;
          return;
        }
        if(!approveTrees(result.world))return;
        audio.clear();
        w = result.world;
        v.focus();
        v.rebuild();
        focusIndex = -1;
        tool = null;
        tab = "";
        render();
        note(
          w.open
            ? "展區已擴建，請至營運查看客流"
            : "已建成 · 請到營運聘請補給員並開園",
        );
      });
      if (!foxPark)
        action(
          juvenile ? "左區首隻幼體" : "全成體",
          () => {
            juvenile = !juvenile;
            render();
          },
          juvenile,
        );
    }
    for (const row of route) {
      const el = document.createElement("div");
      el.className = "phase" + (stage === row ? " current" : "");
      for (const label of [
        row.left,
        String(row.index + 1),
        row.right,
        row.index < (stage?.index ?? route.length) ? "已建" : "$" + row.cost,
      ]) {
        const cell = document.createElement("span");
        cell.textContent = label;
        el.append(cell);
      }
      section.append(el);
    }
    action("門票設定", () => {
      tab = "票價";
      render();
    });
    action("返回建造", () => {
      tab = "建造";
      render();
    });
  } else if (tab === "試算") {
    closeForecast = forecastPanel(w, p, action, () => {
      tab = "票價";
      render();
    });
  } else if (tab === "物種招客") {
    refreshCare=marketingPanel(w,p,action,()=>{tab="票價";render()},()=>edits.clear());
  } else if (tab === "票價") {
    p.id = "pricing";
    updatePricing();
    action("物種招客",()=>{tab="物種招客";render()});
    action("試算 60 秒收支", () => {
      tab = "試算";
      render();
    });
    for (const fee of fares)
      action(
        "門票 $" + fee,
        () => {
          w.pricing.fee = fee;
          render();
        },
        fee === w.pricing.fee,
      ).setAttribute("aria-pressed", String(fee === w.pricing.fee));
    action("返回營運", () => {
      tab = "營運";
      render();
    });
  } else if (tab === "離園回饋") {
    p.id = "feedback";
    let last: unknown;
    refreshCare = () => {
      const latest = w.reviews.at(-1);
      if (p.textContent && latest === last) return;
      last = latest;
      p.textContent = feedback(w.reviews);
    };
    refreshCare();
    for (const dest of ["展區客流", "茶屋調度", "返回營運"])
      action(dest, () => {
        tab =
          dest === "展區客流" ? "客流" : dest === "返回營運" ? "營運" : dest;
        render();
      });
  } else if (tab === "營運圖") {
    refreshCare = serviceMap(
      w,
      p,
      action,
      (i) => {
        focusIndex = -1;
        v.visitSite(i);
        tab = "";
        render();
        note(w.land[i].type + " · " + (x(i) + 1) + "," + (z(i) + 1));
      },
      () => {
        tab = "營運";
        render();
      },
    );
  } else if(tab==="樹棲攀爬架"){
    const look=(n:number)=>{
      tab="";tool=null;focusIndex=-1;
      v.visitSite(n,true);render();
    };
    canopyPanel(w,p,action,
      (label,choose)=>{tool="車站";stationPick=choose;v.focus();focusIndex=-1;section.hidden=true;note(label)},
      (next,n)=>{
        if(!paused||tab!=="樹棲攀爬架")return;
        if(!approveTrees(next))return;
        edits.record(w,JSON.stringify(w),next);
        applyLayout(next,"樹棲設施已更新 · 暫停中可從建造撤銷");
        look(n);audio.build();
      },look,()=>{tab="建造";render()});
  } else if (tab === "棲地富化") {
    const observeSite = (p: number) => {
      tab = "";
      tool = null;
      v.focus();
      focusIndex = -1;
      v.cam.target.copyFrom(v.position(p));
      v.cam.target.y += 0.43;
      v.cam.radius = 6.4;
      v.cam.alpha = 0.62;
      v.cam.beta = 1.18;
      render();
    };
    enrichmentPanel(
      w,
      p,
      action,
      (label, choose) => {
        tool = "車站";
        stationPick = choose;
        v.focus();
        focusIndex = -1;
        section.hidden = true;
        note(label);
      },
      (next, p, setting) => {
        if (!paused || tab !== "棲地富化") return;
    if (!approveTrees(next)) return;
        edits.record(w, JSON.stringify(w), next);
        if (setting) {
          w = next;
          render();
          return;
        }
        applyLayout(next, "富化施工完成 · 暫停中可從建造撤銷");
        observeSite(p);
        audio.build();
      },
      observeSite,
      () => {
        tab = "照護";
        render();
      },
    );
  } else if (tab === "隨車觀景") {
    const active = drivePanel(w, driveVehicle, v, access.reduced(), p, action, () => {
      tab = driveVehicle;
      render();
    }, note, () => edits.clear());
    leaveDrive = active.leave;
    refreshCare = active.update;
  } else if (tab==="觀光船"){
    refreshCare=boatPanel(w,p,action,()=>{tab="營運";render()},()=>{edits.clear();render()},
      id=>{tab="";tool=null;focusIndex=id;v.focus(id);render()},
      (label,choose)=>{tool="車站";stationPick=choose;v.focus();focusIndex=-1;section.hidden=true;note(label)},
      note,next=>{
        if(!approveTrees(next))return;edits.clear();applyLayout(next,!next.boat?.line?"已拆除碼頭":next.boat.line.pavilion!==undefined?"候船廊完工":w.boat?.line?"已拆除候船廊":"碼頭完工");audio.build();
        tab="觀光船";render();
      });
  } else if (tab==="繫留氣球"){
    refreshCare=balloonPanel(w,p,action,()=>{tab="營運";render()},()=>{edits.clear();render()},
      (id)=>{tab="";tool=null;focusIndex=id;v.focus(id);render()},
      (label,choose)=>{tool="車站";stationPick=choose;v.focus();focusIndex=-1;section.hidden=true;note(label)},
      note,(next)=>{
        if(!approveTrees(next))return;edits.clear();applyLayout(next,next.balloon?.line?"繫留坪完工":"已拆除繫留坪");audio.build();
        tab="繫留氣球";render();
      });
  } else if (tab === "纜車") {
    if (w.cable?.line) action("纜車駕駛", () => {
      driveVehicle = "纜車";
      tab = "隨車觀景";
      render();
    });
    refreshCare = cablePanel(
      w,
      p,
      action,
      () => {
        tab = "營運";
        render();
      },
      () => {
        edits.clear();
        render();
      },
      (id) => {
        tab = "";
        tool = null;
        focusIndex = id;
        v.focus(id);
        render();
      },
      (label, choose) => {
        tool = "車站";
        stationPick = choose;
        v.focus();
        focusIndex = -1;
        section.hidden = true;
        note(label);
      },
      note,
    );
  } else if (tab === "接駁") {
    if (w.transport?.line) action("接駁駕駛", () => {
      driveVehicle = "接駁";
      tab = "隨車觀景";
      render();
    });
    const bayLayout=()=>w.transport?.line?.track.map(p=>w.land[p].rear).filter(q=>q!==undefined).join(",")??"";
    const oldBays=bayLayout();
    refreshCare = ridePanel(
      w,
      p,
      action,
      () => {
        tab = "營運";
        render();
      },
      () => {
        if(oldBays!==bayLayout())v.rebuild();
        edits.clear();
        render();
      },
      () => {
        tab = "";
        tool = null;
        focusIndex = -3;
        v.focus(-3);
        render();
      },
      (label, choose) => {
        tool = "車站";
        stationPick = choose;
        v.focus();
        focusIndex = -1;
        section.hidden = true;
        note(label);
      },
      note,
    );
  } else if (tab === "環境清潔") {
    refreshCare=cleaningPanel(w,p,action,()=>{tab="營運";render()},tile=>{
      tab="";tool=null;
      if (tile===undefined){v.focus(-8);focusIndex=-8}
      else {v.visitSite(tile);focusIndex=-1}
      render();
    });
  } else if(tab==="門店試算" && paused){
    closeForecast=siteStudyPanel(w,shopRole,p,action,()=>{tab="員工班表";render()},next=>{
      if(!paused||tab!=="門店試算")return;
      if(!approveTrees(next))return;
      edits.record(w,JSON.stringify(w),next);
      applyLayout(next,"門店方案已套用 · 暫停時可從建造撤銷");
    });
  } else if (tab === "員工班表") {
    refreshCare=shiftsPanel(w,p,action,()=>{tab="營運";render()},()=>{tab="員工管理";render()},()=>edits.clear(),role=>{
      if(!paused)$("#pause").click();
      shopRole=role;
      tab="門店試算";
      render();
    });
  } else if (tab === "員工管理") {
    refreshCare = personnelPanel(
      w,
      p,
      action,
      () => {
        tab = "營運";
        render();
      },
      (id) => {
        tab = "";
        tool = null;
        v.focus(id);
        focusIndex = id;
        render();
      },
    );
  } else if (tab === "園區診療站") {
    refreshCare=clinicPanel(w,p,action,()=>{tab="獸醫";render()},
      next=>{if(!approveTrees(next))return;edits.clear();applyLayout(next,"施工完成");audio.build();tab="園區診療站";render()},
      n=>{v.visitSite(n,true);focusIndex=-1;tab="";render();note("園區診療站 · 藥房")},
      (label,choose)=>{tool="車站";stationPick=choose;v.focus();focusIndex=-1;section.hidden=true;note(label)},
      ()=>edits.clear());
  } else if (tab === "巡診通路" && accessPatient !== undefined) {
    const id = accessPatient, source = JSON.stringify(w);
    const { path, doors, draft, cost, reason, outside, added, booked } = visitQuote(w,id);
    const end = path.at(-1);
    if (end !== undefined) {
      shoreMark = mark(v,path,{changed:doors,wall:doors.includes(end)?[]:[end],errors:new Map()});
    }
    p.textContent = "巡診通路 · #" + id + " · 已暫停" +
      (end === undefined ? "" : "\n入口至診察點 " + plotName(end) + " · " + (path.length-1) + " 格") +
      (doors.length ? "\n黃框圍欄改工作門 " + doors.map(plotName).join("、") + " · 共 $" + cost : "") +
      (reason ? "\n" + reason : "") +
      (outside ? "\n個體在" + (w.workzones?.獸醫?"自訂":w.vet!.zone) + "工作區外。切換全園會影響後續所有派工，現有出診不變。" :
        added.length ? "\n加門後可新增水質受損預約 " + added.length + " 隻 · #" + added.slice(0,6).join("、#") + (added.length>6?" 等":"") :
        "\n出診仍受值班和動物位置影響。");
    const back = () => { vetSelection=id; tab="獸醫"; render(); };
    const current = () => {
      if (!paused || tab !== "巡診通路" || accessPatient !== id) return false;
      if (JSON.stringify(w) !== source) { render(); note("園況已變動，請重新確認"); return false; }
      return true;
    };
    if (outside) action("切換全園並重算",()=>{
      if (!current()) return;
      resetWorkzone(w,"獸醫");
      edits.clear();
      render();
      note("工作區已改為全園，取消施工仍保留此設定");
    });
    const commit = (next: World, label: string) => {
      if (!current()) return;
      if(!approveTrees(next))return;
      edits.record(w,source,next);
      applyLayout(next,label);
      audio.build();
      back();
    };
    if (draft && !outside) action("確認加門 $" + cost, () =>
      commit(draft,"已接通 · 請確認預約，暫停時可在建造撤銷"),true);
    if (booked) action("加門並預約 " + added.length + " 隻 $" + cost, () =>
      commit(booked,"已接通並新增 " + added.length + " 筆預約，暫停時可在建造撤銷"));
    if (end !== undefined) action("查看診察點",()=>v.visitSite(end));
    action(draft ? "取消施工" : "返回個體",back);
  } else if (tab === "獸醫") {
    refreshCare = vetPanel(
      w,
      p,
      action,
      () => {
        tab = "營運";
        render();
      },
      (id) => {
        focusIndex = w.animals.findIndex((a) => a.id === id);
        v.focus(id);
        tab = "";
        render();
        if (id === -4) note("獸醫 · 巡診與治療");
      },
      vetSelection,
      () => { tab="園區診療站"; render(); },
      id => {
        if (!paused) $("#pause").click();
        accessPatient=id;
        tab="巡診通路";
        tool=null;
        focusIndex=-1;
        v.focus();
        render();
      },
    );
    vetSelection = undefined;
  } else if (tab === "事故調查") {
    refreshCare = incidentsPanel(w, p, action, next => { tab=next; render(); }, () => edits.clear());
  } else if(tab==="分區避難"){
    refreshCare=shelterPanel(w,p,action,()=>{tab="安全中心";render()},
      build=>{edits.clear();if(build){v.rebuild();audio.build()}},
      n=>{v.visitSite(n,true);focusIndex=-1;tab="";render();note("避難處 · 現場")},
      (label,choose)=>{tool="車站";stationPick=choose;v.focus();focusIndex=-1;section.hidden=true;note(label)});
  } else if(tab==="水閘救援站"){
    sluicePanel(w,p,action,next=>{
      if(!paused||tab!=="水閘救援站")return;
      if(!approveTrees(next))return;
      edits.record(w,JSON.stringify(w),next);
      applyLayout(next,next.watch?.sluice?"水閘已啟用 · 安全中心可封園演練":"水閘與緩衝池已拆除，保留岸站通道");
      audio.build();
      if(next.watch?.sluice)v.visitSite(next.watch.sluice.door,true);
    },()=>{tab="安全中心";render()});
  } else if (tab === "安全中心") {
    refreshCare = safetyPanel(
      w,
      p,
      action,
      () => {
        tab = "營運";
        render();
      },
      (id) => {
        focusIndex = w.animals.findIndex((a) => a.id === id);
        v.focus(id);
        tab = "";
        render();
        if (id === -2) note("保全 · 巡查與救援");
      },
      () => { tab="事故調查"; render(); },
      () => { tab="分區避難"; render(); },
      () => { if(!paused)$("#pause").click(); tab="水閘救援站";render(); },
    );
  } else if (tab === "水電") {
    refreshCare = utilityPanel(w, p, action, () => {
      tab = "營運";
      render();
    });
  } else if (tab === "雨水排水") {
    refreshCare=drainagePanel(w,p,action,next=>{tab=next;render()},tile=>{
      focusIndex=-1;v.visitSite(tile);tab="";render();
    },()=>edits.clear());
  } else if (tab === "氣象") {
    refreshCare = () => {
      const value =
        bulletin(w) +
        "\n" +
        hazardText(w) +
        "\n每 60 秒一天，三天一季。動物清單可查看鹿角生長和換毛。熱天加快口渴，寒天加快飢餓。夜間、降雪或暴雨時來客減半，夜間照明及冷暖設備耗電。大霧、雪、暴雨會影響接駁。";
      if (p.textContent !== value) p.textContent = value;
    };
    refreshCare();
    const respond = (fn: (world: typeof w) => string) => {
      edits.clear();
      note(fn(w));
      render();
    };
    if (w.climate)
      action(w.hazards?.enabled ? "關閉自動預警" : "開啟自動預警", () =>
        respond(toggleDisasters),
      );
    action("風暴演練 30 秒", () => respond(drill));
    action("部署防護或搶險", () => respond(protect));
    action("事故調查", () => { tab="事故調查"; render(); });
    action(w.climate ? "停止四季循環" : "啟用四季循環", () => {
      edits.clear();
      enableClimate(w);
      syncRain();
      render();
    });
    action("返回營運", () => {
      tab = "營運";
      render();
    });
  } else if (tab === "開放日") {
    const running = inSession(w);
    refreshCare = () => {
      if (running !== inSession(w)) return render();
      const label = dayReport(w);
      if (p.textContent !== label) p.textContent = label;
    };
    refreshCare();
    if (running) action("提前結束活動", () => {edits.clear();endDay(w);render()});
    else for (const cap of capacities)
      action("上限 " + cap + " 人 · $90", () => {
        const error=invite(w,cap);
        if(error)return note(error);
        edits.clear();render();
      });
    action("返回團客",()=>{tab="團客";render()});
  } else if (tab === "團客") {
    action("園區開放日",()=>{tab="開放日";render()});
    refreshCare = () => {
      const text =
        outingReport(w) +
        "\n開放後新抵達的遊客按組別購票，可於返程使用驛站。關閉後已入園者仍會走完行程。";
      if (p.textContent !== text) p.textContent = text;
    };
    refreshCare();
    action(w.parties ? "停止分組入園" : "開放分組入園", () => {
      edits.clear();
      if (w.parties) delete w.parties;
      else w.parties = true;
      render();
    });
    for (const [i, c] of w.land.entries())
      if (c.type === "驛站" && !w.inns?.sites[i] && !w.amenities?.sites[i] && w.vet?.clinic?.site!==i)
        action("查看驛站 " + (x(i) + 1) + "・" + (z(i) + 1), () => {
          v.focus();
          focusIndex = -1;
          v.cam.target.copyFrom(v.position(i));
          v.cam.radius = 8;
          v.cam.alpha = -1.5 - (c.house?.turn ?? 0) * Math.PI / 2;
          v.cam.beta = 1;
          tab = "";
          render();
          note("驛站 · 庫存 " + c.stock + " · 排隊 " + c.queue.length + " 人");
        });
    action("返回營運", () => {
      tab = "營運";
      render();
    });
  } else if (tab === "策略年鑑") {
    refreshCare = trendsPanel(w,p,action,next=>{tab=next;render();},()=>edits.clear());
  } else if (tab === "分園") {
    refreshCare = groupPanel(
      w,
      p,
      action,
      () => {
        tab = "營運";
        render();
      },
      (next) => {
        if (save("切換前")) {
          replace(next);
          note("已切換 · " + parkTitle(next));
        }
      },
      () => { if (!paused) $("#pause").click(); },
      () => { tab="策略年鑑"; render(); },
    );
  } else if (tab === "十天現金流" && paused) {
    closeForecast=cashPanel(w,p,action,()=>{tab="財務";render()},next=>{
      if (!paused || tab!=="十天現金流") return;
      if(!approveTrees(next))return;
      edits.record(w,JSON.stringify(w),next);
      applyLayout(next,"營運方案已套用 · 暫停時可從建造撤銷");
    });
  } else if (tab === "財務") {
    refreshCare = financePanel(
      w,
      p,
      action,
      () => {
        tab = "營運";
        render();
      },
      () => {
        tab = "票價";
        render();
      },
      () => {
        if (!paused) $("#pause").click();
        tab = "十天現金流";
        render();
      },
    );
  } else if (tab === "圖鑑") {
    refreshCare = fieldPanel(
      w,
      field,
      p,
      action,
      render,
      () => {
        tab = "營運";
        render();
      },
      (id) => {
        focusIndex = w.animals.findIndex((a) => a.id === id);
        v.focus(id);
        tab = "";
        render();
      },
      (escort=false) => {
        tool = escort ? "護送" : "安置";
        tab = "";
        v.focus();
        focusIndex = -1;
        render();
        note(escort ? "點選目的棲地空格 · 需有連通入口的工作門" : "點選棲地安置幼體 · 點選下方選單取消");
      },
      (species)=>{
        if(!paused)$("#pause").click();
        tool=null;focusIndex=-1;v.focus();
        candidate={species,party:"雌"};
        tab="引進試算";render();
      },
    );
  } else if (tab === "邊界演練") {
    p.textContent="雙區演練 · 左側獵食者，右側梅花鹿。兩側各有食臺、水源、工作門及觀景臺。中央 H8 尚未封閉，繼續後可能追逐受傷。選擇即施工並啟用風險管理。";
    for(const species of [...felids,"異齒龍"] as const){
      const plan=boundaryPark(w,species);
      if(!plan.world){p.textContent+="\n"+species+" · "+plan.error;continue}
      const next=plan.world;
      action(species+"與梅花鹿 $"+plan.cost,()=>{
        if(!paused||tab!=="邊界演練")return;
        if(!approveTrees(next))return;
        edits.record(w,JSON.stringify(w),next);
        applyLayout(next,"演練園完工 · 動物 → 混養管理可永久隔離");
        audio.build();
        tab="混養";render();
      });
    }
    action("返回混養",()=>{tab="混養";render()});
  } else if (tab === "隔離試算") {
    const plan=partition(w);
    p.textContent=plan.error||("封閉 "+plan.cells!.map(plotName).join("、")+" · $"+plan.cost+" · 兩側可飲水及配送\n"+plan.detail+"\n施工後全園模式 · "+plan.world!.mixing!.mode);
    if(plan.world){
      const next=plan.world;
      const snapshot=JSON.stringify(w);
      action("修築隔離圍欄 $"+plan.cost,()=>{
        if(!paused||tab!=="隔離試算"||JSON.stringify(w)!==snapshot)return note("園況已變，請重新試算");
        if(!approveTrees(next))return;
        edits.record(w,snapshot,next);
        applyLayout(next,"隔離完成 · 暫停時可從建造撤銷");
        audio.build();
      });
    }
    action("返回混養",()=>{tab="混養";render()});
  } else if (tab === "混養") {
    const redirect=action("緊急分流 $30", () => {
      const err = divert(w);
      if (err) return note(err);
      edits.clear();
      render();
    });
    const context=document.createElement("p");
    section.append(context);
    refreshCare = () => {
      redirect.hidden=!w.mixing?.alerts.length;
      const text = mixingText(w,true);
      context.hidden=redirect.hidden;
      const full=redirect.hidden?"":mixingText(w);
      if(context.textContent!==full)context.textContent=full;
      if (p.textContent !== text) p.textContent = text;
    };
    refreshCare();
    for (const mode of ["分隔", "草食共棲", "雙鱸共棲", "風險管理"] as const)
      action(
        mode,
        () => {
          const error = setMixing(w, mode);
          if (error) return note(error);
          edits.clear();
          render();
        },
        mode === (w.mixing?.mode ?? "分隔"),
      );
    if(w.mixing?.mode==="風險管理")action(w.mixing.pauseOnAlert?"關閉預警暫停":"追逐預警時暫停",()=>{
      if(!w.mixing)return;
      w.mixing.pauseOnAlert=!w.mixing.pauseOnAlert;
      edits.clear();render();
    },!!w.mixing.pauseOnAlert);
    action("追蹤獵食者與獵物",()=>{
      const pair=firstThreat(w);
      if(!pair)return note("沒有連通的獵食者與獵物");
      focusIndex=w.animals.findIndex(a=>a.id===pair.hunter);
      v.focus(pair.hunter,pair.target);
      tab="";render();
      note("混養同框 · 可暫停後至混養管理隔離");
    });
    action("隔離試算",()=>{
      if(!paused) $("#pause").click();
      tab="隔離試算";render();
    });
    if(!w.animals.length)action("雙區演練園",()=>{
      if(!paused) $("#pause").click();
      tab="邊界演練";render();
    });
    action("返回營運", () => {
      tab = "營運";
      render();
    });
  } else if (tab === "補給比較") {
    closeForecast=studyPanel(w,p,action,next=>{
      if(!paused||tab!=="補給比較")return;
      if(!approveTrees(next))return;
      edits.record(w,JSON.stringify(w),next);
      applyLayout(next,"補給方案已套用 · 暫停時可從建造撤銷");
      audio.build();
    },tile=>{
      focusIndex=-1;v.visitSite(tile);tab="";render();
    },()=>{tab="補給通道檢查";render()});
  } else if (tab === "補給通道檢查") {
    if(w.staff&&w.keeper&&w.land.some(c=>c.type==="食臺"))
      action("比較補給方案",()=>{tab="補給比較";render()});
    accessPanel(w,p,action,(next)=>{
      if(!paused||tab!=="補給通道檢查")return;
      if(!approveTrees(next))return;
      edits.record(w,JSON.stringify(w),next);
      applyLayout(next,"補給通路施工完成 · 暫停時可從建造撤銷");
      audio.build();
    },(tile,shop)=>{
      focusIndex=-1;
      v.visitSite(tile,false,shop);
      tab="";
      render();
    },()=>{tab="營運";render()});
  } else if (tab === "現場導覽") {
    refreshCare=docentPanel(w,p,action,()=>{tab="營運";render()},()=>{
      tab="";tool=null;v.focus(-9);focusIndex=-9;render();
    },()=>edits.clear());
  } else if (tab === "兩站觀察課") {
    refreshCare=coursePanel(w,p,action,()=>{tab="營運";render()},(tile)=>{
      focusIndex=-1;
      v.visitSite(tile);
      tab="";
      render();
    },()=>{edits.clear();render()});
  } else if (tab === "自訂鏡頭") {
    bookmarkPanel(p,action,v.cam,!!v.following,showShot,()=>{tab="營運";render()});
  } else if (tab === "園區熱圖" || tab === "排水熱圖") {
    refreshCare = surveyPanel(w,p,action,(next,id)=>{
      if(id!==undefined){
        focusIndex=w.animals.findIndex(a=>a.id===id);
        if(focusIndex>=0)v.focus(id);
      }
      if(next==="獸醫")vetSelection=id;
      if(next==="補給通道檢查"&&!paused)$("#pause").click();
      tab=next;
      render();
    },(tile,shade)=>{
      focusIndex=-1;
      v.visitSite(tile);
      if(shade){
        // Keep the surrounding planting cells in reach even on a narrow phone.
        v.cam.alpha=-Math.PI/2;
        v.cam.beta=.48;
        v.cam.radius=Math.max(14,12*innerHeight/innerWidth);
      }
      tab="";
      render();
    },()=>edits.clear(),tab==="排水熱圖"?"排水":"福利");
  } else if (tab === "營運") {
    if(!lesson)action(title,()=>{tab=title;render()},true);
    action("補給通道檢查",()=>{
      if(!paused)$("#pause").click();
      tab="補給通道檢查";
      render();
    });
    action("現場導覽",()=>{tab="現場導覽";render()});
    action("兩站觀察課",()=>{tab="兩站觀察課";render()});
    action("自訂鏡頭",()=>{tab="自訂鏡頭";render()});
    action("園區熱圖",()=>{tab="園區熱圖";render()});
    action("混養管理", () => {
      tab = "混養";
      render();
    });
    p.id = "report";
    const alert=action("回覆調查隊",()=>{
      const c=w.institute?.current;
      if(!c?.dig||!surveyPending(w))return;
      field={filter:"史前",species:c.species,digSite:c.dig.site};
      tab="圖鑑";render();
    },true);
    alert.id="surveyAlert";
    if (w.expedition)
      action(
        "旅程目標",
        () => {
          tab = "旅程";
          render();
        },
        true,
      );
    updateReport();
    action(w.training?.hidden ? "重開實習手冊" : "實習手冊", () => {
      tab = "實習";
      render();
    });
    action("圖鑑與研究", () => {
      field = { filter: "全錄" };
      tab = "圖鑑";
      render();
    });
    action("自然導覽", startTour).disabled = w.animals.length === 0;
    action("多園區", () => {
      edits.clear();
      tab = "分園";
      render();
    });
    action("即時營運圖", () => {
      tab = "營運圖";
      render();
    });
    action("福利巡查", () => {
      tab = "巡查";
      render();
    });
    action("繁育與家譜", () => {
      tab = "家譜";
      render();
    });
    action("門票設定", () => {
      tab = "票價";
      render();
    });
    action("觀光船",()=>{tab="觀光船";render()});
    action("繫留氣球",()=>{tab="繫留氣球";render()});
    action("雲谷纜車", () => {
      tab = "纜車";
      render();
    });
    action("遊園接駁", () => {
      tab = "接駁";
      render();
    });
    action("環境清潔",()=>{tab="環境清潔";render()});
    action("員工班表",()=>{tab="員工班表";render()});
    action("員工管理", () => {
      tab = "員工管理";
      render();
    });
    action("獸醫巡診", () => {
      tab = "獸醫";
      render();
    });
    action("安全中心", () => {
      tab = "安全中心";
      render();
    });
    action("水電管網", () => {
      tab = "水電";
      render();
    });
    action("合約與捐款", () => {
      tab = "合約與捐款";
      render();
    });
    action("帳本與貸款", () => {
      tab = "財務";
      render();
    });
    action("林間旅宿",()=>{tab="林間旅宿";render()});
    action("餐飲與衛生站",()=>{tab="餐飲與衛生站";render()});
    action("團體與驛站", () => {
      tab = "團客";
      render();
    });
    action("展區客流", () => {
      tab = "客流";
      render();
    });
    action("離園回饋", () => {
      tab = "離園回饋";
      render();
    });
    action("禮品店營運", () => {
      tab = "禮品店營運";
      render();
    });
    action("茶屋調度", () => {
      tab = "茶屋調度";
      render();
    });
    action("雨水排水",()=>{tab="雨水排水";render()});
    action("園區氣象", () => {
      tab = "氣象";
      render();
    });
    action("陣雨", () => {
      if (w.rainUntil) return note("正在降雨，可選擇提早放晴");
      const wet = v.weather();
      audio.weather(wet);
      note(wet ? "預覽陣雨" : "雨停了");
    });
    const event = action(
      w.rainUntil ? "提早放晴" : "降雨 90 秒",
      () => {
        if (w.rainUntil) stopRain(w);
        else w.rainUntil = w.time + showerTicks;
        syncRain();
        render();
        note(w.rainUntil ? "降雨中 · 動物尋蔭，半水棲動物入水" : "雨停了");
      },
      !!w.rainUntil,
    );
    event.id = "shower";
    const sound = action(
      "環境音",
      () => {
        try {
          const on = audio.toggle();
          sound.classList.toggle("on", on);
          sound.setAttribute("aria-pressed", String(on));
          slider.hidden = !on;
          note(on ? "環境音已開啟" : "環境音已關閉");
        } catch {
          note("此裝置暫時無法播放環境音");
        }
      },
      audio.enabled,
    );
    sound.setAttribute("aria-pressed", String(audio.enabled));
    const slider = document.createElement("label"),
      volume = document.createElement("input"),
      amount = document.createElement("span");
    slider.className = "mix";
    slider.hidden = !audio.enabled;
    volume.type = "range";
    volume.setAttribute("aria-label", "音效音量");
    volume.step = "5";
    volume.value = String(audio.level);
    amount.textContent = audio.level + "%";
    volume.oninput = () => {
      if (!access.volume(volume.valueAsNumber)) note("音量設定僅本次有效");
      amount.textContent = audio.level + "%";
    };
    slider.append("音量", volume, amount);
    section.append(slider);
    action(w.open ? "暫停入園" : "開園", () => {
      if (w.watch?.incident) return note("救援中，請等待保全返回入口");
      w.open = !w.open;
      note(w.open ? "霧溪谷 · 開園中" : "霧溪谷 · 休園中");
      render();
    });
    action("入口倉",()=>{tab="入口倉";render()});
    action(w.staff ? "停止自動補給" : "聘請補給員", () => {
      if(w.depot?.relay){note("請先完成站間調撥或退貨");return;}
      hire(w, !w.staff);
      render();
    });
    if (w.staff) {
      action("補給排程", () => {
        tab = "補給排程";
        render();
      });
      action("指定補貨", () => {
        tab = "";
        tool = "派工";
        section.hidden = true;
        note("點食臺、驛站、茶屋或禮品店，送達扣 $"+deliveryPrice(w));
      });
      action("跟拍補給員", () => {
        tab = "";
        tool = null;
        v.focus(-1);
        focusIndex = -2;
        render();
      });
    }
    const controls = new Map<number, HTMLButtonElement>();
    for (const index of [3, 0, 1, 2]) {
      const label = presets[index].name;
      const button = action(
        label,
        () => {
          v.quality(index);
          const saved = rememberQuality(index);
          note(
            "畫質 · " +
              label +
              (index === 3 ? " · 降低場景解析度" : "") +
              (saved ? "" : " · 僅本次"),
          );
          for (const [id, control] of controls) {
            control.classList.toggle("on", id === index);
            control.setAttribute("aria-pressed", String(id === index));
          }
        },
        v.setting === index,
      );
      button.setAttribute("aria-pressed", String(v.setting === index));
      controls.set(index, button);
    }
    action("效能實測",()=>{tab="效能實測";render()});
    action("建園指引", () => {
      tab = "指引";
      render();
    });
    action("動物清單", () => {
      tab = "個體";
      render();
    });
  } else if(tab==="站間調撥"){
    refreshCare=relayPanel(w,p,action,()=>{tab="入口倉";render()},()=>edits.clear(),n=>v.visitSite(n,true));
  } else if(tab==="分倉互調"){
    refreshCare=branchRunPanel(w,p,action,()=>{tab="入口倉";render()},()=>{tab="站間調撥";render()},()=>edits.clear(),followCourier);
  } else if(tab==="食材配送"){
    refreshCare=mealRunPanel(w,p,action,()=>{tab="加強餐食材";render()},()=>edits.clear(),i=>v.visitSite(i,true),followCourier);
  } else if(tab==="加強餐食材"){
    action("食臺配送",()=>{tab="食材配送";render()});
    refreshCare=pantryPanel(w,p,action,()=>{tab="入口倉";render()},()=>edits.clear());
  } else if(tab==="入口倉"){
    action("加強餐食材",()=>{tab="加強餐食材";render()});
    action("分倉互調",()=>{tab="分倉互調";render()});
    action("站間調撥",()=>{tab="站間調撥";render()});
    refreshCare=depotPanel(w,p,action,()=>{tab="營運";render()},()=>edits.clear(),()=>{
      focusIndex=-1;v.visitSite(7,true);tab="";render();
    });
  } else if (tab === "補給排程") {
    refreshCare = supplyPanel(
      w,
      p,
      action,
      () => {
        tab = "營運";
        render();
      },
      note,
    );
  } else if(tab==="生命紀念簿"){
    if (w.life?.started !== undefined && memorialId === undefined)
      action("安寧訪視", () => {
        refreshCare = farewellPanel(w,section,p,action,()=>showMemorial(),attendCritical,()=>{
          vetSelection=undefined;
          tab="獸醫";
          render();
        });
      });
    refreshCare = memorialPanel(w, section, p, action, showMemorial, () => {
      tab = "家譜";
      render();
    }, attendCritical, () => {
      if (!paused) $("#pause").click();
      tab = "急診試算";
      render();
    }, memorialId);
  } else if (tab === "急診試算" && paused) {
    closeForecast = triagePanel(w, p, action, showMemorial, attendCritical, () => {
      vetSelection = undefined;
      tab = "獸醫";
      render();
    }, note);
  } else if (tab === "擴池") {
    const subject = w.animals[focusIndex];
    if (!paused || !subject) { tab = ""; render(); return; }
    const source = JSON.stringify(w);
    const plan = pondPlan(w, subject.id, shoreSide);
    const next = plan.next;
    p.textContent = subject.species + " #" + subject.id + " · 繁育擴池 $" + plan.cost +
      "\n優先往" + ["北","東","南","西"][shoreSide] + "岸延伸，保留現有補給通道。";
    if (next) {
      const cells = plan.cells;
      p.textContent += "\n黃框 " + cells.length + " 格 · " + cells.map(plotName).join("、") +
        "\n餘額 $" + next.cash + " · " + (plan.distance ?
        "最遠游 " + plan.distance + " 格到食臺旁" : "請確認食臺庫存") +
        "。完工後另行配對。";
      v.focus();
      const center = v.position(cells[0]).clone();
      for (const cell of cells.slice(1)) center.addInPlace(v.position(cell));
      center.scaleInPlace(1 / cells.length);
      v.cam.target.copyFrom(center);
      v.cam.beta = .45;
      v.cam.alpha = Math.PI / 2;
      const spread = Math.max(...cells.map(c => v.position(c).subtract(center).length()));
      v.cam.radius = Math.min(72, (spread + 4) * (innerWidth < innerHeight ? 5 : 3.8));
      // North-up pond preview. Leave the lower part of a portrait screen for costs.
      if (innerWidth < innerHeight)
        v.cam.target.z += 0.46 * v.cam.radius * Math.tan(v.cam.fov / 2) / Math.cos(v.cam.beta);
      shoreMark = mark(v,cells);
      action("確認擴池 $" + plan.cost, () => {
        if (!paused || tab !== "擴池" || source !== JSON.stringify(w)) return;
        if(!approveTrees(next))return;
        edits.record(w,source,next);
        applyLayout(next,"擴池完成 · 暫停時可在建造撤銷");
        audio.build();
        focusIndex = w.animals.findIndex(b=>b.id===subject.id);
        v.focus(subject.id);
        tab = "繁育";
        render();
      }, true);
    } else p.textContent += "\n" + plan.issue;
    if (plan.cost && w.keeper) {
      const price = deliveryPrice(w);
      const boxes = Math.max(0, Math.floor((w.cash - plan.cost) / price));
      p.textContent += "\n補給員每箱 $" + price + "。扣除工程款後，現金" +
        (boxes ? "最多可付 " + boxes + " 箱" : "不足支付一箱") + "，尚未扣除薪資等支出。";
      if (!w.depot?.active) {
        p.textContent += "\n可先" + (w.depot ? "重啟入口倉" : "建入口倉 $" + installation) +
          "，每箱省 $" + (normal - bulk) + "，再累積工程款。";
        action("查看批發供應", () => { tab = "入口倉"; render(); });
      }
    }
    if (w.cash >= plan.cost) action("換方向",()=>{ shoreSide=(shoreSide+1)%4; render(); });
    action("返回繁育",()=>{ v.focus(subject.id); tab="繁育"; render(); });
  } else if (tab === "成年試算" && rearingPair && paused) {
    const [first,second]=rearingPair;
    const back=()=>{
      focusIndex=w.animals.findIndex(a=>a.id===first);
      tab=focusIndex<0?"家譜":"繁育";
      render();
    };
    closeForecast=rearingPanel(w,first,second,p,action,()=>{
      const error=pairAnimals(w,first,second);
      if(!error){edits.clear();back();}
      return error;
    },back,(tile,from,water)=>{
      if(!paused || tab!=="成年試算")return false;
      const draft=water?waterDraft(w,first,tile):trayDraft(w,first,tile,from);
      if(!draft)return false;
      if(!approveTrees(draft))return false;
      edits.record(w,JSON.stringify(w),draft);
      applyLayout(draft,(water?"飲水池":"食臺")+"完工 · 尚未配對，可至建造撤銷");
      audio.build();
      v.focus(first);
      back();
      return true;
    });
  } else if (tab === "家譜" || tab === "繁育") {
    refreshCare = familyPanel(
      w,
      tab === "繁育" ? w.animals[focusIndex] : undefined,
      section,
      p,
      action,
      (a) => {
        if (a) {
          focusIndex = w.animals.indexOf(a);
          v.focus(a.id);
        }
        tab = a ? "繁育" : "家譜";
        render();
      },
      () => {
        tab = "營運";
        render();
      },
      (peer, subject) => {
        if (peer) v.focus(subject ?? w.animals[focusIndex].id, peer);
        tab = "";
        render();
      },
      showMemorial,
      () => {
        if (!paused) $("#pause").click();
        shoreSide = 0;
        tab = "擴池";
        render();
      },
      (first,second)=>{
        if(!paused)$("#pause").click();
        rearingPair=[first,second];
        tab="成年試算";
        render();
      },
      (subject) => {
        if (!w.animals.includes(subject)) return note("個體已離園，請重開家譜");
        vetSelection = subject.id;
        tab = "獸醫";
        render();
      },
    );
    if (tab === "繁育")
      action("棲地評估", () => {
        tab = "評估";
        render();
      });
  } else if (tab === "巡查") {
    dashboard(
      w,
      p,
      action,
      (id) => {
        focusIndex = w.animals.findIndex((a) => a.id === id);
        if (focusIndex < 0) return;
        v.focus(id);
        tab = "評估";
        render();
      },
      render,
    );
    action("返回營運", () => {
      tab = "營運";
      render();
    });
  } else if (tab === "評估") {
    const a = w.animals[focusIndex];
    if (!a) {
      tab = "巡查";
      render();
      return;
    }
    action("照護檢查", () => {
      tab = "檢查";
      render();
    });
    action("返回巡查", () => {
      tab = "巡查";
      render();
    });
    refreshCare = inspection(w, a, p, section, action, () => {
      audio.build();
      v.rebuild();
    });
  } else if (tab === "合約與捐款") {
    refreshCare = fundingPanel(w, p, action, () => {
      tab = "營運";
      render();
    });
  } else if(tab==="餐飲與衛生站"){
    refreshCare=amenityPanel(w,p,action,()=>{tab="營運";render()},
      ()=>{edits.clear();v.rebuild()},
      next=>{if(!approveTrees(next))return;edits.clear();applyLayout(next,"施工完成");audio.build();tab="餐飲與衛生站";render()},
      n=>{v.visitSite(n,true);focusIndex=-1;tab="";render();note(w.amenities!.sites[n].kind+" · 服務現場")},
      (label,choose)=>{tool="車站";stationPick=choose;v.focus();focusIndex=-1;section.hidden=true;note(label)});
  } else if (tab === "林間旅宿") {
    refreshCare=innPanel(w,p,action,()=>{tab="營運";render()},(rebuild,site)=>{
      if (site!==undefined) {
        const err=roadside(w,site,"驛站");
        if(err)return err;
      }
      edits.clear();
      if(rebuild){audio.build();v.rebuild()}
      return "";
    },(n)=>{
      v.visitSite(n,true);
      focusIndex=-1;
      tab="";
      render();
      note("林間旅宿 · 住宿樓層與櫃台");
    });
  } else if (tab === "禮品店營運") {
    refreshCare = giftPanel(
      w, p, action, () => { tab = "營運"; render(); },
      (i) => {
        const before = paused ? JSON.stringify(w) : undefined;
        if(naturalTree(w,i)&&!confirm(plotName(i)+" 將清除 1 棵樹，繼續施工？"))return "已取消施工";
        const err = roadside(w, i, "禮品店");
        if (err) return err;
        grid?.clear();
    if (before) edits.record(w, before, w);
        else edits.clear();
        audio.build();
        v.rebuild();
        return "";
      },
      (i, front) => {
        v.visitSite(i, front);
        focusIndex = -1;
        tab = "";
        render();
        note("森谷禮舖 · " + (front ? "門面" : "櫃檯"));
      },
    );
  } else if (tab === "茶價試算" && paused) {
    const back = () => { tab = "茶屋調度"; render(); };
    closeForecast = teaStudyPanel(w, teaSite, p, action, back, price => {
      if (!paused || tab !== "茶價試算") return;
      const error = setTeaPrice(w,teaSite,price);
      back();
      note(error || "已調整本店單價 · 每杯 $" + price);
    });
  } else if (tab === "茶屋調度") {
    p.id = "teaReport";
    const sites = w.land.flatMap((c, i) => (c.type === "茶屋" ? [i] : []));
    sites.forEach((i, index) => {
      const card = action("", () => {
        v.visitSite(i);
        focusIndex = -1;
        tab = "";
        render();
        note("茶屋 " + (index + 1) + " · " + teaReport(w, i).status);
      });
      card.className = "deck";
      card.dataset.shop = String(i);
      action("試算茶價", () => {
        if (!paused) $("#pause").click();
        teaSite = i;
        tab = "茶價試算";
        render();
      }).setAttribute("aria-label", "茶屋 " + (index + 1) + " 試算茶價");
      for (const price of teaPrices) {
        const button = action("$" + price + "／杯", () => {
          const error = setTeaPrice(w, i, price);
          if (error) return note(error);
          updateTea();
        });
        button.dataset.teaSite = String(i);
        button.dataset.price = String(price);
        button.setAttribute("aria-label", "茶屋 " + (index + 1) + " 每杯 $" + price);
      }
      const replenish = action("補料 $" + toolCost("補料"), () => {
        const error = edit(w, i, "補料");
        if (error) return note(error);
        audio.build();
        note("茶屋 " + (index + 1) + " · 已補 10 份");
        updateTea();
      });
      replenish.dataset.restock = String(i);
      if (w.staff) {
        const send = action("派員補貨", () => {
          const error = supply(w, i);
          note(error || "已排程，送達扣 $"+deliveryPrice(w));
          updateTea();
        });
        send.dataset.dispatch = String(i);
      }
    });
    section.append(document.createElement("hr"));
    for (const i of [gate - 1, gate + 1]) {
      if (
        w.land[i].type !== "草地" ||
        Math.abs(w.land[i].h - w.land[gate].h) > 1
      )
        continue;
      action(
        "入口" + (i < gate ? "左" : "右") + "側建茶屋 $" + toolCost("茶屋"),
        () => {
          const error = roadside(w, i, "茶屋");
          if (error) return note(error);
          audio.build();
          v.rebuild();
          render();
          note("已建成茶屋 · 內含 10 份茶飲");
        },
      );
    }
    action("返回營運", () => {
      tab = "營運";
      render();
    });
    updateTea();
  } else if (tab === "客流") {
    p.id = "traffic";
    for (const label of [
      "追蹤動物",
      "遊客視角",
      "目擊追蹤",
      "互動同框",
    ] as const) {
      const mode = action(
        label,
        () => {
          deckMode = label;
          render();
        },
        deckMode === label,
      );
      mode.setAttribute("aria-pressed", String(deckMode === label));
    }
    let n = 0;
    for (const [i, c] of w.land.entries())
      if (c.type === "觀景臺") {
        const index = ++n;
        const button = action("觀景臺 " + index, () => {
          if (deckMode === "追蹤動物") return visitDeck(i, index);
          if (deckMode === "目擊追蹤" || deckMode === "互動同框") {
            const sight = deckMode === "互動同框" ? recentPair(c) : c.lastView;
            if (!sight) return;
            focusIndex = w.animals.findIndex((a) => a.id === sight.subject);
            v.focus(sight.subject, sight.peer);
            tab = "";
            render();
            note("即時追蹤 · " + lastView(w, sight));
            return;
          }
          focusIndex = -1;
          tab = "";
          v.atDeck(i);
          render();
        });
        button.dataset.deck = String(i);
        button.className = "deck";
      }
    updateTraffic();
    action("返回營運", () => {
      tab = "營運";
      render();
    });
  } else if (tab === "實習") {
    edits.clear();
    if (!w.training) begin(w);
    refreshCare = handbook(
      w,
      p,
      action,
      () => {
        tab = "營運";
        render();
      },
      () => {
        tab = "";
        render();
      },
      (next)=>{
        tool=null;
        if(next==="照護"){
          root="動物";openLink(w.training?.page===3?"餵食與治療":"引進動物");return;
        }
        if(next==="營運"){root="營運";tab="@營運";render();return;}
        if(next==="圖鑑"){root="研究";field={filter:"全錄"};}
        tab=next;
        render();
      },
      fieldLesson,
    );
  } else if (tab === "指引") {
    p.id = "guide";
    updateGuide();
    action("返回營運", () => {
      tab = "營運";
      render();
    });
    action("關閉", () => {
      tab = "";
      render();
    });
  } else if (tab === "活動") {
    const a = w.animals[focusIndex];
    if (!a) {
      tab = "個體";
      render();
      return;
    }
    action("照護檢查", () => {
      tab = "檢查";
      render();
    });
    action("返回清單", () => {
      tab = "個體";
      render();
    });
    action("收起", () => {
      tab = "";
      render();
    });
    const list = document.createElement("ol");
    const meal = action(mealLabel(w,a), () => {
      note(orderMeal(w,a));
      edits.clear();
      refreshCare?.();
    });
    meal.className = "meal-order";
    list.id = "journal";
    section.append(list);
    let previous = "";
    refreshCare = () => {
      const label = mealLabel(w,a);
      if (meal.textContent !== label) meal.textContent = label;
      meal.disabled = (a.mealPlan ?? 0) > 0;
      const goal = a.path.at(-1);
      const why =
        a.action === "覓食"
          ? " · 飢餓 " + Math.round(a.hunger)
          : a.action === "找水"
            ? " · 口渴 " + Math.round(a.thirst)
            : a.action === "休息"
              ? " · 體力 " + Math.round(a.energy)
              : "";
      const next =
        goal !== undefined
          ? "前往 (" + (x(goal) + 1) + ", " + (z(goal) + 1) + ")"
          : a.timer
            ? "剩 " + Math.ceil(a.timer / 10) + " 秒後重新評估"
            : "等待下次決策";
      const heading =
        a.species +
        " " +
        a.id +
        " · " +
        behaviour(a) +
        why +
        "\n" +
        next +
        " · 最近 " +
        limit +
        " 筆";
      if (p.textContent !== heading) p.textContent = heading;
      const rows = (a.journal ?? [])
        .slice()
        .reverse()
        .map((e) => {
          const visit = familyEvent(a, e, w.animals);
          const seconds = Math.floor((w.time - e.at) / 10);
          return [
            seconds < 60
              ? seconds + " 秒前"
              : Math.floor(seconds / 60) + " 分前",
            visit ? visit.kind + " " + visit.peer : describe(e),
          ];
        });
      if (!rows.length) rows.push(["", "尚無紀錄，繼續模擬即可累積"]);
      const key = JSON.stringify(rows);
      if (key === previous) return;
      previous = key;
      list.replaceChildren(
        ...rows.map(([time, text]) => {
          const row = document.createElement("li"),
            stamp = document.createElement("small");
          stamp.textContent = time;
          row.append(stamp, text);
          return row;
        }),
      );
    };
    refreshCare();
  } else if (tab === "檢查") {
    const subject = w.animals[focusIndex];
    if (!subject) {
      tab = "個體";
      render();
      return;
    }
    const result = document.createElement("p");
    result.setAttribute("role", "status");
    result.hidden = true;
    p.id = "care";
    let station: number | undefined;
    function apply(kind: "補料" | "治療" | "派工") {
      const check = care(w, subject);
      let message = "";
      if (kind === "治療") {
        const prior = healthText(subject.health);
        message =
          edit(w, subject.p, kind) ||
          "已治療 · 健康 " + prior + " → 100" + (paused ? " · 按繼續觀察" : "");
      } else if (station === undefined || check.tray !== station) {
        message = "食臺已變動，請重新查看";
      } else if (kind === "派工") {
        message = supply(w, station) || "已指定補給員送貨";
      } else {
        message = edit(w, station, kind) || "已補充 10 份";
      }
      result.hidden = false;
      result.textContent = message;
      refreshCare?.();
    }
    const refill = action("補料 $" + toolCost("補料"), () => apply("補料"));
    const assign = action("指定送貨", () => apply("派工"));
    const heal = action("治療 $" + toolCost("治療"), () => apply("治療"));
    let proposal: ReturnType<typeof care>["repair"];
    const locate = action("定位水岸", () => {
      const info = care(w, subject);
      const site = info.repair ?? info.shore;
      if (!site) return refreshCare?.();
      focusIndex = -1;
      v.focus();
      v.cam.target
        .copyFrom(v.position(site.p))
        .addInPlace(v.position(site.pond))
        .scaleInPlace(0.5);
      v.cam.beta = 0.54;
      v.cam.radius = 8;
      tab = "";
      render();
      note(
        subject.species +
          " · 岸邊 (" +
          (x(site.p) + 1) +
          "," +
          (z(site.p) + 1) +
          ") · " +
          (site.delta
            ? "水面" + (site.delta > 0 ? "高" : "低") + "一階"
            : "同高飲水岸"),
      );
    });
    const level = action("整平水岸", () => {
      if (!proposal) return;
      const error = levelShore(w, subject, proposal);
      if (!error) {
        audio.build();
        v.rebuild();
      }
      result.hidden = false;
      result.textContent = error || "水岸已整平，可從同高岸邊飲水";
      refreshCare?.();
    });
    section.insertBefore(level, refill);
    section.append(result);
    action("追蹤觀察", () => {
      v.focus(subject.id);
      tab = "";
      render();
    });
    action("棲地評估", () => {
      tab = "評估";
      render();
    });
    action("活動紀錄", () => {
      tab = "活動";
      render();
    });
    action("返回清單", () => {
      tab = "個體";
      render();
    });
    refreshCare = () => {
      const info = care(w, subject);
      station = info.tray;
      locate.hidden = !info.shore;
      proposal = info.repair;
      level.hidden = !proposal;
      if (proposal) {
        const label =
          "整平水岸 (" +
          (x(proposal.p) + 1) +
          "," +
          (z(proposal.p) + 1) +
          ") $" +
          toolCost(proposal.delta > 0 ? "升高" : "降低");
        if (level.textContent !== label) level.textContent = label;
      }
      const pending = station !== undefined && scheduled(w, station);
      const text =
        subject.species +
        " " +
        subject.id +
        " · " +
        growth(subject, w.time).stage +
        "\n" +
        info.summary +
        (pending ? "\n補給已排程" : "");
      if (p.textContent !== text) p.textContent = text;
      refill.hidden = station === undefined || info.stock > 10;
      assign.hidden = refill.hidden || !w.staff || pending;
      heal.hidden = subject.health >= 100;
    };
    refreshCare();
  } else if(tab==="效能實測"){
    refreshCare=measurePanel(p,action,w,v,()=>paused?0:speed,()=>{tab="";render()});
  } else if (tab === "同伴關係") {
    refreshCare=bondPanel(w,p,action,w.animals[focusIndex]?.id,(id,peer)=>{
      focusIndex=w.animals.findIndex(a=>a.id===id);
      if(focusIndex<0)return;
      v.focus(id,peer);
      tab="";
      render();
    },id=>{
      focusIndex=w.animals.findIndex(a=>a.id===id);
      tab="個體";
      render();
    },()=>edits.clear());
  } else if (tab === "個體") {
    action("同伴關係",()=>{tab="同伴關係";render();});
    p.textContent = w.animals.length
      ? "選擇動物，查看體力與互動紀錄。"
      : "請先引進動物";
    const agebar = document.createElement("progress");
    agebar.id = "maturity";
    agebar.hidden = true;
    agebar.setAttribute("aria-label", "育成進度");
    section.append(agebar);
    const inspect = action("照護檢查", () => {
      tab = "檢查";
      render();
    });
    const habitat = action("棲地評估", () => {
      tab = "評估";
      render();
    });
    const journal = action("活動紀錄", () => {
      tab = "活動";
      render();
    });
    const family = action("繁育與家譜", () => {
      tab = "繁育";
      render();
    });
    const ventral = action("腹側觀察",()=>{
      const a=w.animals[focusIndex];
      if(!a||!isBenthos(a.species))return;
      v.focus(a.id,0,"ventral");tab="";render();
    });
    const close = action("頭部特寫", () => {
      const a = w.animals[focusIndex];
      if (!a) return;
      v.focus(a.id, 0, true);
      tab = "";
      render();
    });
    const pair = action("雙隻同框", () => {
      const a = w.animals[focusIndex];
      if (!a) return;
      const peer = partner(a, w.animals);
      if (!peer) return;
      v.focus(a.id, peer.id);
      tab = "";
      render();
    });
    const group = action("魚群同框", () => {
      const a = w.animals[focusIndex];
      if (!a || shoal(w, a).length < 3) return;
      v.focus(a.id, 0, false, true);
      tab = "";
      render();
    });
    const survey = action("同池巡查", () => {
      const a = w.animals[focusIndex];
      if (!a || shoal(w, a, true).length < 3) return;
      v.focus(a.id, 0, false, "pond");
      tab = "";
      render();
    });
    const recallTree = action("引導下架", () => {
      const a=w.animals[focusIndex];
      if(a&&recallClimber(a)){
        edits.clear();
        recallTree.hidden=true;
        note(a.climb?.cross?"已召回，通過棧道後從對岸下架":paused?"恢復時間後，動物將沿原路下架":"已引導動物下架");
      }
    });
    recallTree.id="recallTree";
    const refreshPair = () => {
      const a = w.animals[focusIndex];
      family.hidden =
        close.hidden =
        habitat.hidden =
        journal.hidden =
        inspect.hidden =
          !a;
      ventral.hidden=!a||!isBenthos(a.species);
      recallTree.hidden=!a?.climb || !!a.climb.recall || a.climb.down!==undefined;
      pair.hidden = !a || !partner(a, w.animals);
      group.hidden = !a || shoal(w, a).length < 3;
      survey.hidden = !a || shoal(w, a, true).length < 3;
    };
    refreshPair();
    const byId = new Map<number, HTMLButtonElement>();
    for (const a of w.animals) {
      const pick = action(
        a.species + " " + a.id,
        () => {
          v.focus(a.id);
          focusIndex = w.animals.indexOf(a);
          refreshPair();
          section.scrollTop = 0;
          byId.forEach((btn, id) => btn.classList.toggle("on", id === a.id));
        },
        a.id === w.animals[focusIndex]?.id,
      );
      byId.set(a.id, pick);
    }
    p.id = "needs";
  } else if (tab === "旅程" || tab === "新旅程") {
    refreshCare = journeyPanel(
      w,
      p,
      action,
      tab === "新旅程" ? journey : undefined,
      render,
      () => {
        tab = tab === "旅程" ? "營運" : "存檔";
        render();
      },
      (park) => {
        if (
          !confirm(
            park.expedition?.mode === "沙盒" && w.expedition?.mode !== "沙盒"
              ? "另存「沙盒前」與「切換前」後進入沙盒？各保留上一版，甲乙槽不變。"
              : "備份目前進度到「切換前」並進入新園？先前的切換備份會輪替。",
          ) ||
          !protectSwitch(w, park, save)
        )
          return;
        replace(park);
        paused = true;
        $("#pause").textContent = "繼續";
        speed = 1;
        $("#speed").textContent = "1×";
        tab = "旅程";
        render();
        note("已暫停 · 按繼續開始計時");
      },
    );
  } else if (tab === "交換") {
    exchangePanel(
      w,
      p,
      action,
      (next) => {
        if (!protectSwitch(w, next, save)) return;
        replace(next);
        paused = true;
        $("#pause").textContent = "繼續";
        speed = 1;
        $("#speed").textContent = "1×";
        if (w.expedition) {
          tab = "旅程";
          render();
        }
        note("已備份並開啟，按繼續開始計時");
      },
      () => {
        tab = "存檔";
        render();
      },
    );
  } else if (tab === title || (lesson&&tab==="存檔")) {
    storyMenu(p,action);
  } else if (tab === "存檔") {
    action(title,()=>{tab=title;render()},true);
    action("園區與情境交換", () => {
      tab = "交換";
      render();
    });
    action(
      "新遊戲",
      () => {
        journey = itineraries();
        tab = "新旅程";
        render();
      },
      true,
    );
    p.textContent = pauseAutosave
      ? "自動存檔與備份均無法載入。原檔保留，請先存入甲或乙以恢復自動儲存。"
      : "每 60 秒自動存檔。手動存檔保留前一版。八景園是四期營運存檔，含八種九隻動物。";
    for (const s of ["甲", "乙"]) {
      action("存入" + s, () => save(s));
      action("載入" + s, () => read(s));
      action(s + "備份", () => read(s + ".bak"));
    }
    action("匯出", () => {
      const raw = serialize();
      if (!fits(raw)) return note("匯出檔超過 3 MB，已保留目前園區");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([raw], { type: "application/json" }),
      );
      a.download = "霧溪谷-" + w.time + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    });
    action("匯入", () => {
      const file = document.createElement("input");
      file.type = "file";
      file.accept = ".json";
      file.onchange = async () => {
        const data = file.files?.[0];
        if (!data) return;
        try {
          if (data.size > fileLimit) throw Error();
          const next = decode(await data.text());
          if (confirm("匯入園區並備份目前進度？") && protectSwitch(w, next.world, save))
            replace(next.world, next.motion);
        } catch {
          note("無法讀取，請確認存檔大小、格式與版本");
        }
      };
      file.click();
    });
    action("讀自動檔", () => read("自動"));
    action("自動備份", () => read("自動.bak"));
    action("切換前", () => read("切換前"));
    action("回到沙盒前", () => read("沙盒前"));
    action("沙盒前備份", () => read("沙盒前.bak"));
    section.append(document.createElement("hr"));
    for (const young of [false, true]) {
      action(
        young ? "示範園含幼體" : "示範園全成體",
        () => {
          mixed = young;
          render();
        },
        young === mixed,
      ).setAttribute("aria-pressed", String(young === mixed));
    }
    const findDemo=rosterFilter(section,searchState);
    for (const [name, fn] of [
      ["空地新園", fresh],
      ["雙谷大園",largePark],
      ["東溪市集園",marketPark],
      [
        "八景園",
        () =>
          decode(
            JSON.stringify({
              date: new Date().toISOString(),
              world: estates[Number(mixed)],
            }),
          ).world,
      ],
      ["三棲谷地", () => valley(mixed)],
      ["雙狐觀察園", () => valley(mixed, true)],
      ["示範園", () => demo("灣鱷", mixed)],
      ["密西西比短吻鱷園", () => demo("密西西比短吻鱷", mixed)],
      ["古巴鱷園", () => demo("古巴鱷", mixed)],
      ["馬來長吻鱷園", () => demo("馬來長吻鱷", mixed)],
      ["澳洲淡水鱷園", () => demo("澳洲淡水鱷", mixed)],
      ...dromaeosaurs.map((n) => [n + "園", () => demo(n, mixed)] as const),
      ...ceratopsians.map((n) => [n + "園", () => demo(n, mixed)] as const),
      ...ankylosaurs.map((n) => [n + "園", () => demo(n, mixed)] as const),
      ...hadrosaurs.map((n) => [n + "園", () => demo(n, mixed)] as const),
      ...stegosaurs.map((n) => [n + "園", () => demo(n, mixed)] as const),
      ...terrapins.map((n) => [n + "園", () => demo(n, mixed)] as const),
      ["雙鱸共棲池", () => perchPond(mixed)],
      ["錦鯉池", () => demo("錦鯉", mixed)],
      ["草原試養園", () => demo("普氏野馬", mixed)],
      ...foxes.map((name) => [name + "園", () => demo(name, mixed)] as const),
      ...felids.map((name) => [name + "園", () => demo(name, mixed)] as const),
      ...bears.map((name) => [name + "園", () => demo(name, mixed)] as const),
      ...fossilNames.map(
        (name) => [name + "園", () => demo(name, mixed)] as const,
      ),
      ["二疊紀園", () => demo("異齒龍", mixed)],
      ...Object.keys(catalog)
        .filter(
          (k) =>
            (isGrazer(k) && k !== "普氏野馬") ||
            catalog[k as keyof typeof catalog].domain === "飛行",
        )
        .map(
          (k) =>
            [k + "園", () => demo(k as keyof typeof catalog, mixed)] as const,
        ),
      ...Object.keys(catalog)
        .filter(
          (k) =>
            k !== "錦鯉" &&
            catalog[k as keyof typeof catalog].domain === "水生",
        )
        .flatMap((k) => [
          [k + "池", () => demo(k as keyof typeof catalog, mixed)] as const,
          [
            k + "繁育池",
            () => demo(k as keyof typeof catalog, mixed, true),
          ] as const,
        ]),
    ] as const) {
      const button=action(name, () => {
        if (confirm("目前進度將備份，開始" + name + "？")) {
          if (save("切換前")) replace(fn());
        }
      });
      const species=demoSpecies(name);
      if(species)findDemo.items.set(button,species);
    }
    findDemo.update();
    section.append(document.createElement("hr"));
    action("閱讀與輔助", () => {
      tab = "閱讀與輔助";
      render();
    });
  } else if (tab === "閱讀與輔助") {
    access.panel(section, p, action, () => {
      tab = "存檔";
      render();
    });
  }
}
function updateTea() {
  const cards = section.querySelectorAll<HTMLButtonElement>("[data-shop]");
  const rules = serviceRules.茶屋;
  const info =
    "茶飲共 " + totalCups(w) +
    " 杯 · 全園累計 $" +
    w.sales +
    "\n" +
    (cards.length
      ? "點店名查看現場。遊客會比較單價和等候時間，部分遊客最多付 $12。漲價時在途與排隊者保留原店低價。"
      : "請在入口旁或連通步道的空地建茶屋。");
  if ($("#teaReport").textContent !== info) $("#teaReport").textContent = info;
  cards.forEach((b, j) => {
    const i = Number(b.dataset.shop),
      c = w.land[i],
      q = teaReport(w, i);
    const supplyStatus =
      w.keeper?.job === i ? "送貨中" : scheduled(w, i) ? "已排程" : q.status;
    const label =
      "茶屋 " +
      (j + 1) +
      "　" +
      supplyStatus +
      "　已售 " +
      (c.cups ?? 0) +
      " 杯 · $" + teaPrice(c) + "／杯\n實收 $" + teaRevenue(c) + " · 在途 " +
      q.arrivals.length +
      "　排隊含服務 " +
      q.queued +
      "/" +
      rules.limit +
      "　庫存 " +
      c.stock +
      "\n" +
      (!q.connected
        ? "請接通入口"
        : q.queued
          ? "現有隊伍約 " + (q.backlog / 10).toFixed(1) + " 秒服務完"
          : "目前無人排隊");
    if (b.textContent !== label) b.textContent = label;
    for (const button of section.querySelectorAll<HTMLButtonElement>('[data-tea-site="' + i + '"]')) {
      const selected = Number(button.dataset.price) === teaPrice(c);
      if (button.classList.contains("on") !== selected || !button.hasAttribute("aria-pressed")) {
        button.classList.toggle("on", selected);
        button.setAttribute("aria-pressed", String(selected));
      }
    }
    const manual = section.querySelector<HTMLButtonElement>(
      '[data-restock="' + i + '"]',
    )!;
    manual.disabled = c.stock > 10;
    const order = section.querySelector<HTMLButtonElement>(
      '[data-dispatch="' + i + '"]',
    );
    if (order) order.disabled = c.stock > 10 || scheduled(w, i);
  });
}
function updateTraffic() {
  const decks = section.querySelectorAll<HTMLButtonElement>("[data-deck]");
  $("#traffic").textContent = decks.length
    ? deckMode === "互動同框"
      ? "選擇觀景臺，查看最近一起被遊客目擊的兩隻動物。鏡頭顯示牠們現在的位置。"
      : deckMode === "目擊追蹤"
        ? "觀景結束時記錄本次最後看到的動物。點選觀景臺追蹤牠現在的位置。"
        : deckMode === "遊客視角"
          ? "選一座觀景臺。拖曳環視，雙指縮放，按對準恢復追蹤。"
          : "點選下方清單或園內觀景臺追蹤可見動物。遊客最多造訪兩站，偏好不同物種。"
    : "從入口鋪步道，接上觀景臺。";
  decks.forEach((button, index) => {
    const i = Number(button.dataset.deck),
      c = w.land[i];
    const connected = route(w, gate, false, (d) => d === i);
    button.disabled =
      deckMode === "遊客視角"
        ? !connected
        : deckMode === "互動同框"
          ? !recentPair(c)
          : deckMode === "目擊追蹤" && !c.lastView;
    const options = visibleAnimals(w, i);
    const species = [...new Set(options.map((a) => a.species))];
    const current = watching(w, i, options);
    const live = current
      ? "\n遊客 " +
        current.guest.id +
        " · " +
        (current.animal
          ? "正看 " + describeView(w, observe(w.time, current.animal, options))
          : current.guest.glimpse
            ? "本站已見 " + describeView(w, current.guest.glimpse)
            : "等待可看見的新物種")
      : "";
    const pair = recentPair(c);
    const history =
      deckMode === "互動同框"
        ? "\n最近互動 · " + (pair ? lastView(w, pair) : "尚無雙隻目擊")
        : c.lastView
          ? "\n最近目擊 · " + lastView(w, c.lastView)
          : "";
    const inbound = w.guests.filter(
      (g) => g.phase === 0 && g.goal === i && !c.queue.includes(g.id),
    ).length;
    const label =
      "觀景臺 " +
      (index + 1) +
      "　" +
      (connected ? species.join("、") || "暫無動物可看" : "道路未通入口") +
      "\n前往 " +
      inbound +
      "　等候及觀看 " +
      c.queue.length +
      "　累計 " +
      (c.sightings ?? 0) +
      " 次" +
      live +
      history;
    if (button.textContent !== label) button.textContent = label;
  });
}
function updatePricing() {
  const count = displaySpecies(w).size,
    base = 25 + 4 * count;
  $("#pricing").textContent =
    "現價 $" +
    w.pricing.fee +
    " · 累計因票價離開 " +
    w.pricing.declined +
    " 人\n可達觀景臺看得到 " +
    count +
    " 種動物，遊客願付上限約 $" +
    Math.min(55, base) +
    "～$" +
    Math.min(55, base + 10) +
    "。每人共 $70，購票後餘額可買茶飲和禮品。新票價只影響下一批遊客。";
}
function updateReport() {
  const waiting=surveyPending(w);
  $("#surveyAlert").hidden=!waiting;
  $("#report").textContent =
    (waiting?digSites[w.institute!.current!.dig!.site].name+"調查隊等待回覆 · "+w.institute!.current!.species+"\n":"")+
    (w.open ? "開園中" : "休園中") +
    " · 觀賞 " +
    w.views +
    " 次 · 排隊 " +
    w.land.reduce((s, c) => s + c.queue.length, 0) +
    " 人\n門票 $" +
    w.tickets +
    "　茶飲 $" +
    w.sales +
    (w.amenities?"　公共衛生 $"+w.amenities.income:"")+
    (w.inns ? "　旅宿 $" + w.inns.income : "") +
    (w.docent ? "　導覽 $" + w.docent.income : "") +
    (w.retail ? "　禮品 $" + w.retail.income : "") +
    (w.funding ? "\n合約 $" + w.funding.management + "　資助 $" + w.funding.grants +
      "　捐款 $" + w.funding.donations : "") +
    "\n總支出 $" +
    w.spent +
    "　淨額 $" +
    (w.tickets +
      supportIncome(w) +
      (w.amenities?.income ?? 0) +
      (w.inns?.income ?? 0) +
      (w.docent?.income ?? 0) +
      (w.retail?.income ?? 0) +
      w.sales +
      (w.boat?.income ?? 0) +
      (w.balloon?.income ?? 0) +
      (w.cable?.income ?? 0) +
      (w.transport?.income ?? 0) +
      (w.salvage ?? 0) -
      w.spent) +
    (w.salvage ? " · 回收 $" + w.salvage : "") +
    (w.boat?" · 船票 $"+w.boat.income:"")+
    (w.balloon?" · 氣球票 $"+w.balloon.income:"")+
    (w.cable ? " · 纜車票 $" + w.cable.income : "") +
    (w.transport ? " · 車資 $" + w.transport.income : "") +
    (w.climate ? "\n" + bulletin(w) : "") +
    (w.finance?.loan ? " · 待還 $" + w.finance.loan.balance : "") +
    "\n補給員每 10 秒 $20，送達 10 份 $"+deliveryPrice(w)+"。\n" +
    keeperText(w) +
    utilityStatus(w) +
    vetStatus(w) +
    (w.watch
      ? "\n安全中心 · " +
        (w.watch.incident?.stage ?? "門閂損耗 " + w.watch.risk + " / 100")
      : "") +
    (w.rainUntil
      ? "\n降雨剩 " +
        Math.ceil((w.rainUntil - w.time) / 10) +
        " 秒 · " +
        w.animals.filter((a) => ["林緣避雨", "雨中潛伏"].includes(a.action))
          .length +
        " 隻已避雨。遊客偏好有樹蔭的路線。"
      : "");
}
function updateGuide() {
  const steps = guide(w);
  const done = steps.filter(([pass]) => pass).length;
  const text =
    "建園指引　" +
    done +
    " / " +
    steps.length +
    "\n" +
    steps.map(([pass, text]) => (pass ? "✓ " : "○ ") + text).join("\n");
  const label = $("#guide");
  if (label.textContent !== text) label.textContent = text;
}
async function start() {
  const progress = (text: string) => {
    if (!$("#arrival").dataset.failed) $("#stage").textContent = text;
  };
  // Choose the park before loading assets, including a valid empty park.
  let restored: ReturnType<typeof decode> | undefined;
  let invalid = false,
    recovered = false;
  try {
    const result = resume(localStorage);
    restored = result.data;
    invalid = result.invalid;
    recovered = result.backup;
    if (restored) w = restored.world;
  } catch {
    invalid = true;
  }
  try{
    const raw=sessionStorage.getItem(returnKey);
    if(raw){
      const back:Original=JSON.parse(raw);
      restored=decode(back.raw);w=restored.world;
      paused=true;$("#pause").textContent="繼續";
      sessionStorage.removeItem(returnKey);
    }
  }catch{note("原園區暫存無法讀取，已保留原存檔")}
  progress("啟動繪圖引擎");
  v = await view(
    document.querySelector("canvas")!,
    () => roads.preview ?? brush.preview ?? w,
    pick,
    progress,
    () => !tool && !tab,
    restored?.motion,
    inspectActor,
  );
  grid=siteGrid(v.scene);
  bind("#grid",()=>{
    gridOn=!gridOn;
    if(gridOn && !paused)$("#pause").click();
    syncGrid();
    note(gridOn?"格線已開 · 選工具後綠可建、紅受限、橙清樹。再點同格施工。":"格線已關 · 恢復單點施工");
  });
  access.bind(v.cam);
  syncRain();
  progress("準備園區畫面");
  let boot: HTMLElement | null = $("#arrival");
  bind("#tourNext", () => {
    if (!screening) return;
    if (!screening.next()) return startTour();
    cut();
  });
  bind("#tourEnd", finishTour);
  bind("#tourPause", () => {
    $("#pause").click();
    $("#tourPause").textContent = paused ? "繼續園區" : "暫停園區";
  });
  window.addEventListener("keydown", (e) => {
    if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.repeat ||
      (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.closest("input,select,textarea")))) return;
    if (!screening && !tool && (!tab || tab==="自訂鏡頭")) {
      if (/^Digit[123]$/.test(e.code)) return showShot(Number(e.code.slice(-1))-1);
      const id:Record<string,string>={KeyH:"#home", KeyP:"#pause", KeyT:"#track", Equal:"#zoom",Minus:"#out"};
      if(id[e.code]) {e.preventDefault();$(id[e.code]).click();return;}
    }
    if (screening && e.key === "Escape") finishTour();
    else if (e.key === "Escape" && tab === "隨車觀景") {
      tab = driveVehicle;
      render();
    }
  });
  bind("#home", () => {
    const scope = !!v.scope;
    if (tab === "隨車觀景") {
      leaveDrive = undefined;
      tab = "";
    }
    v.focus();
    focusIndex = -1;
    if (
      ["個體", "檢查", "活動", "評估", "巡查", "繁育", "家譜", "擴池"].includes(tab)
    ) {
      tab = "";
    }
    if (!tab || scope || tab === "自訂鏡頭") render();
    if (!tool && !tab)
      note(
        w.land.some((c) => c.type === "觀景臺")
          ? "點選觀景臺追蹤動物"
          : "從入口鋪步道，接上觀景臺",
      );
  });
  bind("#track", () => {
    if (v.scope) {
      v.focus();
      tab = "客流";
      render();
      return;
    }
    if (!w.animals.length) return note("請先引進動物");
    focusIndex = Math.max(0, focusIndex + 1) % w.animals.length;
    v.focus(w.animals[focusIndex].id);
    tab = "";
    tool = null;
    render();
  });
  bind("#fish-rim",()=>{
    const fish=v.school.length>0;
    if(fish) v.toggleFish();
    else v.toggleFlight();
    render();
    note((fish?v.highlightFish:v.highlightFlight)
      ? (fish?"小型魚體":"飛行動物")+"描邊已開啟" : "已關閉描邊");
  });
  bind("#pond-vet", () => {
    const a = w.animals[focusIndex];
    if (!a || a.id !== pondSubject || a.id !== v.following) return;
    vetSelection = a.id;
    tab = "獸醫";
    render();
  });
  bind("#regroup", () => {
    const a=w.animals[focusIndex];
    const inspect = !!a && pondSubject === a.id;
    if (!a || a.id!==v.following || shoal(w,a,inspect).length<3) {
      render();
      return note(inspect ? "同池需至少三尾水生動物" : "同池需至少三尾同種動物");
    }
    v.focus(a.id,0,false,inspect ? "pond" : true);
    render();
  });
  bind("#portrait", () => {
    if (v.scope) {
      v.scope.select(w, true);
      scopeReadout();
      return;
    }
    const subject = w.animals[focusIndex];
    if (!subject) return;
    v.focus(subject.id, 0, !v.close);
    render();
  });
  bind("#lens", () => {
    v.lens.toggle();
    render();
  });
  bind("#photo", () => {
    const subject = w.animals[focusIndex];
    if (!v.close || !subject) return;
    const link = document.createElement("a");
    link.download =
      "霧溪谷-" + subject.species + "-" + subject.id + "-" + w.time + ".jpg";
    try {
      if (v.lens.enabled && !v.lens.active) {
        note("鏡頭準備中，請稍後拍照");
        return;
      }
      const url = photograph(v.cam);
      if (!url.startsWith("data:image/jpeg")) throw Error("無法擷取");
      link.href = url;
      link.click();
    } catch {
      note("照片無法匯出，請稍後重試");
    }
  });
  bind("#dusk", () =>
    w.climate ? note("日照隨時間變化 · 營運 → 環境與設施 → 園區氣象") : v.light(),
  );
  function zoomBy(scale: number) {
    const before = v.cam.radius;
    v.cam.radius = Math.min(
      v.cam.upperRadiusLimit??76,
      Math.max(v.cam.lowerRadiusLimit ?? 2, before * scale),
    );
    if(lesson&&v.cam.radius!==before)observeStory("",true);
    if (w.training && v.cam.radius !== before) w.training.zoom = true;
  }
  bind("#zoom", () => zoomBy(0.72));
  bind("#out", () => zoomBy(1.4));
  let suspended = document.hidden;
  const advance = () =>
    clock.advance(performance.now(), paused || suspended ? 0 : speed, () => {
      const wet = w.rainUntil,
        previous = w.hazards?.current;
      const followed = w.life && w.animals[focusIndex];
      const total = w.life?.records.length;
      tick(w);
      if (w.life?.started !== undefined && w.time % 10 === 0) {
        const start = w.life.started;
        const entering = w.animals.filter(a=>{
          const at = Math.max(start,naturalLifespan(a)-careWindow);
          return at < w.time && at >= w.time-10;
        });
        if(entering.length) note(entering[0].species+" #"+entering[0].id+
          (entering.length>1?" 等 "+entering.length+" 隻":"")+" 進入晚年照護期 · 生命紀念簿 → 安寧訪視");
      }
      if (w.life && total!==w.life.records.length) {
        if(followed){
          focusIndex=w.animals.indexOf(followed);
          if(focusIndex<0)v.focus();
        }
        if(focusIndex<0 && ["繁育","個體","活動","檢查","評估"].includes(tab))tab="家譜";
        if(tab)render();
        const names=w.life.records.slice(total).map(r=>r.animal.species+" #"+r.animal.id);
        note(names.join("、")+" 已離世 · 繁育與家譜 → 生命紀念簿");
      }
      if(w.life?.started!==undefined&&Object.values(w.life.critical).includes(w.time))
        note("健康歸零，請於 120 秒內治療 · 繁育與家譜 → 生命紀念簿");
      const result = w.funding && settlement(w);
      if (result) note(result);
      if (w.expedition?.finished === w.time)
        note(w.expedition.result + " · 更多 → 旅程目標");
      if (!!wet !== !!w.rainUntil) {
        syncRain();
        if (tab === "營運") render();
        note(w.rainUntil ? "園區開始降雨" : "雨停了");
      }
      if (newThreat(w)) {
        if(w.mixing?.pauseOnAlert){
          paused=true;
          interrupt("追逐預警");
          $("#pause").textContent="繼續";
        }
        note((paused?"已暫停 · ":"")+"追逐預警 · 點上方警示追蹤或分流");
      }
      if (w.mixing?.last?.at === w.time) note("混養受傷 · 動物 → 獸醫巡診");
      const event = w.hazards?.current;
      if (event !== previous || event?.start === w.time)
        note(
          event
            ? event.kind +
                (event.start === w.time ? "來襲" : "預警") +
                " · 營運 → 環境與設施 → 園區氣象"
            : "警報解除 · 請檢查水電與交通",
        );
      audio.update(w, v.cam);
    },()=>paused);
  document.addEventListener("visibilitychange", () => {
    advance();
    suspended = document.hidden;
    if(suspended)interrupt("切到背景");
    audio.visibility(suspended);
  });
  bind("#pause", () => {
    const resume=paused;
    advance();
    paused = !resume;
    if(paused)interrupt("暫停");
    $("#pause").textContent = paused ? "繼續" : "暫停";
    if (!paused) {
      edits.clear();
      if(gridOn&&gridTabs.has(tab)){gridOn=false;syncGrid();}
    }
    if(tab==="引進試算"||tab==="取食比較"){tab="";render();note("已取消引進試算，沒有扣款");}
    else if(tab==="茶價試算"){tab="";render();note("已取消茶價試算，未調價");}
    else if(tab==="門店試算"){tab="";render();note("已取消門店試算，未扣款");}
    else if(tab==="十天現金流"){tab="";render();note("已取消現金流試算");}
    else if(tab==="急診試算"){tab="";render();note("已取消急診試算");}
    else if(tab==="成年試算"){tab="";render();note("已取消成年試算");}
    else if (tab==="巡診通路" || tab==="施工補給" || tab==="擴池" || tab==="補給比較" || tab==="水閘救援站" || tab==="樹冠猴園" || tab==="雙岸擴建" || tab==="雙岸羚谷" || tab === "補給通道檢查" || tab === "路線施工" || tab === "棲地富化" || tab==="樹棲攀爬架" || tab === "自訂藍圖" || tab === "模組茶屋" || tab === "區域筆刷") {
      tab = "";
      render();
      note("已結束施工編輯");
    } else if (!section.hidden && (tab === "建造" || tab === "@建造" || tab === "地景")) render();
  });
  bind("#speed", () => {
    advance();
    interrupt("變速");
    speed = speed === 4 ? 1 : speed * 2;
    $("#speed").textContent = speed + "×";
  });
  footer(openMenu);
  bind("#dismiss",closePanel);
  bind("#previous",backPanel);
  bind("#cancelTool",closePanel);
  bind("#camera",()=>{
    const expanded=$("aside").classList.toggle("expanded");
    $("#camera").setAttribute("aria-expanded",String(expanded));
  });
  note("單指旋轉 · 雙指縮放與平移");
  const rigNotice = $("#rigNotice") as HTMLButtonElement;
  rigNotice.onclick = () => {
    v.retryModels();
    rigNotice.hidden = true;
  };
  const showModels = () => {
    const { missing, failed } = v.modelStatus();
    const retry = failed.length > 0;
    const names = retry ? failed : missing;
    rigNotice.hidden = !names.length;
    if (!names.length) return;
    const text =
      names[0] +
      (names.length > 1 ? "等 " + names.length + " 種" : "") +
      (retry ? "模型載入失敗 · 點此重試" : "模型載入中…");
    if (rigNotice.textContent !== text) rigNotice.textContent = text;
    rigNotice.disabled = !retry;
  };
  let last = performance.now();
  clock.reset(last, v.initialFraction);
  const tags = new Map<number, HTMLButtonElement>();
  const sides=new Map<number,number>();
  const rails=["header","aside","footer","output"].map(s=>$(s));
  function updateSchool() {
    if (!tags.size && !v.school.length) return;
    const points = tab || tool ? [] : v.schoolPoints(innerWidth, innerHeight);
    if(!points.length)sides.clear();
    const labels=points.length?fishTags(points,innerWidth,innerHeight,
      rails.map(el=>el.getBoundingClientRect()),sides):[];
    for (const [id, node] of tags)
      if (!labels.some((p) => p.id === id)) {
        node.remove();
        tags.delete(id);
      }
    for (const { id, x, y, angle, length } of labels) {
      let node = tags.get(id);
      if (!node) {
        node = document.createElement("button");
        node.className = "fish-tag";
        node.setAttribute("aria-label", "追蹤魚隻 " + id);
        node.textContent = String(id);
        node.onclick = () => {
          const i = w.animals.findIndex((a) => a.id === id);
          if (i < 0 || !v.school.includes(id)) return;
          focusIndex = i;
          pondSubject = v.inspectingPond ? id : undefined;
          v.focus(id);
          render();
          updateSchool();
        };
        document.querySelector("canvas")!.after(node);
        tags.set(id, node);
      }
      const animal = w.animals.find(a=>a.id===id);
      const badge = v.inspectingPond && animal ?
        waterAlert(animal) || (animal.species === "河鱸" ? "河" : animal.species === "黃鱸" ? "黃" : "") : "";
      if (node.dataset.badge !== badge) {
        node.dataset.badge = badge;
        node.setAttribute("aria-label", v.inspectingPond && animal ?
          "追蹤" + animal.species + " " + id + (badge==="傷" ? " 健康受損" : badge==="餓" ? " 飢餓" : "") : "追蹤魚隻 " + id);
      }
      node.style.transform =
        "translate(" + (x - 22) + "px," + (y - 22) + "px)";
      node.style.setProperty("--leader",length+"px");
      node.style.setProperty("--bearing",angle+"rad");
    }
  }
  const frames: number[] = [];
  if (location.search.includes("lab"))
    Object.assign(window, { lab: { v, world: () => w, frames } });
  v.engine.runRenderLoop(() => {
    const now = performance.now(),
      dt = now - last;
    last = now;
    if (location.search.includes("lab") && frames.length < 60000)
      frames.push(dt);
    if (!suspended) {
      if(lesson)observeStory();
      updateTool();
      if(gridOn||$("#grid").hidden===(gridTabs.has(tab)||tab==="@建造"))syncGrid();
      const inspecting =
        !section.hidden && (tab === "繁育" || tab === "個體" || tab === "活動");
      const portrait = innerHeight > innerWidth;
      const before=meter?performance.now():0,offset=advance(),after=meter?performance.now():0;
      v.draw(
        paused ? 0 : speed,
        offset,
        inspecting && portrait,
        inspecting && !portrait ? section.offsetWidth / innerWidth : 0,
        inspecting && portrait
          ? 1 - $("#home").getBoundingClientRect().left / innerWidth
          : 0,
        direct(dt),
        access.reduced(),
      );
      meter?.(w,paused?0:speed,now,after-before,performance.now()-after);
      updateSchool();
      if (lessonSpot) {
        const point=v.lessonPoint(lessonSpot.p);
        lessonMark.hidden=point.z<0||point.z>1||point.y<64||point.y>innerHeight-56||point.x<20||point.x>innerWidth-20;
        lessonMark.style.left=Math.round(point.x)+"px";
        lessonMark.style.top=Math.round(point.y-14)+"px";
      }
      if (boot && v.scene.getActiveIndices() > 0 && v.scene.isReady()) {
        boot.remove();
        boot = null;
      }
    }
  });
  let priorRisk = 0, hadEmergency=false;
  const warning = document.createElement("button");
  warning.style.background = "#933c26";
  warning.setAttribute("aria-live", "polite");
  warning.hidden = true;
  $("#info").after(warning);
  warning.onclick = () => {
    if (!w.watch?.incident && !w.mixing?.alerts.length) return;
    tab = w.watch?.incident ? "安全中心" : "混養";
    tool = null;
    render();
  };
  setInterval(() => {
    showModels();
    const emergency = w.watch?.incident;
    const risk = w.watch?.risk ?? 0;
    if (risk >= 80 && priorRisk < 80 && !emergency)
      note(
        "工作門損耗達 " +
          risk +
          " / 100 · 請至營運的安全中心恢復巡查或加裝監測器",
      );
    priorRisk = risk;
    if (emergency && !hadEmergency)
      note("緊急休園 · 請點上方警示進入安全中心");
    if (!emergency && hadEmergency && w.watch?.report && !w.open)
      note("保全已返回入口 · 可至營運重新開園");
    hadEmergency=!!emergency;
    const threat=w.mixing?.alerts[0];
    $("#info").hidden = !!emergency || !!threat;
    warning.hidden = !emergency && !threat;
    if(!emergency && threat){
      const seconds=Math.max(0,Math.ceil((threat.since+60-w.time)/10));
      const label=seconds?"追逐預警 · "+seconds+" 秒 ›":"追逐危險 ›";
      if(warning.textContent!==label)warning.textContent=label;
    }
    if (emergency) {
      const label =
        (emergency.drill ? "演練" : "警報") + " · " + emergency.stage + " ›";
      if (warning.textContent !== label) warning.textContent = label;
    }
    $("#info").textContent =
      (w.expedition?.backing?.float ? "∞ $" : "$") +
      w.cash.toLocaleString() +
      "　遊客 " +
      w.guests.length +
      "　動物 " +
      w.animals.length;
    if (v.scope) scopeReadout();
    if (tab === "指引") updateGuide();
    if (tab === "營運"&&$("#report")) updateReport();
    if (tab==="@營運") {
      const entry=section.querySelector("button");
      const label=w.open?"暫停入園":"開園";
      if(entry&&(entry.getAttribute("aria-label")!==label||!!section.querySelector('[aria-label="回覆調查隊"]')!==!!surveyPending(w)))render();
    }
    if (tab === "票價") updatePricing();
    if (tab === "客流") updateTraffic();
    if (tab === "茶屋調度") updateTea();
    refreshCare?.();
    if (focusIndex===-19 && !tool && !tab) {
      const c=w.depot?.courier;
      if(c) note("外援車 · "+(c.job===null?(c.qty?"退貨回倉":"空車回倉"):c.cross?.phase??(c.work?"卸貨":"配送"))+" · "+c.feed+" "+c.qty+" 份");
      else { focusIndex=-1;v.focus();note("外援車已回倉"); }
    }
    if ((focusIndex===-13||focusIndex===-14)&&!tool&&!tab)note(boatStatus(w));
    if ((focusIndex===-11||focusIndex===-12)&&!tool&&!tab)note(balloonStatus(w));
    if ((focusIndex === -5 || focusIndex === -6) && !tool && !tab) {
      const l = w.cable?.line;
      if (l) note(cableStatus(w, l));
      else focusIndex = -1;
    }
    if (focusIndex === -3 && !tool && !tab) {
      const l = w.transport?.line;
      if (l)
        note(
          "遊園接駁 · " +
            l.mode +
            " · 乘車 " +
            l.onboard.length +
            " 人 · 車資 $" +
            l.fare,
        );
      else focusIndex = -1;
    }
    if (v.following===-17 && !tool && !tab) {
      if(w.institute?.escort) note(escortStatus(w));
      else {v.focus();render();note(w.institute?.last??"護送專員已返站");}
    }
    if (focusIndex === -9 && !tool && !tab && w.docent)
      note("導覽員 · "+guideStatus(w)+" · 教材 "+w.docent.books);
    if (focusIndex === -8 && !tool && !tab && w.cleaning)
      note("清潔員 · "+cleaningStatus(w.cleaning)+" · 已交運 "+w.cleaning.trips+" 趟");
    if (focusIndex === -15 && !tool && !tab && w.personnel?.partner)
      note("維護乙 · " + w.personnel.partner.status + " · 已完成 " + w.personnel.partner.repairs + " 件");
    if (focusIndex === -7 && !tool && !tab && w.personnel)
      note("維護員 · " + w.personnel.status + " · 已完成 " + w.personnel.repairs + " 件");
    if (focusIndex === -2 && !tool && !tab) {
      if (!w.keeper) {
        focusIndex = -1;
        v.focus();
      }
      note(keeperText(w));
    }
    const a = w.animals[focusIndex];
    if (a && !tool) {
      const line =
        a.species +
        " " +
        a.id +
        " · " +
        (catalog[a.species].domain === "飛行" &&
        (a.t > 0 || a.passage) &&
        flightSegment(w,a)
          ? (a.rearedSince !== undefined && practiceStroke(flightProgress(a, a.t), a.passage?.length ?? 1, growth(a, w.time).young)
              ? "滑翔補拍" : flightFrame(flightProgress(a, a.t)).label) + " · "
          : "") +
        behaviour(a) +
        (a.rearedSince !== undefined && tab !== "個體"
          ? " · " + growth(a, w.time).stage
          : "") +
        (a.action === "休息" || tab === "個體"
          ? " · 體力 " + Math.round(a.energy)
          : "") +
        " · 飢餓 " +
        Math.round(a.hunger) +
        (catalog[a.species].domain === "水生"
          ? " · 水生"
          : " · 口渴 " + Math.round(a.thirst)) +
        " · 健康 " +
        healthText(a.health) +
        (catalog[a.species].domain === "水生" && a.hunger > 75
          ? " · 請補料或增設岸邊食臺"
          : "");
      if (tab === "個體") {
        $("#recallTree").hidden=!a.climb || !!a.climb.recall || a.climb.down!==undefined;
        const track = $("#maturity") as HTMLProgressElement;
        track.hidden = a.rearedSince === undefined;
        if (!track.hidden) track.value = 1 - growth(a, w.time).remaining;
        $("#needs").textContent =
          line +
          "\n" +
          growthText(a, w.time) + moultText(w,a) + coolingText(w,a) +
          "\n" +
          (a.memory
            ? "最近互動 · 同伴 " +
              a.memory.peer +
              " · " +
              Math.floor((w.time - a.memory.at) / 10) +
              " 秒前 · 累計 " +
              a.memory.count +
              " 次"
            : "尚無持續一秒的互動紀錄");
      } else if (!tab) {
        const peer = v.companion && w.animals.find((b) => b.id === v.companion);
        if (v.school.length)
          note(v.inspectingPond ? "巡查 " + v.school.length + " 尾 · 傷／餓優先 · 點編號看診" :
            a.species + " · " + v.school.length + " 尾同框 · 點編號追蹤");
        else if (peer)
          note(
            a.species +
              " " +
              a.id +
              (a.species===peer.species?" ＋ ":" → "+peer.species+" ") +
              peer.id +
              (a.rearedSince !== undefined || peer.rearedSince !== undefined
                ? " · " +
                  growth(a, w.time).stage +
                  "／" +
                  growth(peer, w.time).stage
                : "") +
              " · " +
              (a.contact?.peer === peer.id
                ? (familyContact(a, peer, w.time) ?? "互動中")
                : behaviour(a) + "／" + behaviour(peer)),
          );
        else note(line);
      }
    }
  }, 250);
  if (restored) {
    v.focus();
    note(recovered ? "已從自動備份復原，手動存檔未變更" : "已接續自動存檔");
  } else if (invalid) {
    pauseAutosave = true;
    note("自動存檔異常，暫停自動寫入。請至存檔查看。");
  }
  setInterval(() => {
    if (lesson||!pauseAutosave) save("自動");
  }, 60000);
}
start().catch((e) => {
  window.dispatchEvent(new Event("booterror"));
  note("載入失敗 · " + e.message);
  console.error(e);
});
