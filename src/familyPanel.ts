import {hasScutes,scuteCue} from "./scuteAge.ts";
import { pondFish, freshwaterAge } from "./freshwaterAge.ts";
import { isBenthos } from "./catsharks.ts";
import { marineAge, reefAge } from "./marineAge.ts";
import { nursingPanel } from "./nursingPanel.ts";
import {isCeratopsian} from "./ceratopsians.ts";
import {isDromaeosaur} from "./dromaeosaurs.ts";
import { crocodilian } from "./fauna.ts";
import { isCetacean } from "./cetaceans.ts";
import { recognitionTicks } from "./encounters.ts";
import { mammalCare, nursingStatus } from "./nursing.ts";
import { populationPanel } from "./populationPanel.ts";
import {comfortRemaining} from "./rounds.ts";
import {isSauropod} from "./sauropods.ts";
import { pedigree } from "./lifetime.ts";
import { stature, statureRange, profile, describeTraits, midpoint, broodTime, appetite, climateLoad, illnessCost } from "./traits.ts";
import { isPterosaur } from "./pterosaurs.ts";
import { isAirBreather } from "./ichthyosaurs.ts";
import { isPrimate } from "./primates.ts";
import { isDenMammal } from "./foxes.ts";
import { isGrazer } from "./equids.ts";
import { signals } from "./nuptial.ts";
import { isSalmonid } from "./school.ts";
import { catalog, toolCost, pondAccess } from "./world.ts";
import { describe } from "./journal.ts";
import { shelfLife } from "./sharing.ts";
import { pigmentLabel } from "./pigment.ts";
import {
  begin,
  courtshipTicks,
  familyPolicy,
  founderBalance,
  energyCost,
  tendsYoung,
  familyContact,
  familySpace,
  recentFamily,
  related,
  cancel,
  condition,
  incubation,
  mother,
  sex,
  vigor,
} from "./family.ts";
import { ageReport, seniorAt, growth } from "./growth.ts";
import type { World } from "./world.ts";
type Animal = World["animals"][number];
type Button = (label: string, click: () => void) => HTMLButtonElement;
const title = (a: Animal) => a.species + " " + a.id + " · " + sex(a);
export function familyPanel(
  w: World,
  a: Animal | undefined,
  section: HTMLElement,
  p: HTMLElement,
  action: Button,
  select: (a: Animal | undefined) => void,
  back: () => void,
  follow: (peer?: number, subject?: number) => void,
  memorial: (id?:number)=>void,
  extend: () => void,
  preview: (first:number,second:number)=>void,
  visit: (a: Animal) => void,
) {
  p.id = "family";
  const count = w.animals.length;
  const refresh = () => {
    if (count !== w.animals.length) select(a);
  };
  if (!a) {
    p.textContent =
      "繁育與家譜 · " +
      w.animals.length +
      " 隻\n" +
      (count
        ? "選擇成年雌雄，確認空間與照護。每次計畫只培育一隻。"
        : "請先從照護引進同種雌雄。");
    action("返回營運", back);
    let manage: (() => void) | undefined;
    action("族群上限",()=>{manage=populationPanel(w,section,p,action,()=>select(undefined));});
    if (w.nursing || w.animals.some(x=>mammalCare(x.species))) {
      action("母幼巡查", () => {
        manage=nursingPanel(w,section,p,action,()=>select(undefined),select,visit,(child,dam)=>follow(dam,child));
      });
      action(w.nursing ? "停用母乳照護" : "啟用母乳照護", () => {
        if(w.nursing) delete w.nursing;
        else w.nursing=true;
        select(undefined);
      });
      p.textContent += "\n母乳照護 · " + (w.nursing ? "已開啟" : "未開啟") +
        "。母獸進食後與需要補充的幼體接觸滿 1 秒，可分給幼體 15 點營養，每餐一次。請備足食物。";
    }
    action("生命紀念簿",()=>memorial());
    for (const x of w.animals) {
      const d = mother(w, x);
      const label = d
        ? d.brood!.laid === undefined
          ? "配對中"
          : isDenMammal(x.species) || (isGrazer(x.species) && !isSauropod(x.species)) || isAirBreather(x.species)
            ? "妊娠中"
            : "孵育中"
        : growth(x, w.time).stage;
      action(title(x) + " · " + label, () => select(x)).className = "deck";
    }
    const snapshot = w.animals
      .map((x) => [growth(x, w.time).stage, x.brood?.laid].join())
      .join();
    return () => {
      if (manage) return manage();
      if (
        count !== w.animals.length ||
        snapshot !==
          w.animals
            .map((x) => [growth(x, w.time).stage, x.brood?.laid].join())
            .join()
      )
        select(undefined);
    };
  }
  const gestation =
    isDenMammal(a.species) || (isGrazer(a.species) && !isSauropod(a.species)) || isAirBreather(a.species);
  const term = gestation ? "妊娠" : "孵育";
  const dam = mother(w, a);
  const summary = document.createElement("p");
  summary.id = "brood";
  const lookup = (id: number) => w.animals.find((x) => x.id === id)!;
  const children = pedigree(w).filter(
    (x) => x.parents?.dam === a.id || x.parents?.sire === a.id,
  );
  action("家譜清單", () => select(undefined));
  action("追蹤個體", () => follow());
  action("個體巡診與高齡照護", () => visit(a));
  if (dam?.brood) {
    const peer = dam === a ? dam.brood.sire : dam.id;
    action("觀察配對雙方", () => follow(peer));
  }
  section.append(summary);
  const bar = document.createElement("progress");
  bar.setAttribute("aria-label", term + "進度");
  bar.max = dam ? broodTime(incubation[a.species], dam, lookup(dam.brood!.sire)) : incubation[a.species];
  bar.hidden = true;
  section.append(bar);
  const pond = catalog[a.species].domain === "水生"
    ? action("試算擴池", extend)
    : undefined;
  const forecasts = new Map<Animal, HTMLButtonElement>();
  const buttons = new Map<Animal, HTMLButtonElement>();
  let stop: HTMLButtonElement | undefined;
  if (dam) {
    stop = action("取消配對", () => {
      if (cancel(w, dam.id)) select(a);
    });
  } else {
    for (const mate of w.animals) {
      if (mate === a || mate.species !== a.species || sex(mate) === sex(a))
        continue;
      const button = action("與 " + sex(mate) + " " + mate.id + " 配對", () => {
        const err = begin(w, a.id, mate.id);
        if (err) summary.textContent = err;
        else select(a);
      });
      buttons.set(mate, button);
      if (!related(w,a,mate))
        forecasts.set(mate, action("與 " + sex(mate) + " " + mate.id + " 試算至成年",()=>preview(a.id,mate.id)));
    }
  }
  const genetics = document.createElement("p");
  genetics.className = "key";
  genetics.id = "genetics";
  genetics.hidden = true;
  const details = action("選育分析", () => {
    genetics.hidden = !genetics.hidden;
    details.textContent = genetics.hidden ? "選育分析" : "收起分析";
  });
  const eligible = [...buttons.keys()].filter((mate) => !related(w, a, mate));
  const percent = (value: number) => (value * 100).toFixed(1) + "%";
  const lines = [
    (a.parents?.traits ? "遺傳表現" : "傳代估值 · 自身維持原需求") + "（0–100）",
    describeTraits(profile(a)),
    "同齡相對體長 " + percent(stature(a.parents?.traits?.mass)) + "（物種標準為 100%）",
    "體重影響體長與成年食量，生育影響繁育期，抗病減輕患病損失，適應降低冷熱負擔。",
    "成年食量 " + percent(appetite(a)) + " · 病中損失 " + percent(illnessCost(a)) +
      " · 冷熱額外消耗 " + percent(climateLoad(a)),
  ];
  if (eligible.length) {
    lines.push("非血親子代中值，出生時各項可變動 ±6。配對須成年並通過照護檢查。");
    for (const mate of eligible) {
      lines.push(
        "與 " + sex(mate) + " " + mate.id + " · " + term + " " +
          broodTime(incubation[a.species], a, mate) + " 秒",
        describeTraits(midpoint(a, mate)),
        "子代相對體長 " + statureRange(a, mate).map(percent).join("–"),
      );
    }
  } else if (buttons.size) lines.push("排除血親後無其他對象，可引進不同血系。");
  genetics.textContent = lines.join("\n");
  section.append(genetics);
  if (a.parents) {
    const { sire, dam } = a.parents;
    if (lookup(dam)) action("與母同框", () => follow(dam));
    if (lookup(sire)) action("與父同框", () => follow(sire));
    for(const [name,id] of [["母系 ",dam],["父系 ",sire]] as const)
      if(lookup(id)) action(name+id,()=>select(lookup(id)));
      else action(name+id+" · 紀念",()=>memorial(id));
  }
  for (const child of children)
    if(lookup(child.id)) action("子代 " + child.id + " · " + sex(child), () => select(child));
    else action("子代 "+child.id+" · 紀念",()=>memorial(child.id));
  const last =
    tendsYoung(a) && (a.parents || children.length)
      ? action("最近親子互動", () => {
          const visit = recentFamily(a, w.animals);
          if (visit) follow(visit.peer);
        })
      : undefined;
  if (last) last.className = "deck";
  const milk = mammalCare(a.species);
  const shared = () =>
    a.journal
      ?.slice()
      .reverse()
      .find((e) => e.kind === "分食給" || e.kind === "取用留食" || e.kind === "哺乳給" || e.kind === "接受哺乳");
  const meal =
    last && (milk || catalog[a.species].domain === "飛行")
      ? action("近期分食", () => {
          const record = shared();
          if (record && lookup(record.value)) follow(record.value);
        })
      : undefined;
  if (meal) meal.className = "deck";
  const help = document.createElement("p");
  help.className = "key";
  help.textContent =
    (tendsYoung(a)
      ? gestation || crocodilian(a.species)
        ? isCetacean(a.species) ? "幼豚由母豚照看。母幼須停游並留足換氣時間才可哺乳。常排隊時可在另一側增設食臺。" : "幼年由母親照看。"
        : isPterosaur(a.species)
          ? "雙親可在食臺為幼翼龍留魚，屬遊戲推測。"
          : "雙親可在食臺為幼鳥留魚，缺糧時同伴可取用。"
      : "") +
    (gestation ? "互動滿 1 秒後進入妊娠期，" : "互動滿 1 秒後產卵，孵育期間") +
    "需保持健康、供食與空間。幼體可自行取食。性別、活力和時間均為遊戲設定。";
  section.append(help);
  const balance = founderBalance(w, a.species);
  const subject = a;
  if (seniorAt(a) === Infinity)
    action("從今天追蹤成年期", () => {
      a.adultSince = w.time;
      select(a);
    });
  if (!dam)
    action(a.contraception ? "解除個體節育" : "啟用個體節育", () => {
      familyPolicy(w, a);
      select(a);
    });
  const label = pigmentLabel(w, a);
  const ageCue = hasScutes(a.species) ? scuteCue(a.species)
    : pondFish(a.species) ? freshwaterAge(a.species).cue
    : isBenthos(a.species) ? reefAge(a.species).cue
    : isAirBreather(a.species) ? marineAge(a.species).cue
    : isCeratopsian(a.species) ? "頸盾外緣浮現淺色斑帶（推想）"
    : isDromaeosaur(a.species) ? "後頸羽尖轉淡（推想）"
    : isPterosaur(a.species) ? "後頸出現淡色斑紋（推想）"
    : a.species === "黑鳶" ? "頭頂與後頸泛淺金"
    : a.species === "白腹海鵰" ? "後頸轉為暖灰色"
    : a.species === "哈斯特鷹" ? "冠羽出現淺色羽紋（推想）"
    : isPrimate(a.species) ? "頰毛與眉冠轉銀"
    : a.species === "亞洲象" ? "耳緣與長鼻浮現淡粉斑"
    : a.species === "非洲草原象" ? "耳緣與長鼻轉淺灰"
    : a.species === "長毛象" ? "頭頂長毛泛霜（推想）" : "";
  function update() {
    if (count !== w.animals.length) return refresh();
    p.textContent =
      title(subject) +
      " · " +
      growth(subject, w.time).stage +
      (subject.contraception ? " · 已節育" : "") +
      "\n" +
      (comfortRemaining(w,subject.id)>0 ? "高齡照護生效 · 額外耗能 5% · 剩 "+Math.ceil(comfortRemaining(w,subject.id)/10)+" 秒" : ageReport(subject, w.time)) +
      "\n" +
      (subject.parents
        ? (gestation ? "園內出生" : "園內孵化") +
          " · 活力 " +
          vigor(subject) +
          " · 行動耗能 " +
          (100 * energyCost(subject, w.time,w)).toFixed(1) +
          "%"
        : "引進個體 · 遺傳活力 " + vigor(subject)) +
      "\n體色 " +
      label +
      " · 子代 " +
      children.length +
      " 隻" +
      (ageCue && w.time >= seniorAt(subject) ? "\n老年外觀（遊戲設定）· " + ageCue : "");
    if (last) {
      const visit = recentFamily(subject, w.animals);
      last.hidden = !visit;
      if (visit) {
        const seconds = Math.floor((w.time - visit.at) / 10);
        const when =
          seconds < 60 ? seconds + " 秒前" : Math.floor(seconds / 60) + " 分前";
        const text =
          "近期親子互動 · " +
          when +
          "\n" +
          visit.kind +
          " " +
          visit.peer +
          " · 即時同框";
        if (last.textContent !== text) last.textContent = text;
      }
    }
    if (meal) {
      if (milk && w.nursing) {
        const young = children.find(c=>c.parents?.dam===subject.id && lookup(c.id) && growth(c,w.time).stage==="幼年");
        if (young) p.textContent += "\n幼體 #"+young.id+" · "+nursingStatus(w,subject,lookup(young.id));
      }
      const pending = !milk && w.land.find(
        (c) => c.share?.child === subject.id || c.share?.parent === subject.id,
      )?.share;
      if (pending)
        p.textContent +=
          "\n親鳥 " +
          pending.parent +
          " 為幼鳥 " +
          pending.child +
          " 留魚 · 剩 " +
          Math.ceil((shelfLife - w.time + pending.at) / 10) +
          " 秒";
      const e = shared();
      meal.hidden = !e;
      if (e) {
        const text =
          (milk ? "近期哺乳 · " : "近期分食 · ") +
          Math.floor((w.time - e.at) / 10) +
          " 秒前\n" +
          describe(e) + (lookup(e.value) ? " · 即時同框" : " · 已離世");
        meal.disabled = !lookup(e.value);
        if (meal.textContent !== text) meal.textContent = text;
      }
    }
    if (subject.contact) {
      const peer = lookup(subject.contact.peer);
      const kind = familyContact(subject, peer, w.time);
      if (kind) p.textContent += "\n" + kind + " " + peer.id;
    }
    const space = familySpace(w, subject);
    if (pond) {
      pond.hidden = !space.gap;
      const label = "試算擴池 " + space.gap + " 格 · $" + space.gap * toolCost("池塘");
      if (pond.textContent !== label) pond.textContent = label;
    }
    const habitat =
      catalog[subject.species].domain === "水生" ? "水域" : "活動區";
    const forecast =
      (space.booked ? "計畫預留" : "新增幼體預估") +
      " · " +
      habitat +
      " " +
      space.space +
      " 格，含幼體成年需 " +
      space.demand +
      " 格";
    if (dam?.brood) {
      const plan = dam.brood,
        sire = lookup(plan.sire),
        laid = plan.laid !== undefined;
      const reason = condition(w, dam, sire);
      bar.hidden = !laid;
      bar.value = plan.elapsed;
      stop!.hidden = laid;
      summary.textContent =
        "雌 " +
        dam.id +
        " × 雄 " +
        sire.id +
        "\n" +
        (reason
          ? "暫緩 · " + reason
          : !laid
            ? "配對中 · 等待雙方實際靠近互動"
            : plan.elapsed === bar.max
              ? "請留出未占用的幼體落腳處"
              : term + "中 · 尚餘 " + (bar.max - plan.elapsed) + " 秒（1×）");
      if (!laid)
        summary.textContent +=
          "\n雌 " + dam.action + " · 雄 " + sire.action +
          "\n連續接觸 " + (courtshipTicks(w, dam) / 10).toFixed(1) +
          " / " + recognitionTicks / 10 + " 秒 · 已等 " +
          Math.floor((w.time - plan.started) / 10) + " 秒（1×）";
      if (!laid && dam.species === "鏈紋貓鯊" && w.time - plan.started >= 600 && pondAccess(w, dam.p).stations.size < 3)
        summary.textContent += "\n若頻繁排隊打斷配對，可在另一側同高池岸增設食臺，並保留補給通路。";
      if (isSalmonid(dam.species))
        summary.textContent += "\n繁殖色 · " + signals[dam.species];
    } else {
      const reasons = [];
      for (const [mate, button] of buttons) {
        const err = mother(w, mate) ? "已有配對" : condition(w, subject, mate);
        button.disabled = !!err;
        const previewButton=forecasts.get(mate);
        if(previewButton)previewButton.hidden=!!err;
        if (err) reasons.push(sex(mate) + " " + mate.id + " · " + err);
      }
      summary.textContent = growth(subject, w.time).remaining
        ? "尚未成年，請維持食物與空間。"
        : !buttons.size
          ? "請從照護引進同種" +
            (sex(subject) === "雄" ? "雌" : "雄") +
            "性個體"
          : reasons.join("\n") ||
            "可安排配對 · " + term + "時間見選育分析（1×）";
    }
    summary.textContent +=
      "\n" +
      forecast +
      "\n同種創始個體 " +
      balance.founders +
      " 隻 · 等效 " +
      balance.effective.toFixed(2) +
      " 隻 · 最高血緣占比 " +
      (balance.largest * 100).toFixed(1) +
      "%\n按家譜各承雙親一半估算。引進無親緣個體可增加血系。";
  }
  update();
  return update;
}
