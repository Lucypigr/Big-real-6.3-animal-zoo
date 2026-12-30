import { startMealRun } from "./mealRun.ts";
import { balance, feeds } from "./pantry.ts";
import { cancelRelay, label } from "./relay.ts";
import { trayMenus } from "./trayMenu.ts";
import { gate, x, z, type World } from "./world.ts";

export function mealRunPanel(
  w: World,
  p: HTMLElement,
  action: (name: string, fn: () => void) => HTMLButtonElement,
  back: () => void,
  changed: () => void,
  focus: (p: number) => void,
) {
  const menus = trayMenus(w);
  const sites = w.land.flatMap((c, i) => (c.type === "食臺" ? [i] : []));
  action("返回食材", back);
  const locate = action("查看補給員", () => focus(w.keeper?.p ?? gate));
  const cancel = action("取消配送", () => {
    if (!w.depot?.relay?.parcel) return;
    cancelRelay(w);
    changed();
    message = "";
    refresh();
  });
  let message = "";
  const rows = sites.flatMap((i) =>
    feeds.flatMap((feed) => {
      if (!menus.get(i)?.includes(feed) && !w.depot?.pantry?.[feed]?.sites?.[i])
        return [];
      const run = (collect: boolean) => {
        message = startMealRun(w, i, feed, collect);
        if (!message) {
          changed();
          focus(i);
        }
        refresh();
      };
      // A stock change must never turn the same tap into an opposite operation.
      const send = action("", () => run(false));
      const take = action("", () => run(true));
      send.className = take.className = "deck";
      return [{ i, feed, send, take }];
    }),
  );
  function refresh() {
    const k = w.keeper,
      d = w.depot,
      r = d?.relay;
    const state = !d?.active
      ? "請先啟用入口倉"
      : !k || !w.staff
        ? "請在營運聘請補給員"
        : r?.parcel
          ? r.parcel.feed +
            " " +
            r.parcel.qty +
            " 份 · " +
            label(w, r.to) +
            " · " +
            (r.phase === "送達"
              ? "配送"
              : r.phase === "取貨"
                ? "收回"
                : "退回入口")
          : r
            ? "站間調撥中"
            : !rows.length
              ? "請設置動物能到達的食臺"
              : "每趟至多四份。未預約的動物到臺進食時自動取用，仍需普通飼料。";
    const title =
      (message ? message + "\n" : "") +
      state +
      (k
        ? "\n補給員 " + (x(k.p) + 1) + "," + (z(k.p) + 1) + " · " + k.status
        : "");
    if (p.textContent !== title) p.textContent = title;
    locate.hidden = !k;
    cancel.hidden = !r?.parcel || r.phase === "退回";
    const cancelLabel = r?.phase === "取貨" ? "取消收回" : "取消配送";
    if (cancel.textContent !== cancelLabel) cancel.textContent = cancelLabel;
    const free = new Map(feeds.map((f) => [f, balance(w, f).free]));
    for (const { i, feed, send, take } of rows) {
      const at = d?.pantry?.[feed]?.sites?.[i] ?? 0;
      const qty = Math.min(4, free.get(feed)!);
      const caption = label(w, i) + " · " + feed + "\n";
      const text = caption + (qty ? "送出 " + qty + " 份" : "入口倉無可用份數");
      const recall = caption + "臺上 " + at + " 份 · 收回";
      if (send.textContent !== text) send.textContent = text;
      if (take.textContent !== recall) take.textContent = recall;
      send.hidden = !!at || !menus.get(i)?.includes(feed);
      take.hidden = !at;
      const busy =
        !!r ||
        !d?.active ||
        !w.staff ||
        !k ||
        k.p !== gate ||
        k.t > 0 ||
        k.job !== null;
      send.disabled = busy || !qty;
      take.disabled = busy;
    }
  }
  refresh();
  return refresh;
}
