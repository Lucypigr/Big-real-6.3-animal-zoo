import {
  carried,
  cancelRelay,
  relayStart,
  localStore,
  label,
} from "./relay.ts";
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
  const start = action("派員調撥五份", () => dispatch(5));
  const double = action("推車調撥十份", () => dispatch(10));
  const reset = action("重選站點", () => {
    from = to = undefined;
    message = "";
    refresh();
  });
  const cancel = action("取消調撥", () => {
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
    const info = (i: number) => label(w, i) + " · " + w.land[i].stock + " 份";
    const text =
      "站間調撥 · 已完成 " +
      (d?.moved ?? 0) +
      " 趟\n" +
      (!d?.active
        ? "請先啟用入口倉"
        : r
          ? info(r.from) +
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
