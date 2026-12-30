import { toggleToyRepair, toyRepairStatus } from "./personnel.ts";
import {
  baskIssue,
  install,
  playAction,
  priceOf,
  remaining,
  toys,
  type Work,
  type Toy,
} from "./enrichment.ts";
import { location } from "./plots.ts";
import type { World } from "./world.ts";
type Button = (
  label: string,
  fn: () => void,
  active?: boolean,
) => HTMLButtonElement;
export function enrichmentPanel(
  w: World,
  info: HTMLElement,
  btn: Button,
  pick: (s: string, fn: (p: number) => void) => void,
  commit: (next: World, p: number, setting?: boolean) => void,
  look: (p: number) => void,
  back: () => void,
) {
  const panel = info.parentElement!;
  function reset() {
    info.removeAttribute("role");
    panel.replaceChildren(info);
    panel.scrollTop = 0;
  }
  function quote(p: number, op: Work) {
    reset();
    const next = structuredClone(w);
    const error = install(next, p, op);
    info.textContent =
      location(p) +
      " · " +
      op +
      " $" +
      priceOf(op) +
      "\n" +
      (error || "餘額 $" + next.cash + " · 暫停中可從建造撤銷");
    if (error) info.setAttribute("role", "alert");
    else btn("確認" + op, () => commit(next, p), true);
    if (Object.hasOwn(toys, op)) btn("重新選址", () => place(op));
    btn("返回富化", list);
  }
  function place(op: Work) {
    pick(op + " · 點選" + toys[op as Toy].terrain, (p) => quote(p, op));
  }
  function list() {
    reset();
    info.removeAttribute("role");
    info.textContent =
      "棲地富化 · 暫停中\n每處同時供一隻使用。動物吃飽喝足才探索，使用後回復 12、6、4 體力。連用三次後，需換種類或等待 90 秒（1×）恢復興趣。";
    for (const op of Object.keys(toys) as Toy[])
      btn(op + " $" + priceOf(op), () => place(op));
    const help = document.createElement("p");
    help.textContent =
      "嗅聞盤與滾筒放在草地，浮環放在池塘。鱷類與淡水龜在緊鄰同高池塘的草地石灘曬背，需晴朗白晝 12–32°C。每使用一次消耗一點耐久，歸零後需維護。";
    panel.append(help);
    btn("返回照護", back);
    for (const [key, s] of Object.entries(w.enrichment ?? {})) {
      const p = Number(key),
        user = w.animals.find((a) => a.p === p && playAction(s, a));
      const title = document.createElement("p");
      title.textContent =
        location(p) +
        " · " +
        s.kind +
        " · " +
        (user
          ? user.species + " " + user.id + " " + user.action
          : remaining(s)
            ? (s.kind === "曬背石灘" && baskIssue(w,p)) || "可用"
            : "停用待修") +
        "\n耐久 " +
        remaining(s) +
        "/" +
        toys[s.kind].capacity +
        " · 累計使用 " +
        s.uses +
        " 次" +
        (s.autoRepair ? "\n自動檢修 · " + toyRepairStatus(w,p) : "");

      title.dataset.toySite = String(p);
      panel.append(title);
      btn("觀察 " + location(p), () => look(p));
      if (w.personnel) {
        btn(s.autoRepair ? "取消自動檢修" : "自動檢修 · 每次 1 零件", () => {
          const next = structuredClone(w);
          const error = toggleToyRepair(next,p);
          if (error) {
            title.setAttribute("role", "alert");
            if (!title.textContent?.includes(error)) title.textContent += "\n" + error;
            title.scrollIntoView({ block: "start" });
          } else {
            commit(next,p,true);
            panel.querySelector('[data-toy-site="' + p + '"]')?.scrollIntoView({ block: "start" });
          }
        });
      } else title.textContent += "\n營運 → 員工與後勤 → 員工管理招募維護員後可自動檢修";
      btn("維護 $25", () => quote(p, "維護")).disabled = s.uses === s.serviced;
      btn("拆卸 $10", () => quote(p, "拆卸"));
    }
  }
  list();
}
