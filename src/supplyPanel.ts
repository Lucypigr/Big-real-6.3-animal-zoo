import {applyCartPlan, cartPlan} from "./cartPlan.ts";
import {trayMenus} from "./trayMenu.ts";
import {carried,lockedStore} from "./relay.ts";
import {deliveryPrice} from "./depot.ts";
import {assigned} from "./workzones.ts";
import { cartCapacity, cartPrice } from "./circuit.ts";
import {
  cancelSupply,
  setCircuit,
  deliveryPath,
  gate,
  orders,
  scheduled,
  supply,
  supplyAll,
  supplySites,
  x,
  z,
  type World,
} from "./world.ts";

export function supplyPanel(
  w: World,
  headline: HTMLElement,
  action: (label: string, run: () => void) => HTMLButtonElement,
  back: () => void,
  notify: (text: string) => void,
) {
  headline.id = "supply";
  const sites = supplySites(w);
  const menus=trayMenus(w);
  let deck = !!w.keeper!.cart;
  const circuit = action("", () => {
    const start = !w.keeper!.cart;
    if (
      !confirm(
        start
          ? "租用巡迴推車 $" +
              cartPrice +
              "？可走觀景臺側道，入口裝 " +
              cartCapacity +
              " 箱，每格 8 刻。優先補食臺，卸貨每箱 10 份 $"+deliveryPrice(w)+"。退車不退租金。"
          : "結束巡迴並退車？本次運送將中止，未派出的排程保留。",
      )
    )
      return;
    notify(setCircuit(w, start) || (start ? "已啟用巡迴補給" : "已安排退車"));
    refresh();
  });
  const bulk = action("批次派送", () => {
    const { added, blocked } = supplyAll(w);
    notify(
      "新增 " +
        added.length +
        " 站" +
        (blocked.length ? " · " + blocked.length + " 站無法派送" : "") +
        " · 卸貨才扣款",
    );
    refresh();
  });
  const optimize = action("順路試算", () => {
    const plan = cartPlan(w);
    if (typeof plan === "string") return notify(plan);
    if (plan.before === plan.after) return notify("目前沒有更短的順路方案");
    const names = plan.sequence.slice(0,plan.count).map(p =>
      w.land[p].type + "(" + (x(p)+1) + "," + (z(p)+1) + ")");
    if (!confirm("重排前 " + plan.count + " 站？預估行走 " + plan.before +
      " → " + plan.after + " 格，餘量兩份以下的食臺優先。未計動物讓路及返程。\n" + names.join(" → "))) return;
    notify(applyCartPlan(w,plan) || "已重排 · 卸貨才扣款");
    refresh();
  });
  action("返回營運", back);
  // Keep each row under the same finger while the simulation consumes stock.
  // The map cannot be edited in this panel, so route checks can be shared.
  const rows = sites.map((p) => {
    const reachable = !!deliveryPath(w, gate, p);
    const button = action("", () => {
      const cancel = button.dataset.mode === "cancel";
      if (cancel !== scheduled(w, p)) notify("狀態已更新，請重新確認");
      else if (cancel) {
        cancelSupply(w, p);
        notify(
          w.keeper?.cart
            ? "已撤單 · 10 秒後恢復自動補給"
            : "已撤單 · 缺貨時仍會自動補給",
        );
      } else notify(supply(w, p) || "已加入排程");
      refresh();
    });
    button.dataset.station = String(p);
    return { p, button, reachable };
  });
  function refresh() {
    const k = w.keeper!,
      queue = orders(k);
    optimize.hidden = !k.cart;
    optimize.disabled = queue.length < 2 || k.job !== null || k.p !== gate || !!k.cart?.returning || !!w.depot?.relay;
    const captionCart = k.cart?.returning
      ? "返程退車中"
      : k.cart
        ? "結束巡迴"
        : "巡迴補給 $" + cartPrice;
    if (circuit.textContent !== captionCart) circuit.textContent = captionCart;
    circuit.disabled = !!k.cart?.returning || !!w.depot?.relay;
    if (deck !== !!k.cart) {
      deck = !!k.cart;
      for (const row of rows) row.reachable = !!deliveryPath(w, gate, row.p);
    }
    let available = 0;
    for (const { p, button, reachable } of rows) {
      const c = w.land[p],
        rank = queue.indexOf(p),
        active = k.job === p,
        pending = active || rank >= 0;
      const locked = lockedStore(w,p);
      const ready = !locked && reachable && c.stock <= 10 && !pending;
      if (ready) available++;
      const status = locked ? "站間調撥中" : active
        ? k.status
        : !reachable
          ? "通道中斷"
          : rank >= 0
            ? "排程 " + (rank + 1)
            : c.stock > 10
              ? "充足"
              : w.cash < deliveryPrice(w)
                ? "待款"
                : "可補貨";
      const label =
        c.type +
        " (" +
        (x(p) + 1) +
        "," +
        (z(p) + 1) +
        ")　" +
        c.stock +
        " / 20" + ((menus.get(p)?.length??0)>1?" · "+menus.get(p)!.join("／"):"") + "\n" + (!assigned(w,"補給員",p)?"區外 · ":"") +
        status +
        (pending ? "　撤單" : ready && w.cash >= deliveryPrice(w) ? "　加入排程" : "");
      if (button.textContent !== label) button.textContent = label;
      button.dataset.mode = pending ? "cancel" : "send";
      button.disabled = !pending && (!ready || w.cash < deliveryPrice(w));
      button.className =
        "deck " +
        (active
          ? "on"
          : !reachable || c.stock === 0
            ? "priority-2"
            : c.stock <= 2
              ? "priority-1"
              : "");
    }
    const count = queue.length + Number(k.job !== null);
    bulk.disabled = !available || w.cash < deliveryPrice(w);
    const caption = "批次派送 " + available + " 站";
    if (bulk.textContent !== caption) bulk.textContent = caption;
    const text =
      k.status +
      " · 已送 " +
      k.delivered +
      (k.cart?.local ? " 站 · 調撥載貨 " + carried(w.depot?.relay) + " 份" : k.cart
        ? " 站 · 車上 " +
          k.cart.load +
          "/" +
          cartCapacity +
          " 箱 · 第 " +
          k.cart.trips +
          " 趟"
        : " 趟") +
      "\n待完成 " +
      count +
      " 站 · 預計 $" +
      count * deliveryPrice(w) +
      "\n" +
      (!sites.length
        ? "請先建食臺、茶屋、禮品店或驛站"
        : w.cash < deliveryPrice(w)
          ? "每站需 $"+deliveryPrice(w)+"，請補足資金"
          : k.cart
            ? "觀景臺側道開放 · 每站 10 份，卸貨扣 $"+deliveryPrice(w)+"。排程優先，空車回入口裝貨。"
            : "每趟 10 份，卸貨扣 $"+deliveryPrice(w)+"。批次依低庫存優先，通道中斷先跳過。");
    if (headline.textContent !== text) headline.textContent = text;
  }
  refresh();
  return refresh;
}
