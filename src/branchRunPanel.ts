import { sendBranch } from "./branchRun.ts";
import { courierFee, recallCourier } from "./courier.ts";
import { branchCapacity, branchStock } from "./depot.ts";
import { label } from "./relay.ts";
import type { World } from "./world.ts";

export function branchRunPanel(
  w: World,
  p: HTMLElement,
  action: (name: string, fn: () => void) => HTMLButtonElement,
  back: () => void,
  manage: () => void,
  changed: () => void,
  follow: () => void,
) {
  let from: number | undefined,
    to: number | undefined,
    msg = "";
  action("返回入口倉", back);
  action("管理分倉與備貨", manage);
  const track = action("跟拍外援車", follow);
  const cancel = action("召回調撥車", () => {
    const c = w.depot?.courier;
    if (!c?.cross || c.cross.phase === "退回") return;
    msg = c.qty ? "已召回，貨物送回原分倉" : "已取消取貨，車資不退";
    recallCourier(w);
    changed();
    refresh();
  });
  const reset = action("重選兩倉", () => {
    from = to = undefined;
    msg = "";
    refresh();
  });
  const bins = Object.keys(w.depot?.branches ?? {}).map(Number);
  const info = (i: number) =>
    label(w, i) + " · " + branchStock(w, i) + " / " + branchCapacity + " 份";
  const rows = bins.map((i) => ({
    i,
    b: action("", () => {
      if (from === undefined) from = i;
      else to = i;
      msg = "";
      refresh();
    }),
  }));
  const send = ([5, 10] as const).map((n) => ({
    n,
    b: action("外援調撥 " + n + " 份 $" + courierFee, () => {
      if (from === undefined || to === undefined) return;
      msg = sendBranch(w, from, to, n);
      if (!msg) {
        changed();
        from = to = undefined;
      }
      refresh();
      if (p.parentElement) p.parentElement.scrollTop = 0;
    }),
  }));
  function refresh() {
    const d = w.depot,
      c = d?.courier,
      r = c?.cross;
    const prompt = !d?.active
      ? "請啟用入口倉"
      : r
        ? label(w, r.from) +
          " → " +
          label(w, r.to) +
          "\n" +
          r.phase +
          (c?.work ? "作業中" : "途中") +
          " · 車載 " +
          c!.qty +
          " / " +
          r.amount +
          " 份"
        : c
          ? c.job === null
            ? "外援車回倉中"
            : "外援車正在配送加強餐"
          : bins.length < 2
            ? "請先在兩座同類設施建立分倉，再送入庫存。"
            : from === undefined
              ? "選擇有庫存的調出倉，再選同類接收倉。"
              : info(from) +
                " → " +
                (to === undefined ? "選擇接收倉" : info(to));
    const text =
      (msg ? msg + "\n" : "") +
      "分倉互調 · 完成 " +
      (d?.crossings ?? 0) +
      " 趟\n" +
      prompt +
      "\n每趟 $" +
      courierFee +
      "，發車扣款。召回不退費，已取貨須送回原倉。";
    if (p.textContent !== text) p.textContent = text;
    track.hidden = !c;
    cancel.hidden = !r || r.phase === "退回";
    reset.hidden = from === undefined || !!c;
    for (const { i, b } of rows) {
      b.hidden =
        !d?.active ||
        !!c ||
        to !== undefined ||
        i === from ||
        (from !== undefined && w.land[from].type !== w.land[i].type);
      if (b.hidden) continue;
      const name = (from === undefined ? "調出 " : "接收 ") + info(i);
      if (b.textContent !== name) b.textContent = name;
      b.disabled =
        from === undefined
          ? branchStock(w, i) < 5
          : branchStock(w, i) > branchCapacity - 5;
    }
    for (const { n, b } of send) {
      b.hidden = !!c || to === undefined;
      b.disabled =
        from === undefined ||
        to === undefined ||
        branchStock(w, from) < n ||
        branchStock(w, to) + n > branchCapacity;
    }
  }
  refresh();
  return refresh;
}
