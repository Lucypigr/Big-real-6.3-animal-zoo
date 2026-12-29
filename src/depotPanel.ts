import {
  bulk,
  cargo,
  installation,
  normal,
  orderLot,
  rushFee,
  toggleDepot,
} from "./depot.ts";
import type { World } from "./world.ts";
export function depotPanel(
  w: World,
  p: HTMLElement,
  action: (s: string, f: () => void) => HTMLButtonElement,
  back: () => void,
  changed: () => void,
  locate: () => void,
) {
  const msg = document.createElement("small");
  p.after(msg);
  function apply(err: string, info: string) {
    if (!err) changed();
    msg.textContent = err || info;
    refresh();
  }
  const start = action("", () => apply(toggleDepot(w), "供應方式已更新"));
  const regular = action("訂六箱 · 18 秒", () =>
    apply(orderLot(w), "已下單，卸貨才結算貨款"),
  );
  const express = action("快運 3 秒 $" + rushFee, () =>
    apply(orderLot(w, true), "已付快運費，原批次不重複寄送"),
  );
  const auto = action("", () => {
    if (!w.depot?.active) return;
    w.depot.auto = !w.depot.auto;
    apply("", w.depot.auto ? "剩三箱自動補訂" : "請自行下單，在途訂單繼續");
  });
  const focus = action("查看入口倉", locate);
  action("返回營運", back);
  function refresh() {
    const d = w.depot;
    const carried = cargo(w);
    const text =
      "入口倉 · " +
      (d?.active ? "批發供應" : "一般供應") +
      "\n補給員卸貨每箱 10 份，一般 $" +
      normal +
      "、批發 $" +
      bulk +
      "。手動補料另計 $35。" +
      (!d
        ? "\n建設含首批六箱寄售，最多十二箱。剩三箱自動訂貨。"
        : "\n在倉 " +
          (d.stock - carried) +
          " · 配送中 " +
          carried +
          " · 已送 " +
          d.used +
          " 箱" +
          "\n" +
          (d.order
            ? (d.order.express ? "快運" : "一般") +
              "六箱，距到貨 " +
              (d.order.remaining / 10).toFixed(1) +
              " 秒"
            : d.stock > 6
              ? "剩六箱可再訂"
              : "尚無在途訂單") +
          "\n節省貨款 $" +
          d.used * (normal - bulk) +
          " · 建設及快運 $" +
          (installation + d.expedited * rushFee) +
          "\n" +
          (w.keeper?.status ?? "請先聘請補給員") +
          "。切換供應需等補給員返回入口，庫存保留。");
    if (p.textContent !== text) p.textContent = text;
    start.textContent = !d
      ? "建入口倉 $" + installation
      : d.active
        ? "改用一般供應"
        : "恢復批發供應";
    auto.textContent = d?.auto ? "改為手動訂貨" : "開啟自動訂貨";
    regular.hidden = auto.hidden = express.hidden = !d?.active;
    regular.disabled = !!d?.order || (d?.stock ?? 0) > 6;
    express.disabled =
      (d?.order?.remaining ?? 180) <= 30 || (d?.stock ?? 0) > 6;
    focus.hidden = !d;
  }
  refresh();
  return refresh;
}
