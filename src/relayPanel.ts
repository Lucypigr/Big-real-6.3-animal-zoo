import {
  carried,
  cancelRelay,
  relayStart,
  localStore,
  label,
} from "./relay.ts";
import { orderLot, eta, lot, bulk } from "./depot.ts";
import type { World } from "./world.ts";
export function relayPanel(
  w: World,
  p: HTMLElement,
  action: (name: string, f: () => void) => HTMLButtonElement,
  back: () => void,
  changed: () => void,
  focus: (n: number) => void,
) {
  let from: number | undefined,
    to: number | undefined,
    message = "";
  const sites = w.land.flatMap((_, i) => (localStore(w, i) ? [i] : []));
  function dispatch(amount: 5 | 10) {
    if (from === undefined || to === undefined) return;
    message = relayStart(w, from, to, amount);
    if (!message) {
      changed();
      from = to = undefined;
    }
    refresh();
  }
  const aid = action("", () => {
    const d = w.depot;
    if (!d?.active) return;
    if (d.mutualAid) delete d.mutualAid;
    else d.mutualAid = true;
    message = d.mutualAid ? "自動支援已啟用" : "已停止新派工，在途繼續";
    changed();
    refresh();
  });
  const refill = action("入口補訂 " + lot + " 箱 · " + eta / 10 + " 秒", () => {
    if (!w.depot?.active || w.depot.stock || w.depot.order) return;
    message = orderLot(w);
    if (!message) changed();
    refresh();
  });
  const start = action("派員調撥五份", () => dispatch(5));
  const double = action("推車調撥十份", () => dispatch(10));
  const reset = action("重選站點", () => {
    from = to = undefined;
    message = "";
    refresh();
  });
  const cancel = action("取消調撥", () => {
    if (w.depot?.relay?.aid) {
      delete w.depot.mutualAid;
      message = "自動支援已關閉";
    }
    cancelRelay(w);
    changed();
    refresh();
  });
  const locate = action("查看補給員", () => {
    if (w.keeper) focus(w.keeper.p);
  });
  action("返回入口倉", back);
  const rows = sites.map((i) => ({
    i,
    b: action("", () => {
      if (from === undefined) from = i;
      else to = i;
      message = "";
      refresh();
    }),
  }));
  function refresh() {
    const d = w.depot,
      r = d?.relay;
    refill.hidden = !d?.active || !!d.stock || !!d.order;
    aid.hidden = !d?.active;
    const toggle = d?.mutualAid ? "關閉缺貨互助" : "啟用缺貨互助";
    if (aid.textContent !== toggle) aid.textContent = toggle;
    if (r) from = to = undefined;
    const info = (i: number) => label(w, i) + " · " + w.land[i].stock + " 份";
    const warning =
      d?.active && !d.stock
        ? "入口倉空 · " +
          (d.order
            ? "到貨倒數 " + Math.ceil(d.order.remaining / 10) + " 秒"
            : "互助只調現貨，補訂後卸貨每箱 $" + bulk) +
          "\n"
        : "";
    const text =
      "站間調撥 · 已完成 " +
      (d?.moved ?? 0) +
      " 趟\n" +
      warning +
      (!d?.active
        ? "請先啟用入口倉"
        : r
          ? (r.aid ? "自動支援 · " : "") +
            info(r.from) +
            " → " +
            info(r.to) +
            "\n" +
            (w.keeper?.cart ? "推車" : "徒步") +
            r.phase +
            " · 攜帶 " +
            carried(r) +
            " / " +
            (r.amount ?? 5) +
            " 份"
          : "食臺或茶屋同類互調，使用已購庫存。調出站至少八份，接收站最多十份。" +
            (w.keeper?.cart
              ? "推車可調十份，調出站需至少十三份。"
              : "徒步調五份。可從補給排程租車，增加十份選項。") +
            "\n" +
            (from === undefined
              ? "選調出站"
              : info(from) +
                " → " +
                (to === undefined ? "選接收站" : info(to)))) +
      "\n" +
      (w.keeper?.status ?? "尚未聘請補給員") +
      (d?.active && !r
        ? "\n缺貨互助 · 倉空或貨款不足時，工作區內同類站從至少 16 份調 5 份給剩 0–2 份的站。手動排程優先。"
        : "") +
      (message ? "\n" + message : "");
    if (p.textContent !== text) p.textContent = text;
    start.hidden = !!r || to === undefined;
    double.hidden = start.hidden || !w.keeper?.cart;
    double.disabled = from === undefined || w.land[from].stock < 13;
    reset.hidden = !!r || from === undefined;
    cancel.hidden = !r || r.phase === "退回";
    cancel.textContent = r?.phase === "送達" ? "退回原站" : "取消調撥";
    locate.hidden = !w.keeper;
    for (const { i, b } of rows) {
      b.hidden =
        !d?.active ||
        !!r ||
        to !== undefined ||
        from === i ||
        (from !== undefined && w.land[from].type !== w.land[i].type);
      if (!b.hidden) {
        const name = info(i);
        if (b.textContent !== name) b.textContent = name;
        b.disabled =
          from === undefined ? w.land[i].stock < 8 : w.land[i].stock > 10;
      }
    }
  }
  refresh();
  return refresh;
}
