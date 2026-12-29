import {
  cancelSupply,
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
        notify("已撤單 · 缺貨時仍會自動補給");
      } else notify(supply(w, p) || "已加入排程");
      refresh();
    });
    button.dataset.station = String(p);
    return { p, button, reachable };
  });
  function refresh() {
    const k = w.keeper!,
      queue = orders(k);
    let available = 0;
    for (const { p, button, reachable } of rows) {
      const c = w.land[p],
        rank = queue.indexOf(p),
        active = k.job === p,
        pending = active || rank >= 0;
      const ready = reachable && c.stock <= 10 && !pending;
      if (ready) available++;
      const status = active
        ? k.status
        : !reachable
          ? "通道中斷"
          : rank >= 0
            ? "排程 " + (rank + 1)
            : c.stock > 10
              ? "充足"
              : w.cash < 35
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
        " / 20\n" +
        status +
        (pending ? "　撤單" : ready && w.cash >= 35 ? "　加入排程" : "");
      if (button.textContent !== label) button.textContent = label;
      button.dataset.mode = pending ? "cancel" : "send";
      button.disabled = !pending && (!ready || w.cash < 35);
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
    bulk.disabled = !available || w.cash < 35;
    const caption = "批次派送 " + available + " 站";
    if (bulk.textContent !== caption) bulk.textContent = caption;
    const text =
      k.status +
      " · 已送 " +
      k.delivered +
      " 趟\n待完成 " +
      count +
      " 站 · 預計 $" +
      count * 35 +
      "\n" +
      (!sites.length
        ? "請先建食臺、茶屋、禮品店或驛站"
        : w.cash < 35
          ? "每趟需 $35，請補足資金"
          : "每趟 10 份，卸貨扣 $35。批次依低庫存優先，通道中斷先跳過。");
    if (headline.textContent !== text) headline.textContent = text;
  }
  refresh();
  return refresh;
}
