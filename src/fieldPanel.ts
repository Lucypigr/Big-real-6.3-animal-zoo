import {rosterFilter} from "./rosterFilter.ts";
import {reading,sectionFor} from "./strata.ts";
import {vehicle,handover} from "./escortVehicle.ts";
import { recallEscort, escortStatus } from "./transfer.ts";
import { ageDays, enrollRange, intervene, rangeReport, responses } from "./range.ts";
import {digPanel} from "./digPanel.ts";
import {pending,sites,eventFor} from "./dig.ts";
import { hatchStatus, recallHatch } from "./hatch.ts";
import { respond, signs, stopSurvey, support } from "./monitor.ts";
import { acceptLetter, paths, progress, reply } from "./letters.ts";
import { supplied } from "./utilities.ts";
import { researchPanel, researchStatus } from "./researchPanel.ts";
import { covered, duration, commissionCost } from "./institute.ts";
import { gate, catalog, type Species, type World } from "./world.ts";
import { targets } from "./welfare.ts";
import { notes } from "./care.ts";
import { plate } from "./fieldGuide.ts";
import {
  extinct,
  nextTask,
  commission,
  chance,
  projects,
  establish,
  supplies,
  exhibit,
  reserve,
  archiveCase,
  waitCase, removeWaiting, caseHold,
  canRelease,
  foundation,
  shipment,
} from "./institute.ts";

