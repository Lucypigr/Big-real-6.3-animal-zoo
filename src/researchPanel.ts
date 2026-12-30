import { supplies, shipment } from "./institute.ts";
import { gate, type World } from "./world.ts";
import { supplied } from "./utilities.ts";
import {
  cancelStudy,
  enqueueStudy,
  editStudyQueue,
  nextStudy,
  delay,
  disciplines,
  discovered,
  equipment,
  evidence,
  install,
  launch,
  ready,
  researchTree,
  publication,
  studyTime,
  train,
  training,
  type Discipline,
} from "./research.ts";

type Action = (
  name: string,
  run: () => void,
  active?: boolean,
) => HTMLButtonElement;
const countText = (topic: Discipline, n: number) =>
  ({
    生態: "解說 " + n + " 人次",
    設施: "補給 " + n + " 趟",
    醫療: "診察 " + n + " 次",
    安全: "巡查 " + n + " 趟",
    環保: "水電費 $" + n,
    遺傳: "交接及入園 " + n + " 次",
  })[topic];
const originName = (id:number) => id === 0 ? "霧溪谷本園" : "分園 " + id;
export function researchStatus(w: World) {
  const c = w.research?.current;
  if (!c) {
    const q = w.research?.queue;
    if (!q) return "";
    const next = nextStudy(w);
    return "\n研究候補 " + q.length + " · " + (w.research?.holdQueue ? "暫停派案" :
      next ? "即將啟動" + next : q[0] + " · " + ready(w,q[0]));
  }
  return (
    "\n" +
    researchTree[c.topic].title +
    " · " +
    (delay(w) ||
      (c.second ? "複核" : "整理") +
        " " +
        Math.floor((100 * c.progress) / c.duration) +
        "%")
  );
}
export function researchPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
) {
  const section = p.parentElement!;
  p.setAttribute("aria-live", "polite");
  p.id = "fieldStation";
  let focus: Discipline | undefined = w.research?.current?.topic;
  let message = "",
    key = "",
    confirm = false;
  function show(next?: Discipline, feedback = "") {
    focus = next;
    message = feedback;
    key = "";
    confirm = false;
    update();
  }
  function update() {
    const r = w.research,
      s = w.institute!,
      c = r?.current;
    const selected = focus,
      completed = r?.completed.find((d) => d.topic === selected);
    const lines = [
      "園區研究樹 · " +
        (r?.completed.length ?? 0) +
        " / " +
        disciplines.length +
        " 項",
      "耗材 " + s.materials + " / 15　保育點 " + s.points + "　$" + w.cash,
    ];
    if (c)
      lines.push(
        researchStatus(w).trim() +
          " · 剩 " +
          ((c.duration - c.progress) / 10).toFixed(1) +
          " 秒",
      );
    if (r?.queue) {
      lines.push((r.holdQueue ? "暫停派案" : "自動派案") + " · " + r.queue.map(t=>{
        const source=r.queueSources?.[t];
        return source===undefined?t:t+"（"+originName(source)+"）";
      }).join(" → "));
      if (!c && !selected && !r.holdQueue) {
        const next = nextStudy(w);
        lines.push(next ? "下一項 · " + next : "等待條件 · " + r.queue[0] + " · " + ready(w,r.queue[0]));
      }
    }
    if (!supplied(w, gate)) lines.push("水電中斷 · 先檢修管網");
    if (message) lines.push(message);
    if (!r) {
      lines.push(
        "在入口研究站加裝分析室。啟用管網時用水和用電各增加 1。",
        "每項研究需要專長、營運紀錄、經費和 2 份耗材，與物種委託共用庫存。研究費含工資。",
      );
    } else if (selected) {
      const d = researchTree[selected],
        proof = evidence(w, selected);
      lines.push(selected + "　／　" + d.title, d.impact);
      const source =
        completed?.source ?? (c?.topic === selected ? c.source : r.queueSources?.[selected]);
      if (source !== undefined)
        lines.push(
          "合作來源 · " +
            originName(source) +
            " · 複核工時減半",
        );
      else if (
        !completed &&
        w.peers?.some((p) => publication(w, selected, p.district!.id))
      )
        lines.push(
          "聯營園有原始成果，可至多園區選擇合作園，再按「成果協作」。",
        );

      if (completed)
        lines.push(
          "已完成 · 園區時間 " + completed.at / 10 + " 秒起生效",
          "立案紀錄 · " +
            d.role +
            " · " +
            countText(selected, completed.sample) +
            " · 經費 $" +
            d.fund,
        );
      else if (c?.topic === selected) {
        if (confirm)
          lines.push("中止後不退經費、保育點與已用耗材，重開將重新計時。");
        else
          lines.push(
            d.role +
              " · " +
              countText(selected, c.sample) +
              " · " +
              (c.second ? "複核耗材已扣" : "進度達一半後再扣 1 份耗材") +
              " · 暫停可保留進度",
          );
      } else {
        lines.push(
          (d.needs.length ? "前置 · " + d.needs.join("、") : "起始研究") +
            "　" +
            d.role,
          source !== undefined ? "原研紀錄 · " + countText(selected, publication(w,selected,source)!.sample) :
          proof.count ? "✓ " + countText(selected, proof.count) : proof.source,
          "工時 " +
            studyTime(w, selected) / (source === undefined ? 10 : 20) +
            " 秒 · 耗材 1 + 1" +
            (d.points ? " · " + d.points + " 保育點" : ""),
          "候補不預扣，條件齊備時自動立案並扣款。複核需另 1 份耗材。",
          ...(ready(w, selected) === proof.source
            ? []
            : [ready(w, selected) || "研究條件已備妥"]),
        );
      }
    } else {
      lines.push(
        "生態 → 醫療 → 遺傳",
        "設施 → 安全、環保",
        "已取得專長 · " + (r.roles.join("、") || "尚無"),
        "先選研究主題，再培訓專員。勾選代表研究已應用。",
        "分析室空閒時依序啟動首個符合條件的候補。暫停派案不會中斷現有專案。",
      );
    }
    const content = lines.join("\n");
    if (p.textContent !== content) p.textContent = content;
    const mode = [
      !!r,
      c?.topic,
      c?.paused,
      confirm,
      selected,
      completed?.at,
      r?.roles.length,
      s.materials <= 10,
      r?.completed.length,
      r?.queue?.join("/"),
      r?.holdQueue,
    ].join();
    if (mode === key) return;
    key = mode;
    section.replaceChildren(p);
    section.scrollTop = 0;
    if (!r)
      action(
        "加裝分析室 $" + equipment,
        () => show(undefined, install(w) || "分析室啟用"),
        true,
      );
    else if (!selected) {
      if (r.queue) action(r.holdQueue ? "恢復派案" : "暫停派案", () => {
        if (r.holdQueue) delete r.holdQueue;
        else if (r.queue) r.holdQueue = true;
        show();
      });
      for (const topic of disciplines)
        action(
          (discovered(w, topic) ? "✓ " : "") +
            topic +
            " · " +
            researchTree[topic].title,
          () => show(topic),
          c?.topic === topic,
        );
    } else {
      const d = researchTree[selected];
      if (c?.topic === selected) {
        if (confirm) {
          action("確認中止", () =>
            show(selected, cancelStudy(w) || "已中止，可重新申請"),
          );
          action("保留專案", () => show(selected));
        } else {
          action(c.paused ? "繼續專案" : "暫停專案", () => {
            const job = w.research?.current;
            if (job && job.topic === selected) job.paused = !job.paused;
            show(selected);
          });
          action("中止專案", () => {
            confirm = true;
            update();
          });
        }
      } else if (!completed) {
        if (!r.roles.includes(d.role))
          action("培訓" + d.role + " $" + training, () =>
            show(selected, train(w, d.role) || "已取得專長"),
          );
        if (!c)
          action(
            "啟動研究 $" + d.fund,
            () =>
              show(
                selected,
                launch(w, selected) ? "未立案，請先完成研究條件" : "",
              ),
            true,
          );
        else action("查看進度", () => show(c.topic));
        if (r.queue?.includes(selected)) {
          if (r.queue[0] !== selected)
            action("優先處理", () => show(selected, editStudyQueue(w, selected, true)));
          action("取消候補", () => show(selected, editStudyQueue(w, selected) || "已移除，未扣款"));
        } else {
          action("候補 · 立案扣 $" + d.fund, () => show(selected, enqueueStudy(w, selected)));
          for (const peer of w.peers ?? []) {
            const id = peer.district!.id;
            if (publication(w,selected,id))
              action("合作候補 · "+originName(id)+" $"+d.fund,() =>
                show(selected,enqueueStudy(w,selected,id)||"已保留來源，立案才扣款"));
          }
        }
        for (const t of d.needs)
          if (!discovered(w, t)) action("前往" + t, () => show(t));
      }
      action("研究總覽", () => show());
    }
    if (s.materials <= 10)
      action("補充 5 份 $" + shipment, () =>
        show(selected, supplies(w) || "已補充耗材"),
      );
    action("返回研究站", back);
  }
  update();
  return update;
}
