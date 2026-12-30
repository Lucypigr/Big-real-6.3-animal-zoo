import {
  carried,
  cancelRelay,
  relayStart,
  localStore,
  label,
} from "./relay.ts";
import {
  orderLot,
  eta,
  lot,
  bulk,
  toggleBranch,
  branchStock,
  branchCost,
  branchCapacity,
} from "./depot.ts";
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
  let mode: "站間" | "管理" | "入倉" | "出倉" = "站間";
  const modes = (["站間", "管理", "入倉", "出倉"] as const).map((value, i) => ({
    value,
    button: action(["站間互調", "管理分倉", "送入分倉", "分倉出貨"][i], () => {
      mode = value;
      from = to = undefined;
      message = "";
      refresh();
    }),
  }));
  function dispatch(amount: 5 | 10) {
    if (from === undefined || to === undefined) return;
    message = relayStart(
      w,
      from,
      to,
      amount,
      mode === "入倉" || mode === "出倉" ? mode : undefined,
    );
    if (!message) {
      changed();
      from = to = undefined;
    }
    refresh();
    if (p.parentElement) p.parentElement.scrollTop = 0;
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
      if (mode === "管理") {
        message = toggleBranch(w, i);
        if (!message) {
          changed();
          message =
            label(w, i) + (w.depot?.branches?.[i] ? " 分倉已建" : " 分倉已撤");
        }
        refresh();
        if (p.parentElement) p.parentElement.scrollTop = 0;
        return;
      }
      if (from === undefined) from = i;
      else to = i;
      message = "";
      refresh();
    }),
  }));
  function refresh() {
    const d = w.depot,
      r = d?.relay;
    for (const { value, button } of modes) {
      button.hidden =
        !d?.active ||
        !!r ||
        ((value === "入倉" || value === "出倉") && !d.branches);
      button.disabled = value === mode;
    }
    refill.hidden = !d?.active || !!d.stock || !!d.order;
    aid.hidden = !d?.active;
    const toggle = d?.mutualAid ? "關閉缺貨互助" : "啟用缺貨互助";
    if (aid.textContent !== toggle) aid.textContent = toggle;
    if (r) from = to = undefined;
    const info = (i: number) => label(w, i) + " · " + w.land[i].stock + " 份";
    const bin = (i: number) =>
      label(w, i) +
      " 分倉 · " +
      branchStock(w, i) +
      " / " +
      branchCapacity +
      " 份";
    const source = mode === "出倉" ? bin : info;
    const dest = mode === "入倉" ? bin : info;
    const warning =
      d?.active && !d.stock
        ? "入口倉空 · " +
          (d.order
            ? "到貨倒數 " + Math.ceil(d.order.remaining / 10) + " 秒"
            : "互助只調現貨，補訂後卸貨每箱 $" + bulk) +
          "\n"
        : "";
    const text =
      (message ? message + "\n" : "") +
      "站間調撥 · 已完成 " +
      (d?.moved ?? 0) +
      " 趟\n" +
      warning +
      (!d?.active
        ? "請先啟用入口倉"
        : r
          ? (r.aid ? "自動支援 · " : "") +
            (r.parcel
              ? r.phase==="送達"
                ? "入口倉 · "+r.parcel.feed+" → "+info(r.to)
                : info(r.to)+" → 入口倉 · "+r.parcel.feed
              : (r.branch === "出倉" ? bin : info)(r.from) + " → " +
                (r.branch === "入倉" ? bin : info)(r.to)) +
            "\n" +
            (w.keeper?.cart ? "推車" : "徒步") +
            r.phase +
            " · 攜帶 " +
            carried(r) +
            " / " +
            (r.parcel?.qty ?? r.amount ?? 5) +
            " 份"
          : mode === "管理"
            ? "分倉每站 $" +
              branchCost +
              "，可存 " +
              branchCapacity +
              " 份已購物資，清空才可撤除，不退款。建好後選送入分倉。"
            : mode !== "站間"
              ? (mode === "入倉"
                  ? "站內至少留三份，選調出站 → 同類分倉。"
                  : "選分倉 → 同類接收站，站內最多十份。") +
                "\n可選本站，徒步五份，推車另可十份。" +
                (from === undefined
                  ? ""
                  : "\n" +
                    source(from) +
                    " → " +
                    (to === undefined ? "待選" : dest(to)))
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
      (d?.active && !r && mode !== "管理"
        ? "\n缺貨互助 · 倉空或貨款不足時，工作區內優先用同類分倉，其次從至少 16 份的站調 5 份給剩 0–2 份的站。手動排程優先。"
        : "");
    if (p.textContent !== text) p.textContent = text;
    start.hidden = !!r || to === undefined;
    double.hidden = start.hidden || !w.keeper?.cart;
    double.disabled =
      from === undefined ||
      (mode === "出倉" ? branchStock(w, from) < 10 : w.land[from].stock < 13) ||
      (mode === "入倉" &&
        to !== undefined &&
        branchStock(w, to) > branchCapacity - 10);
    reset.hidden = !!r || from === undefined;
    cancel.hidden = !r || r.phase === "退回";
    cancel.textContent = r?.phase === "送達" ? "退回原站" : "取消調撥";
    locate.hidden = !w.keeper;
    for (const { i, b } of rows) {
      b.hidden =
        !d?.active ||
        !!r ||
        to !== undefined ||
        (mode === "站間" && from === i) ||
        (((mode === "出倉" && from === undefined) ||
          (mode === "入倉" && from !== undefined)) &&
          !d.branches?.[i]) ||
        (from !== undefined && w.land[from].type !== w.land[i].type);
      if (!b.hidden) {
        const name =
          mode === "管理"
            ? d?.branches?.[i]
              ? bin(i) + (branchStock(w, i) ? " · 需清空" : " · 撤除")
              : label(w, i) + " · 建分倉 $" + branchCost
            : (from === undefined ? source : dest)(i);
        if (b.textContent !== name) b.textContent = name;
        b.disabled =
          mode === "管理"
            ? !!branchStock(w, i)
            : from === undefined
              ? mode === "出倉"
                ? branchStock(w, i) < 5
                : w.land[i].stock < 8
              : mode === "入倉"
                ? branchStock(w, i) > branchCapacity - 5
                : w.land[i].stock > 10;
      }
    }
  }
  refresh();
  return refresh;
}