type Action = (
  label: string,
  fn: () => void,
  active?: boolean,
) => HTMLButtonElement;
export type FieldState = {
  search?: { query:string; filter:string };
  digSite?:number;
  records?:boolean;
  research?: boolean;
  mail?: boolean;
  tracking?: boolean;
  species?: Species;
  filter: "全錄" | "園內" | "現代" | "史前";
  message?: string;
};
export function fieldPanel(
  w: World,
  state: FieldState,
  p: HTMLElement,
  action: Action,
  refresh: () => void,
  back: () => void,
  focus: (id: number) => void,
  place: (escort?:boolean) => void,
  preview: (species:Species)=>void,
) {
  if (state.research)
    return researchPanel(w, p, action, () => {
      state.research = false;
      state.message = "";
      refresh();
    });
  const section = p.parentElement!;
  const add = <K extends keyof HTMLElementTagNameMap>(
    kind: K,
    text: string,
  ) => {
    const el = document.createElement(kind);
    el.textContent = text;
    section.append(el);
    return el;
  };
  const run = (fn: () => string, done: string) => {
    state.message = fn() || done;
    refresh();
  };
  const select = (species?: Species) => {
    state.message = "";
    state.species = species;
    refresh();
  };
  const s = w.institute,
    c = s?.current,
    n = state.species;
  const header = () => {
    const status = c
      ? c.species +
        " · " +
        c.phase +
        (pending(w) ? " · 等待現場決策" : c.due ? " · " + Math.ceil((c.due - w.time + (c.dig?.wait??0)) / 10) + " 秒" : "")
      : s?.last;
    return (
      (s
        ? "入口研究站   耗材 " + s.materials + "/15   保育點 " + s.points
        : "霧溪谷   /   自然研究所") +
      (s && !supplied(w, gate) ? "\n水電中斷 · 研究與解說暫停" : "") +
      researchStatus(w) +
      (s?.waiting ? "\n物種候補 " + s.waiting.length + " · " + s.waiting[0] + " · " + caseHold(w) : "") +
      (s?.escort?"\n"+escortStatus(w):"") +
      (hatchStatus(w)?"\n"+hatchStatus(w):"") +
      (status ? "\n" + status : "") +
      (state.message ? "\n" + state.message : "")
    );
  };
  p.id = "fieldStation";
  p.setAttribute("aria-live", "polite");
  p.textContent = header();
  const openDig=(i?:number)=>{state.digSite=i;state.message="";refresh()};
  if(s&&n&&state.digSite!==undefined&&(nextTask(w,n)==="發掘"||c?.dig&&c.species===n)){
    return digPanel(w,n,c?.dig?.site??state.digSite,p,action,openDig,()=>openDig(),run,header);
  }
  if(s&&state.records){
    action("返回研究站",()=>{state.records=false;select()});
    add("h3","調查手記 · 最近六次地圖發掘");
    for(const r of [...(s.digs??[])].reverse()){
      if(r.first){
        const route = r.second ? [r.first,r.second,r] : [r.first,r];
        add("small",route.map((leg,i)=>["第一站","第二站","第三站"][i]+" · "+sites[leg.site].name).join(" → "));
        for(const leg of route.slice(0,-1)){
          const event=eventFor(s.seed,r.attempt,leg.site);
          add("p",leg.decision==="試掘"?sectionFor(s.seed,r.attempt,leg.site).clue+" → "+reading(s.seed,r.attempt,leg.site,leg.row!):event[0]+" → "+event[leg.decision==="裝備"?1:2]);
        }
      }
      const incident=eventFor(s.seed,r.attempt,r.site);
      add("small",sites[r.site].name+" · 第 "+r.attempt+" 次委託 · "+(r.found?"入藏":"線索中斷"));
      if(r.decision==="試掘")
        add("p",sectionFor(s.seed,r.attempt,r.site).clue+" → "+reading(s.seed,r.attempt,r.site,r.row!));
      else add("p",incident[0]+" → "+incident[r.decision==="裝備"?1:2]);
      action("查閱"+r.species,()=>{state.records=false;select(r.species)});
    }
    const count=s.digs?.at(-1)?.attempt;
    return ()=>{
      if(s.digs?.at(-1)?.attempt!==count){refresh();return}
      const label=header();if(p.textContent!==label)p.textContent=label;
    };
  }
  if (s && state.tracking) {
    const book = s.monitor;
    const m = book?.live;
    const previous = book?.last;
    const summary = add("p", "");
    const study = book?.range;
    const day = study && ageDays(study,w.time);
    const report = study && rangeReport(study,w.time,s.seed);
    if (previous && previous.score>=80 && previous.records.length>=3 &&
        previous.serial!==study?.serial && (!study || report?.done)) {
      action("年度觀察 $50",()=>run(()=>enrollRange(w),"已啟用 12 日觀察，使用 1 份耗材"));
      add("small","觀察上次成功追蹤的個體。下次交接結案將更新候選，新觀察會替換舊報告。");
    }
    let countdown: HTMLElement | undefined;
    if(study && report && day!==undefined){
      const location=canRelease(study.species)?"原棲地":"保護區";
      add("p",location+" · "+study.species+" #"+study.serial+" · "+report.place+
        "\n體況 "+report.health+" · 體力 "+report.energy+" · 到訪 "+[1,2,4].filter(bit=>bit&report.visited).length+"/3 區");
      if(!report.done){
        countdown=add("small","");
        add("p","第 "+(day+1)+" 日預報 · "+report.forecast+(report.action?" · 已派 "+report.action:""));
        if(!report.action)for(const task of responses)
          action(task+" $30",()=>run(()=>intervene(w,task),"已派出巡護隊"));
        add("small","每日可派一次，耗材 1。短缺時恢復食源，受阻時清理通道，庇護受損時修復。每天 60 秒，野外活動不因研究站斷電停止。第 12 日結束時到訪三區、體況至少 80 且體力至少 50，得 1 保育點。");
      }else add("p",report.success?"年度適應成功 · 已得 1 保育點":"年度未達標 · 合作單位接手照護");
      if(report.rows.length){
        const detail=add("details","");
        const title=document.createElement("summary");
        title.textContent="逐日行蹤 · "+report.rows.length+" 日";
        detail.append(title);
        for(const row of [...report.rows].reverse()){
          const line=document.createElement("p");line.textContent=row;detail.append(line);
        }
      }
    }
    const waiting = !!m?.remaining;
    if (m) {
      if (!waiting)
        for (const step of support)
          action(step + " $25", () =>
            run(() => respond(w, step), "已記入追蹤報告"),
          );
      action("結束追蹤", () => {
        if (confirm("提早結束將交回合作單位，無結案保育點。"))
          run(() => stopSurvey(w), "已結束");
      });
    }
    action("回到研究站", () => {
      state.tracking = false;
      state.message = "";
      refresh();
    });
    if (s.materials <= 10)
      action("補充 5 份 $" + shipment, () =>
        run(() => supplies(w), "已補充耗材"),
      );
    add(
      "small",
      "交接初期每 30 秒一次觀察，天候會延長調查，停電時暫停。依跡象選擇行動，每次 $25 和耗材 1。吻合 +20，偏離 −10。至少 3 次且穩定度達 80 得 1 保育點，最多 6 次。",
    );
    for (const r of [...((m ?? previous)?.records ?? [])].reverse())
      add("p", r.at / 10 + " 秒 · " + r.measure + " · 穩定度 " + r.score);
    const update = () => {
      if (waiting !== !!m?.remaining || (study && ageDays(study,w.time)!==day)) {
        state.message = "";
        refresh();
        return;
      }
      if (countdown && study) {
        const label="下次回報剩 "+Math.ceil((600-(w.time-study.start)%600)/10)+" 秒";
        if(countdown.textContent!==label)countdown.textContent=label;
      }
      p.textContent = header();
      summary.textContent =
        "追蹤完成 " +
        (book?.completed ?? 0) +
        " 次 · 未完成 " +
        (book?.aborted ?? 0) +
        " 次\n" +
        (m
          ? m.species +
            " · " +
            (canRelease(m.species) ? "原棲地" : "保護區") +
            " · 穩定度 " +
            m.score +
            " · 第 " +
            (m.records.length + 1) +
            " 次\n" +
            (waiting
              ? "現場觀察剩 " + Math.ceil(m.remaining / 10) + " 秒"
              : signs(m))
          : previous
            ? "上次交接 · " + previous.species + " · 穩定度 " + previous.score
            : "通過檢疫後，交接時可加選長期追蹤。");
    };
    update();
    return update;
  }
  if (s && state.mail) {
    action("回到研究站", () => {
      state.mail = false;
      state.message = "";
      refresh();
    });
    const updateHeader = () => {
      if (
        state.message === "先讓遊客完成一次解說" &&
        s.cases.some((c) => c.lessons)
      )
        state.message = "第一封邀請已開放";
      const label = header();
      if (p.textContent !== label) p.textContent = label;
    };
    const history = s.letters?.history ?? [];
    for (const letter of history) {
      const path = paths[letter.choice];
      add("small", path.name + " · 已獲 " + path.points + " 保育點");
      add("p", path.end);
    }
    const job = progress(w);
    if (job) {
      const status = add("p", "");
      const update = () => {
        const now = progress(w);
        if (!now) return;
        const text =
          now.path.name +
          " · " +
          now.path.goal +
          " " +
          now.done +
          "/" +
          now.path.need +
          " · " +
          (now.left < 0 ? "已逾期" : Math.ceil(now.left / 10) + " 秒");
        if (status.textContent !== text) status.textContent = text;
      };
      update();
      const button = action(
        "提交成果",
        () => run(() => reply(w), "已收到回信"),
        true,
      );
      const sync = () => {
        updateHeader();
        update();
        const now = progress(w);
        if (!now) return;
        const name = now.left < 0 ? "重新選信" : "提交成果";
        if (button.textContent !== name) button.textContent = name;
        button.disabled = now.left >= 0 && now.done < now.path.need;
      };
      sync();
      return sync;
    }
    if (history.length === 2) {
      add("p", "兩期委託都已完成。謝謝你把園區的故事帶回河谷。");
      return updateHeader;
    }
    add(
      "p",
      history.length
        ? "第二期 · 選一個安置計畫。完成檢疫後由研究站送出個體。"
        : "第一期 · 選一個解說計畫。開設解說後，遊客在觀景臺看見物種才計入。",
    );
    add("small", "每期二選一，接案後起算，限時內回來提交。逾期可改選。");
    for (const i of [history.length * 2, history.length * 2 + 1]) {
      const path = paths[i];
      add("p", path.ask);
      add(
        "small",
        path.goal +
          " × " +
          path.need +
          " · " +
          path.seconds +
          " 秒 · " +
          path.points +
          " 保育點",
      );
      action(
        "回信給" + path.name,
        () => run(() => acceptLetter(w, i), "已接案"),
        true,
      );
    }
    return updateHeader;
  }
  const escort=s?.escort;
  const outbound=escort?.job!=null;
  if(escort){
    action("追蹤護送專員",()=>focus(-17));
    if(outbound)action("召回護送",()=>run(()=>recallEscort(w),"案件保留至返站"));
  }
  if(c?.dig)action("查看現場 · "+sites[c.dig.site].name,()=>{state.species=c.species;openDig(c.dig!.site)},true);
  if(w.vet?.clinic?.hatch?.staff?.job!=null){
    action("追蹤復育專員",()=>focus(-16));
    action("轉回入口培育",()=>run(()=>recallHatch(w),"沿用剩餘工時與原費用，成功率回到 70%。"));
  }
  if(s?.digs?.length&&!n)action("調查手記",()=>{state.records=true;refresh()});
  if (s && !n)
    action("河谷來信", () => {
      state.mail = true;
      state.message = "";
      refresh();
    });
  if (s)
    action("保育追蹤", () => {
      state.tracking = true;
      state.message = "";
      refresh();
    });
  if (n) action("返回圖鑑", () => select());
  else action("返回營運", back);
  if (c && c.species !== n)
    action("查看" + c.species + "委託", () => select(c.species), true);
  if (!s)
    action(
      "設置研究站 $" + foundation,
      () => run(() => establish(w), "已配置 5 份耗材"),
      true,
    );
  else if (s.materials <= 10)
    action("補充 5 份 $" + shipment, () =>
      run(() => supplies(w), "已補充耗材"),
    );
  if (s)
    action("園區研究樹", () => {
      state.research = true;
      refresh();
    });
  if (!n) {
    add(
      "p",
      s
        ? "研究站可同時受理一件物種委託及一件分析室專案，費用含專員工資。園區暫停時工作也會暫停。"
        : "點選物種查閱習性、定位個體。入口設站後可受理救援與虛構復育，並為觀景臺選定解說物種。",
    );
    if (s?.waiting) {
      add("small", "依序派案，尚未派出的物種可免費取消。");
      for (const name of s.waiting)
        action("取消候補 · " + name, () => run(() => removeWaiting(s, name), "已取消候補"));
    }
    for (const k of ["全錄", "園內", "現代", "史前"] as const)
      action(
        k,
        () => {
          state.filter = k;
          select();
        },
        state.filter === k,
      );
    const search=rosterFilter(section,state.search??={query:"",filter:""},true);
    for (const name of Object.keys(catalog) as Species[]) {
      const count = w.animals.filter((a) => a.species === name).length;
      if (
        (state.filter === "園內" && !count) ||
        (state.filter === "現代" && extinct(name)) ||
        (state.filter === "史前" && !extinct(name))
      )
        continue;
      const b = action(name, () => select(name));
      search.items.set(b,name);
      b.className = "deck";
      b.setAttribute("aria-label", name + "圖鑑");
      b.append(
        document.createTextNode(
          "　" +
            catalog[name].domain +
            (count ? " · " + count + " 隻" : "") +
            (covered(w, name) ? " · 解說中" : ""),
        ),
      );
    }
    search.update();
    if (state.filter === "園內" && !w.animals.length)
      add("p", "目前沒有動物。請從照護引進，或在全錄申請救援。");
  } else {
    const page = plate(n),
      model = catalog[n],
      target = targets[n],
      record = s?.cases.find((r) => r.species === n);
    const resident = w.animals.find((a) => a.species === n);
    const title = add("h3", n + "　" + model.domain);
    title.append(document.createElement("br"));
    const latin = document.createElement("i");
    latin.textContent = page.latin;
    title.append(latin);
    action("試算成體引進",()=>preview(n));
    if (s && s.waiting?.includes(n))
      action("取消物種候補", () => run(() => removeWaiting(s,n), "已取消候補"));
    else if (s && c && c.species !== n) {
      const first = extinct(n) ? "發掘" : "救援";
      add("small","最多候補五件。結案後依序自動啟動首段，派案才扣耗材 1 份及當時費用，若有增援另加 $15。檢疫、重試與安置由你決定。");
      action("候補" + first + " · 基本 $" + projects[first].cost,
        () => run(() => waitCase(w,n), "已加入候補，返回圖鑑可取消"));
    }
    if (s && (!c || c.species === n)) {
      const t = nextTask(w, n);
      if (t) {
        const job = projects[t],
          fee = commissionCost(w, t),
          odds = chance(t, false);
        const outcome =
          c?.phase === "待治療"
            ? "檢疫未通過，留在隔離區接受照護。"
            : c?.phase === "線索中斷"
              ? "地層破碎。可另派調查隊或結案。"
              : c?.phase === "培育中止"
                ? "培育未成功，已保留研究成果。"
                : "";
        add(
          "p",
          (outcome ? outcome + "\n" : "") +
            job.role +
            " · " +
            duration(w, n, t) / 10 +
            " 秒 · 耗材 1" +
            (fee !== job.cost ? " · 已含增援 $15" : "") +
            (odds < 100 ? " · 成功率 " + odds + "%" : ""),
        );
        if(t==="發掘")action("化石探索地圖",()=>openDig(Math.max(0,sites.findIndex(r=>r.domain===model.domain))),true);
        action(
          t + " $" + fee,
          () => run(() => commission(w, n, t), "已委託" + job.role),
          true,
        );
        if(t==="培育"){
          if(w.vet?.clinic?.hatch){
            add("small","園內培育成功率 85%，含專員工資。到站才計時，完成時再耗診療站補給 1 份。中途可轉回入口。");
            add("small","復育專員 · "+(w.vet?.clinic?.hatch?.shift??"全天")+"。未到班會候班，可至營運 → 員工與後勤 → 員工班表改班。");
            action("園內培育 $"+fee,()=>run(()=>commission(w,n,t,false,true),"已受理園內培育"));
          }else add("small","可從動物 → 獸醫巡診 → 園區診療站加裝培育室。");
        }
        if (odds < 100)
          action("覆核 " + chance(t, true) + "% · 1 點 + $" + fee, () =>
            run(() => commission(w, n, t, true), "已委託覆核"),
          );
        if (c && extinct(n) && !["檢疫", "康復"].includes(t))
          action("封存結案", () => run(() => archiveCase(w), "已結案"));
      } else if (c?.phase === "可安置") {
        add(
          "p",
          c.sponsor !== undefined
            ? "聯合保育委託。交接後兩園各得 1 點。"
            : "已通過隔離觀察。請選封閉棲地，備妥食水與成年空間。也可交由合作單位接手，獲 2 點。",
        );
        if (c.sponsor === undefined && !escort) {
          action("轉入園區", ()=>place(), true);
          action("專員護送",()=>place(true));
          add("small","本次使用"+vehicle(n)+"，已含在委託費內。請將入口道路接到工作門。專員到門外交接 "+handover[vehicle(n)]/10+" 秒，再查核安置格。警報、斷路或棲地不合格會帶回幼體。");
        }
        const mode = canRelease(n) ? "放歸" : "保護區";
        if(!escort)action(mode === "放歸" ? "原棲地放歸" : "轉送保護區", () => {
          if (confirm("確認交由合作單位接手？完成後無法取回。"))
            run(() => reserve(w, mode), "已完成交接");
        });
        if (!escort && !s.monitor?.live)
          action(mode + "並追蹤 $60", () => {
            if (!confirm("確認交接並使用 1 份耗材啟動追蹤？交接後無法取回。"))
              return;
            const msg = reserve(w, mode, true);
            if (!msg) state.tracking = true;
            state.message = msg || "已交接並啟動追蹤";
            refresh();
          });
      } else add("p", "委託進行中。若已暫停，請按上方「繼續」。");
    }
    if (resident) {
      action("追蹤 " + resident.id, () => focus(resident.id));
      if (s)
        action(
          s.exhibition === n ? "停止解說" : "開設解說",
          () => run(() => exhibit(w, n), "已更新解說"),
          s.exhibition === n,
        );
    }
    if (s)
      add(
        "p",
        "完成解說 " +
          (record?.lessons ?? 0) +
          " 人次 · 入園 " +
          (record?.admitted ?? 0) +
          " · 交接 " +
          (record?.restored ?? 0) +
          (covered(w, n) ? "\n解說中。" : "\n尚未開設解說。") +
          "觀景臺見到解說物種才計入。每 5 次得 1 點，可替代偏好加星。",
      );
    add("small", page.era);
    add("p", page.description);
    const ref = add("a", "延伸閱讀 ↗  " + new URL(page.source).hostname);
    ref.href = page.source;
    ref.target = "_blank";
    ref.rel = "noopener noreferrer";
    add("small", "園內設定" + (extinct(n) ? " · 復育為虛構玩法" : ""));
    add(
      "p",
      notes[n].join("\n") +
        "\n每隻成年預留 " +
        target.area +
        " 格" +
        (target.social ? " · 建議同種同伴" : "") +
        " · 一般引進 $" +
        model.cost,
    );
  }
  const phase = c?.phase,
    studied = w.research?.completed.length;
  return () => {
    if (escort!==s?.escort || outbound!==(s?.escort?.job!=null) || s?.current !== c || c?.phase !== phase || studied !== w.research?.completed.length) {
      state.message = "";
      refresh();
      return;
    }
    const label = header();
    if (p.textContent !== label) p.textContent = label;
  };
}
