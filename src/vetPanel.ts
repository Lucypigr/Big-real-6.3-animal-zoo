import { protect, type WeatherInjury } from "./hazards.ts";
import { resetWorkzone } from "./workzones.ts";
import { workzonePanel } from "./workzonePanel.ts";
import {blocked as clinicBlock} from "./clinic.ts";
import {seniorAt} from "./growth.ts";
import { scheduleChecks,planComfort,seniorRounds,comfortRemaining } from "./rounds.ts";
import { onShift, shiftStatus } from "./shifts.ts";
import {
  closeWard,
  openWard,
  quoteWard,
  obstacle,
  protection,
} from "./ward.ts";
import { active } from "./expedition.ts";
import { healthText } from "./journal.ts";
import { gate, x, z, type World } from "./world.ts";
import {
  bookInjuries, recentTreatments, bookFollowUp, cancelFollowUp,
  zones, toggleRelief, toggleCircuit,
  stopChecks, checkStatus, inZone,
  prioritizeVisit, visitQueue, recruit,
  request,
  revoke,
  shift,
  provision,
  isolate,
  type Vet,
} from "./vet.ts";
type Action = (
  name: string,
  run: () => void,
  active?: boolean,
) => HTMLButtonElement;
function weatherNote(hit: WeatherInjury) {
  return hit.kind + " · " + hit.at/10 + " 秒 · " + coords(hit.cell) +
    (hit.kind === "熱浪" ? " 口渴 " : " 飢餓 ") + hit.need.toFixed(1);
}
const coords = (p: number) => x(p) + 1 + ", " + (z(p) + 1);
export function vetStatus(w: World) {
  const v = w.vet;
  if (!v) return "";
  const count = w.animals.filter((a) => a.health < 100).length;
  return (
    "\n獸醫 · " +
    (v.wear === 4
      ? "器材待保養"
      : !v.stock
        ? "待補藥"
        : !v.duty
          ? "排休"
          : v.status) +
    " · 健康受損 " +
    count +
    " 隻"
  );
}
function summary(w: World, v: Vet) {
  const staff = v.staff;
  const target = w.animals.find((a) => a.id === v.target);
  const hold = v.progress
    ? Math.ceil(((v.trained ? 20 : 40) - v.progress) / 10) + " 秒"
    : "";
  return [
    "巡診 · " +
      (v.duty
        ? v.energy < 25 && staff.p === gate
          ? "休息中"
          : v.wear === 4 && staff.p === gate
            ? "需保養"
            : v.status
        : staff.p === gate
          ? "排休"
          : v.status) +
      "　" +
      coords(staff.p),
    (target ? target.species + " #" + target.id + " " + hold + " · " : "") +
      "預約 " +
      v.orders.length +
      " · 體力 " +
      v.energy,
    "藥料 " +
      v.stock +
      "/6 · 器材餘 " +
      (4 - v.wear) +
      " 次 · 累計診察 " +
      v.checks +
      " 次，治療 " +
      v.treatments +
      " 次",
    !v.stock
      ? "缺藥，請排休回入口補藥，或先用照護的手動治療。"
      : "門內需乾地或食臺，無法靠岸時請整修工作門與岸線。",
  ].join("\n");
}
export function vetPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  focus: (id: number) => void,
  initial = 0,
  clinic?: () => void,
  access?: (id: number) => void,
) {
  const section = p.parentElement!;
  let page = initial && w.vet ? "個體" : "值班",
    message = "",
    key = "",
    offset = 0,
    selected = initial;
  let dispatch = new Map<number,string>(), dispatchAt = -1;
  let lastCheck = -1,
    warning = "";
  let mapping:(()=>void)|undefined;
  function set(next: string, info = "") {
    page = next;
    key = "";
    message = info;
    refresh();
  }
  function refresh() {
    if(mapping)return mapping();
    const v = w.vet;
    const zoneLabel=w.workzones?.獸醫 ? "自訂 "+w.workzones.獸醫.length+" 區" : v?.zone;
    const rows = v
      ? [summary(w, v)]
      : [
          "園區獸醫 · 每 10 秒值勤薪資 $16",
          "聘任含 2 份藥料。診察需抵達個體鄰格，正常健檢不扣藥。每 4 次診察需回站保養。",
          "啟用後，長時間缺水或飢餓可引起虛構病症「棲熱」，鄰格同種有接觸風險。可在個體名單採購接觸防護。",
        ];
    if (active(w, "預防疾病"))
      rows.push("沙盒 · 已預防棲熱。請繼續留意飲食與水質。");
    const a = w.animals.find((a) => a.id === selected);
    const eligible = page === "病歷" ? recentTreatments(w) : [];
    const follow = Object.keys(v?.followUp ?? {}).map(Number);
    const c = v?.cases[selected];
    const q = v?.ward;
    const affected = w.animals.filter(b => b.waterInjury);
    if (page === "值班" && affected.length)
      rows.push("水質受損 " + affected.length + " 隻 · 請查水電管網並安排治療");
    const thermal = page === "值班" || page === "冷熱" ? w.animals.filter(b=>b.weatherInjury) : [];
    const event = w.hazards?.current;
    const climate = event && event.kind !== "風暴" ? event : undefined;
    const fee = climate && !climate.protected ? (w.time < climate.start ? 45 : 90) : 0;
    if (page === "值班" && thermal.length) rows.push("冷熱受傷 " + thermal.length + " 隻 · 請安排巡診");
    const roster=page==="冷熱" ? thermal : page==="水質" ? affected : page==="候診" && v
      ? v.orders.flatMap(id => w.animals.find(b=>b.id===id) ?? [])
      : page==="定期" ? w.animals.filter(b=>v?.rounds?.[b.id]) : [];
    if(offset>=roster.length)offset=0;
    const shown=roster.slice(offset,offset+4);
    const entry=v?.rounds?.[selected];
    const senior=a && w.time>=seniorAt(a);
    const plannedAt=a && !senior && Number.isFinite(seniorAt(a)) ? seniorAt(a) : 0;
    const remaining=comfortRemaining(w,selected);
    const elders=page==="定期"&&v?w.animals.filter(b=>inZone(b,v.zone,w)&&w.time>=seniorAt(b)):[];
    if (v && page === "冷熱") {
      rows.length = 0;
      rows.push("冷熱照護 · 待治 " + roster.length + " 隻 · 藥料 " + v.stock,
        climate ? climate.kind + (climate.protected ? " · 已部署溫控" :
          fee === 45 ? "預警 · 提早部署可省 $45" : "中 · 部署溫控可阻止後續冷熱傷害") : "目前沒有熱浪或寒流",
        "熱浪時檢查水岸，寒流時補滿食臺。口渴或飢餓超過 75 就有風險。溫控不會治好舊傷。");
      for (const b of shown) {
        const state = v.target === b.id ? "出診中" : v.orders.includes(b.id) ? "候診" :
          !inZone(b,v.zone,w) ? "工作區外" : "待安排";
        rows.push(b.species + " #" + b.id + " · 健康 " + healthText(b.health) +
          " · " + state + "\n" + weatherNote(b.weatherInjury!));
      }
    }
    if (v && page === "水質") {
      rows.length = 0;
      rows.push("水質追蹤 · 待治 " + roster.length + " 隻 · 藥料 " + v.stock,
        "顯示最近一次受損的格位與過濾缺損。缺損超過 50 會持續傷害，請查水電管網。復供後仍需治療。");
      for (const b of shown) {
        const hit = b.waterInjury!;
        const state = v.target === b.id ? "出診中" : v.orders.includes(b.id) ? "候診" :
          !inZone(b,v.zone,w) ? "工作區外" : "待安排";
        rows.push(b.species + " #" + b.id + " · 健康 " + healthText(b.health) +
          " · " + state + "\n" + coords(hit.cell) + " 缺損 " + hit.loss +
          " · 目前缺損 " + (w.utilities?.waterLoss[b.p] ?? 0));
      }
      if (!roster.length) rows.push("目前無待治個體，可至病歷查閱已完成的診察。");
    }
    if (v && page === "候診") {
      if (!key || dispatchAt !== w.time) {
        dispatch = visitQueue(w);
        dispatchAt = w.time;
      }
      rows.length = 0;
      rows.push("單次預約 · " + roster.length + " 隻 · " + zoneLabel,
        w.watch?.incident ? "安全警報，暫停派工" :
        !v.duty ? "排休中" : !onShift(w,"獸醫") ? shiftStatus(w,"獸醫") :
        v.wear >= 4 ? "器材待保養" : v.energy < 25 ? "體力不足" : v.status,
        "候選依入口派工試算，含自動急診和定巡。提前只改預約順序，危急優先，不中斷出診。");
      if (!shown.length) rows.push("尚無預約，請從個體名單安排。");
      shown.forEach((b,i) => rows.push((offset+i+1) + ". " + b.species + " #" + b.id +
        (b.health < 50 ? " · 危急" : "") + " · " + dispatch.get(b.id)));
    }
    if(v && page==="定期"){
      rows.length=0;
      rows.push("定期巡檢 · "+roster.length+" 隻 · "+zoneLabel,
        "新登記即排首診，之後從完成日起算。危急優先，接著單次預約、到期巡檢。僅預約模式仍執行。每 4 診需保養。",
        "器材餘 "+(4-v.wear)+" 次 · 藥料 "+v.stock+" 份 · "+v.status);
      const tune = v.wear === 4;
      const station = v.clinic;
      if (station && !station.trip && (tune ? station.bench?.auto : station.auto && v.stock <= 1)) {
        const reason = clinicBlock(w, tune);
        if (reason) rows.push((tune ? "自動整備" : "自動補藥")+"暫停 · "+reason);
      }
      if(v.circuit)rows.push("連續巡檢 · 完診後就近接續到期任務，體力不足或需補給時返站。");
      const outside=roster.filter(b=>!inZone(b,v.zone,w)&&v.rounds![b.id].due<=w.time&&v.target!==b.id);
      rows.push("區外到期 "+outside.length+" 隻 · "+(v.relief?"逾期 10 秒可跨區派診，原工作區不變。":"跨區支援關閉。開啟後可接手逾期 10 秒的區外巡檢。"));
      rows.push("工作區高齡 "+elders.length+" 隻 · 高齡照護會改為每日巡檢。完成後一園日額外行動耗能由 15% 降至 5%。");
      for(const b of shown){
        const r=v.rounds![b.id];
        rows.push(b.species+" #"+b.id+(r.autoComfort?" · 已預約高齡":r.comfortSince!==undefined?" · 高齡":"")+" · 每 "+r.days+" 日 · "+r.checks+" 診 · "+checkStatus(w,b));
      }
    }
    if (v && page === "休養區" && q) {
      if (lastCheck !== w.time || !key) {
        warning = obstacle(w);
        lastCheck = w.time;
      }
      const issue = warning;
      rows.push(
        "全區休養 · 暫停觀賞與配對，阻斷棲熱接觸。原地照護，仍需補足食水。",
        "診察 " +
          q.examined.length +
          " / " +
          q.ids.length +
          " 隻 · 穩定 " +
          q.stable / 10 +
          " / " +
          q.duration / 10 +
          " 秒",
        issue ||
          (q.stable === q.duration
            ? "已達標，可解除休養並取得 120 秒接觸防護。"
            : "每秒確認健康、食水及水質。異常時重新計時。"),
        "取消不退款，已出診的獸醫繼續工作。",
      );
    }
    if (v && page === "值班") {
      const last = v.history.at(-1);
      if (last)
        rows.push(
          "最近 #" + last.id + " · " + last.finding + " · " + last.outcome,
        );
      rows.push(
        "危急個體優先，再依預約與距離派工。每次消耗 25 體力，回站每秒回復 5。可按中央走道分區或自訂巡診範圍。",
        "待診 " +
          v.orders.length +
          " 隻 · " +
          (w.shifts?.獸醫 ? shiftStatus(w,"獸醫") : v.duty ? "值勤 $16 / 10 秒" : "排休不計薪") +
          (v.auto ? " · 自動派工" : " · 僅預約"),
      );
    } else if (v && page === "整備")
      rows.push(
        (w.shifts?.獸醫 ? "排休返程仍計薪，回站後停薪並可整備。" : "排休即停止計薪並返回入口，保留預約。等獸醫回站後補藥、保養或訓練。") +
          (v.trained
            ? "進階診察 2 秒。"
            : "訓練後診察時間由 4 秒縮短至 2 秒。"),
      );
    else if (v && page === "病歷") {
      rows.push(
        "治療滿 30 秒可到場複診一次。可提前預約，僅預約模式也會出診。健康正常不耗藥。",
      );
      for (const id of follow) {
        const patient = w.animals.find(b => b.id === id)!;
        const left = v.followUp![id] - w.time;
        const status = left > 0 ? Math.ceil(left / 10) + " 秒後" :
          v.target === id ? (v.progress ? "診察中" : "出診中") :
          !inZone(patient,v.zone,w) ? "請切換全園" :
          w.watch?.incident ? "安全警報" :
          !v.duty || !onShift(w,"獸醫") ? "待上班" :
          v.wear === 4 ? "待保養" :
          !v.stock && patient.health < 100 ? "待補藥" :
          "待派工，請保持通路";
        rows.push(patient.species + " #" + id + " 複診 · " + status);
      }
      rows.push(
        "最近 12 次 · 缺水請檢查可達水岸，飢餓請檢查食臺與配送。",
      );
      for (const r of [...v.history].reverse())
        rows.push(
          "#" +
            r.id +
            " · " +
            r.at / 10 +
            " 秒 · " +
            r.finding +
            " · 健康 " +
            healthText(r.before) +
            " · " +
            r.outcome +
            (r.weatherInjury ? "\n" + weatherNote(r.weatherInjury) : "") +
            (r.waterInjury ? "\n受損於 " + r.waterInjury.at / 10 + " 秒 · " +
              coords(r.waterInjury.cell) + " 缺損 " + r.waterInjury.loss : ""),
        );
    } else if (v && page === "個體" && a) {
      rows.push(
        a.species +
          " #" +
          a.id +
          " · " +
          coords(a.p) +
          " · 健康 " +
          healthText(a.health),
      );
      if (a.weatherInjury) rows.push(weatherNote(a.weatherInjury));
      if (a.waterInjury) rows.push("最近水質受損 · " + a.waterInjury.at/10 +
        " 秒 · " + coords(a.waterInjury.cell) + " 缺損 " + a.waterInjury.loss +
        "。請修復淨水泵並治療，接觸防護無法改善水質。");
      if (v.clearance?.[a.id] !== undefined)
        rows.push(
          "結案接觸防護剩 " +
            Math.max(
              0,
              Math.ceil((protection + v.clearance[a.id] - w.time) / 10),
            ) +
            " 秒",
        );
      if (!q) {
        const offer = quoteWard(w, a.id);
        rows.push(
          "全區休養會暫停觀賞、配對並預約全區 " +
            offer.members.length +
            " 隻巡診。健康穩定 " +
            offer.duration / 10 +
            " 秒可結案，提供 120 秒接觸防護。",
        );
      }
      if (c)
        rows.push(
          "棲熱 · " +
            (c.source ? "接觸 #" + c.source : "長期飲食失衡") +
            " · " +
            (c.isolated
              ? "已阻斷接觸風險，仍需治療"
              : "可先採接觸防護，再安排治療。"),
        );
      else
        rows.push(
          "可預約一般健檢。若體況受損，抵達診察完成時會用 1 份藥料治療。",
        );
    }
    if (v && page==="個體" && a && entry)
      rows.push("每 "+entry.days+" 日巡檢 · "+entry.checks+" 診 · "+checkStatus(w,a));
    if(v&&page==="個體"&&plannedAt&&entry)
      rows.push((entry.autoComfort?"已預約高齡照護":"可預約高齡照護")+" · 約 "+Math.ceil((plannedAt-w.time)/10)+" 秒後進入老年。預約後屆時轉每日巡檢，實際完診後才降低耗能。停巡會取消預約。");
    if(v&&page==="個體"&&senior)rows.push(remaining?"高齡照護 · 額外耗能 5% · 剩 "+Math.ceil(remaining/10)+" 秒":
     (entry?.comfortSince!==undefined?"高齡照護待診 · ":"")+"每日到期巡檢完成後，一園日額外行動耗能由 15% 降至 5%。停巡或改週期即結束。");
    if (message) rows.push(message);
    const text = rows.join("\n");
    if (p.textContent !== text) p.textContent = text;
    const mode = [
      !!v,
      page === "冷熱" ? fee : "",
      eligible.join("/"), follow.join("/"),
      page,
      v?.duty,
      v?.zone, v?.relief, v?.circuit,
      v?.auto,
      v?.trained,
      v?.orders.includes(selected),
      v?.target === selected,
      page === "候診" ? v?.target : "",
      senior,plannedAt,entry?.autoComfort,entry?.comfortSince,elders.length,entry?.days, shown.map(b=>b.id).join(),roster.length,
      page === "名單"
        ? w.animals.map((b) => [b.id, b.health < 100]).join()
        : "",
      c?.isolated,
      q?.started,
      q?.examined.join(),
      q && q.stable === q.duration,
    ].join();
    if (key === mode) return;
    key = mode;
    section.replaceChildren(p);
    section.scrollTop = 0;
    if (!v) action("聘請獸醫 $120", () => {
      const error = recruit(w);
      set(!error && a ? "個體" : page, error);
    }, true);
    else if (page === "值班") {
      if (q) action("休養區進度", () => set("休養區"), true);
      action("個體名單", () => set("名單"), true);
      action("冷熱照護", () => { offset=0; set("冷熱"); });
      action("水質追蹤", () => { offset=0; set("水質"); });
      action("預約候診", () => { offset=0; set("候診"); });
      action("定期巡檢", () => set("定期"));
      if (clinic) action("園區診療站", clinic);
      action("追蹤獸醫", () => focus(-4));
      action("藥箱整備", () => set("整備"));
      action("病歷", () => set("病歷"));
      if (follow.length) action("複診 " + follow.length + " 隻", () => set("病歷"));
      action(v.auto ? "改為僅預約" : "恢復自動巡診", () => {
        w.vet!.auto = !w.vet!.auto;
        set(page);
      });
      action("自訂巡診區",()=>{
        section.replaceChildren(p);
        section.scrollTop=0;
        mapping=workzonePanel(w,p,action,()=>{mapping=undefined;set("值班")},"獸醫");
      },!!w.workzones?.獸醫);
      action("工作區 · " + zoneLabel, () => {
        const next=w.workzones?.獸醫?"全園":zones[(zones.indexOf(v.zone)+1)%zones.length];
        resetWorkzone(w,"獸醫");
        v.zone=next;
        set(page, "現有出診結束後按新工作區派工");
      });
    } else if (page === "水質" || page === "冷熱") {
      if (page === "冷熱" && fee) action("部署溫控 $" + fee, () => {
        if (!climate || w.hazards?.current !== climate || (w.time < climate.start ? 45 : 90) !== fee)
          return set(page, "預警已變動，請重新確認費用");
        set(page, protect(w));
      });
      if (roster.length) action("批次預約受損個體", () => {
        const result = bookInjuries(w, page === "冷熱" ? "weatherInjury" : "waterInjury");
        set(page,"新增 " + result.added + " · 已安排 " + result.existing +
          (result.blocked.length ? " · 未排 " + result.blocked.length + " · " + result.blocked[0] : ""));
      },true);
      for (const b of shown)
        action("查看 #" + b.id, () => { selected=b.id; set("個體"); });
      if (offset) action("上四筆",()=>{offset-=4;set(page);});
      if (offset+4<roster.length) action("下四筆",()=>{offset+=4;set(page);});
      action("預約候診",()=>{offset=0;set("候診");});
      action("病歷",()=>set("病歷"));
      action("藥箱整備",()=>set("整備"));
    } else if (page === "病歷") {
      for (const id of follow)
        action("取消複診 #" + id, () => {
          cancelFollowUp(w, id);
          set(page, "已取消複診，其他診察安排保留");
        });
      for (const id of eligible)
        action("預約複診 #" + id, () => set(page, bookFollowUp(w, id) || "已加入單次複診"), true);
      action("藥箱整備", () => set("整備"));
    } else if (page === "候診") {
      for (const b of shown) {
        action("查看 #" + b.id, () => { selected=b.id; set("個體"); });
        if (v.orders[0] !== b.id && v.target !== b.id)
          action("提前 #" + b.id, () => {
            const error = prioritizeVisit(w,b.id);
            offset=0;
            set(page,error || "已將 #" + b.id + " 移至預約首位");
          });
      }
      if (offset) action("上四筆",()=>{offset-=4;set(page);});
      if (offset+4<roster.length) action("下四筆",()=>{offset+=4;set(page);});
      action("個體名單",()=>set("名單"));
      action("藥箱整備",()=>set("整備"));
    } else if (page === "定期") {
      action(v.circuit?"關閉連續巡檢":"開啟連續巡檢",()=>{
        toggleCircuit(v);
        set(page,v.circuit?"移動途中會預先前往個體下一格旁等候。":"完成目前診察後返回入口。");
      });
      action(v.relief?"關閉跨區支援":"開啟跨區支援",()=>{
        toggleRelief(v);
        set(page,"既有出診繼續，後續派工依新設定。");
      });
      if(elders.length)action("工作區高齡照護",()=>set(page,seniorRounds(w,elders.map(b=>b.id))));
      action("登記工作區 · 每 3 日", () => {
        const ids=w.animals.filter(b=>inZone(b,v.zone,w)&&!v.rounds?.[b.id]).map(b=>b.id);
        set(page,ids.length?scheduleChecks(w,ids,3):"此區沒有尚未登記的個體");
      });
      action("個體名單",()=>set("名單"));
      for(const b of shown)action("調整 #"+b.id,()=>{selected=b.id;set("個體");});
      if(offset>0)action("上一組",()=>{offset-=4;set(page);});
      if(offset+4<roster.length)action("下一組",()=>{offset+=4;set(page);});
      action("追蹤獸醫",()=>focus(-4));
      action("藥箱整備",()=>set("整備"));
    } else if (page === "休養區" && q) {
      action(
        "確認結案",
        () => {
          const msg = closeWard(w);
          set(msg ? page : "值班", msg || "休養完成，已恢復觀賞");
        },
        true,
      );
      for (const id of q.ids)
        action("#" + id + (q.examined.includes(id) ? " 已診" : " 待診"), () => {
          selected = id;
          set("個體");
        });
      action("取消休養", () => {
        if (confirm("取消本區休養？不退費，不取得結案防護。"))
          set("值班", closeWard(w, true));
      });
    } else if (page === "整備") {
      action("補 3 份藥 $60", () => set(page, provision(w, "補藥")));
      action("保養 $25", () => set(page, provision(w, "保養")));
      if (!v.trained)
        action("訓練 $160", () => set(page, provision(w, "訓練")));
    } else if (page === "名單") {
      const list = [...w.animals].sort((a, b) => a.health - b.health);
      if (!list.length) action("尚無個體 · 返回", () => set("值班"));
      for (const b of list)
        action(
          b.species + " #" + b.id,
          () => {
            selected = b.id;
            set("個體");
          },
          b.health < 100,
        );
    } else if (page === "個體" && a) {
      if (access) action("檢查巡診通路", () => access(a.id));
      if (v.orders.includes(selected))
        action("取消預約", () => {
          revoke(w, selected);
          set(page, "已取消，若需停止自動派工請切換僅預約");
        });
      else if (v.target !== selected)
        action(
          "預約巡診",
          () =>
            set(page, request(w, selected) || "已加入預約，請確認當班與工作區"),
          true,
        );
      action("預約候診", () => { offset=0; set("候診"); });
      if (q) action("休養區進度", () => set("休養區"));
      else
        action("全區休養 $" + quoteWard(w, a.id).cost, () => {
          const msg = openWard(w, a.id);
          set(msg ? page : "休養區", msg);
        });
      if (c && !c.isolated && !q?.ids.includes(a.id))
        action("接觸防護 $15", () => set(page, isolate(w, selected)));
      if(plannedAt&&entry)
        action(entry.autoComfort?"取消轉入高齡照護":"預約轉入高齡照護",
          ()=>set(page,planComfort(w,selected,!entry.autoComfort)));
      if(senior){
        if(entry?.comfortSince===undefined)action("安排高齡照護",()=>set(page,seniorRounds(w,[selected])));
        else action("改回一般日巡",()=>{
          delete w.vet!.rounds![selected].comfortSince;
          set(page,"已結束高齡照護，保留每日巡檢");
        });
      }
      for(const d of [1,3,7] as const)
        action("每 "+d+" 日巡檢",()=>set(page,scheduleChecks(w,[selected],d)),entry?.days===d);
      if(entry)action("停止定期巡檢",()=>{
        stopChecks(w,selected);
        set(page,"已移出定期名單，單次預約和自動急診保留");
      });
      action("定期巡檢",()=>set("定期"));
      action("追蹤個體", () => focus(selected));
      action("個體名單", () => set("名單"));
    }
    if (v && (page === "值班" || page === "整備"))
      action(v.duty ? "排休返站" : "開始值班", () => {
        shift(w);
        set(page);
      });
    if (page !== "值班") action("返回值班", () => set("值班"));
    action("返回營運", back);
  }
  refresh();
  return refresh;
}
