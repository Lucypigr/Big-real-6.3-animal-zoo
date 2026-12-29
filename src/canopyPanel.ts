import { treetopPanel } from "./treetopPanel.ts";
import { linked } from "./treetop.ts";
import { decks, planDeck } from "./canopyDeck.ts";
import {
  canopyLife,
  canopyPrices,
  changeCanopy,
  remaining,
  type CanopyWork,
} from "./climbingFrame.ts";
import type { World } from "./world.ts";
import type { enrichmentPanel } from "./enrichmentPanel.ts";
import { location } from "./plots.ts";

export function canopyPanel(
  w: World,
  info: HTMLElement,
  btn: Parameters<typeof enrichmentPanel>[2],
  pick: Parameters<typeof enrichmentPanel>[3],
  commit: Parameters<typeof enrichmentPanel>[4],
  look: (p: number) => void,
  back: () => void,
) {
  const panel = info.parentElement!;
  function reset() {
    info.removeAttribute("role");
    panel.replaceChildren(info);
    panel.scrollTop = 0;
  }
  function select() {
    pick("點選空草地搭建攀爬架", (p) => quote(p, "搭建"));
  }
  function quote(p: number, op: CanopyWork) {
    reset();
    const next = structuredClone(w),
      error = changeCanopy(next, p, op);
    info.textContent =
      location(p) +
      " · " +
      op +
      "攀爬架 $" +
      canopyPrices[op] +
      "\n" +
      (error || "餘額 $" + next.cash + " · 暫停中可從建造撤銷");
    if (error) info.setAttribute("role", "alert");
    else btn("確認" + op + "攀爬架", () => commit(next, p), true);
    if (op === "搭建") btn("重新選址", select);
    btn("返回攀爬架", list);
  }
  function propose(p: number) {
    reset();
    const offer = planDeck(w, p);
    if (offer.next) {
      const { next, deck, path, cost } = offer;
      info.textContent =
        "樹架 " +
        location(p) +
        " · 觀景線 $" +
        cost +
        "\n" +
        location(deck!) +
        " 圍欄改建觀景臺，保留圈舍邊界。" +
        (path!.length
          ? "新步道 " + path!.map(location).join(" → ")
          : "接既有步道") +
        "。餘額 $" +
        next.cash +
        "。視線通過不保證入場與消費。";
      btn("確認觀景線", () => commit(next, deck!), true);
    } else {
      info.textContent = offer.error;
      info.setAttribute("role", "alert");
    }
    btn("返回攀爬架", list);
  }
  function list() {
    reset();
    info.textContent =
      "樹棲攀爬架 · 草地搭建，平台高 2.4 公尺。請在樹棲動物可達的棲地預留空間。每次落地消耗 1 點耐久，歸零後須維護。攀爬期間無法停用或施工。";
    btn("搭建攀爬架 $" + canopyPrices.搭建, select);
    btn("樹冠棧道", () => treetopPanel(w, info, btn, commit, look, list));
    btn("返回建造", back);
    for (const [key, s] of Object.entries(w.canopy?.sites ?? {})) {
      const p = Number(key),
        a = w.animals.find(
          (a) => a.climb?.site === p || a.climb?.cross?.to === p,
        );
      const summary = document.createElement("p");
      summary.textContent =
        location(p) +
        " · " +
        (a
          ? a.species + " #" + a.id + " " + a.action
          : !remaining(s)
            ? "待修"
            : s.open
              ? "開放"
              : "已停用") +
        " · 耐久 " +
        remaining(s) +
        "/" +
        canopyLife +
        " · 使用 " +
        s.uses +
        " 次";
      const visible = decks(w, p);
      summary.textContent += visible.length
        ? " · 觀景臺 " + visible.map(location).join("、")
        : " · 無觀景視線";
      panel.append(summary);
      if (!visible.length) btn("預覽觀景線 " + location(p), () => propose(p));
      btn("觀察 " + location(p), () => look(p));
      const toggle = s.open ? "停用" : "啟用";
      btn(toggle, () => quote(p, toggle)).disabled =
        !!a || (!s.open && !remaining(s));
      btn("維護 $" + canopyPrices.維護, () => quote(p, "維護")).disabled =
        !!a || s.serviced === s.uses;
      btn("拆除 $" + canopyPrices.拆除, () => quote(p, "拆除")).disabled =
        !!a || linked(w, p);
      if (linked(w, p)) summary.textContent += " · 拆架前請先拆除棧道";
    }
  }
  list();
}
