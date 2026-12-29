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
  research?: boolean;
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
  place: () => void,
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
        (c.due ? " · " + Math.ceil((c.due - w.time) / 10) + " 秒" : "")
      : s?.last;
    return (
      (s
        ? "入口研究站   耗材 " + s.materials + "/15   保育點 " + s.points
        : "霧溪谷   /   自然研究所") +
      (s && !supplied(w, gate) ? "\n水電中斷 · 研究與解說暫停" : "") +
      researchStatus(w) +
      (status ? "\n" + status : "") +
      (state.message ? "\n" + state.message : "")
    );
  };
  p.id = "fieldStation";
  p.setAttribute("aria-live", "polite");
  p.textContent = header();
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
    for (const k of ["全錄", "園內", "現代", "史前"] as const)
      action(
        k,
        () => {
          state.filter = k;
          select();
        },
        state.filter === k,
      );
    for (const name of Object.keys(catalog) as Species[]) {
      const count = w.animals.filter((a) => a.species === name).length;
      if (
        (state.filter === "園內" && !count) ||
        (state.filter === "現代" && extinct(name)) ||
        (state.filter === "史前" && !extinct(name))
      )
        continue;
      const b = action(name, () => select(name));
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
        action(
          t + " $" + fee,
          () => run(() => commission(w, n, t), "已委託" + job.role),
          true,
        );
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
        if (c.sponsor === undefined) action("轉入園區", place, true);
        const mode = canRelease(n) ? "放歸" : "保護區";
        action(mode === "放歸" ? "原棲地放歸" : "轉送保護區", () => {
          if (confirm("確認交由合作單位接手？完成後無法取回。"))
            run(() => reserve(w, mode), "已完成交接");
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
    if (c?.phase !== phase || studied !== w.research?.completed.length) {
      state.message = "";
      refresh();
      return;
    }
    const label = header();
    if (p.textContent !== label) p.textContent = label;
  };
}
