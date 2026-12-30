import { x as gridX, z as gridZ } from "./board.ts";
import {deliveryPrice} from "./depot.ts";
import {
  damage,
  goods,
  prices,
  issue,
  receipts,
  toggleClerk,
  repairGift,
  changeProduct,
} from "./gift.ts";
import { dispatch, label, outsource } from "./personnel.ts";
import { N, gate, edit, route, supply, toolCost, type World } from "./world.ts";
type Action = (
  name: string,
  fn: () => void,
  active?: boolean,
) => HTMLButtonElement;
export function giftPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  build: (i: number) => string,
  visit: (i: number, front: boolean) => void,
) {
  const section = p.parentElement!;
  let refresh = () => {},
    message = "";
  function show(text: () => string) {
    section.replaceChildren(p);
    section.scrollTop = 0;
    refresh = () => {
      const info = (message ? message + "\n" : "") + text();
      if (p.textContent !== info) p.textContent = info;
    };
    refresh();
  }
  function home() {
    message = "";
    show(() => {
      const r = w.retail;
      return [
        "森谷禮舖　／　現金 $" + w.cash,
        r
          ? "明信片 " +
            r.cards +
            " · 木雕 " +
            r.carvings +
            " · 禮品收入 $" +
            r.income +
            "\n櫃員薪資 $" +
            r.wages +
            " · 招募 $" +
            r.hires * 55 +
            " · 改道 " +
            r.redirects +
            " 人"
          : "請從「建造」選取禮品店，或使用下方快速興建。",
        "遊客觀賞動物後會按剩餘預算選購。木雕吸引見到喜愛物種、聽過解說或家庭出遊的顧客。每人限購一件。",
      ].join("\n");
    });
    for (const i of w.retail?.sites ?? [])
      action(label(w, i), () => {
        message = "";
        shop(i);
      });
    for (const i of [gate + 2 * N - 1, gate + 2 * N + 1, gate - 1, gate + 1]) {
      if (w.land[i].type !== "草地" || !route(w, i, false, (n) => n === gate))
        continue;
      action(
        "興建禮品店 (" +
          (gridX(i) + 1) +
          "," +
          (1 + gridZ(i)) +
          ") $" +
          toolCost("禮品店"),
        () => {
          message = build(i);
          if (message) return refresh();
          message = "落成 · 包含 10 份貨品，請先招募櫃員";
          shop(i);
        },
      );
    }
    action("返回營運", back);
  }
  function shop(i: number) {
    const c = w.land[i],
      g = c.gift!;
    const post = (err: string, ok: string) => {
      message = err || ok;
      shop(i);
    };
    show(() =>
      [
        label(w, i) +
          "　" +
          (!route(w, i, false, (n) => n === gate)
            ? "步道未通"
            : issue(w, i) || "營業中") +
          " · $" +
          w.cash,
        g.product + " $" + prices[g.product] + " · 庫存 " + c.stock + "/20",
        "排隊 " +
          c.queue.length +
          "/3（含服務） · 結帳 " +
          c.service / 10 +
          "/2.6 秒",
        "明信片 " +
          g.cards +
          " · 木雕 " +
          g.carvings +
          " · 店收 $" +
          receipts(g),
        "櫃員" +
          (g.open ? "上班" : g.hired ? "停班" : "待聘") +
          " · 上班每 10 秒 $8\n耗損 " +
          damage(w, i) +
          "/12 · 滿額停業，" +
          (w.personnel ? "可派維護員" : "請外包檢修") +
          "。切換品項沿用庫存，請先休店清客。",
      ].join("\n"),
    );
    action(!g.hired ? "招募櫃員 $55" : g.open ? "休店停薪" : "開店上班", () =>
      post(toggleClerk(w, i), g.open ? "已開店" : "已休店"),
    );
    action("近看門面", () => visit(i, true));
    action("查看櫃檯", () => visit(i, false));
    for (const n of goods)
      action(
        n + " $" + prices[n],
        () => post(changeProduct(w, i, n), "已選 " + n),
        g.product === n,
      );
    action("補貨 10 份 $" + toolCost("補料"), () =>
      post(edit(w, i, "補料"), "完成補貨"),
    );
    if (w.staff)
      action("派員送貨", () => post(supply(w, i), "已排程，送達扣 $"+deliveryPrice(w)));
    if (w.personnel)
      action("派員檢修", () => post(dispatch(w, i), "已加入維護工單"));
    action("外包檢修 $40", () =>
      post(w.personnel ? outsource(w, i) : repairGift(w, i), "已檢修"),
    );
    action("禮品店清單", home);
    action("返回營運", back);
  }
  home();
  return () => refresh();
}
