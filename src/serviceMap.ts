import { width as sideOf } from "./board.ts";
import {deliveryPrice} from "./depot.ts";
import {issue} from "./gift.ts";
import { closedForRepair } from "./personnel.ts";
import {
  N,
  x,
  z,
  gate,
  route,
  deliveryPath,
  orders,
  supply,
  serviceRules,
  type World,
} from "./world.ts";

const terrain: Record<string, string> = {
  池塘: "#84bdc7",
  步道: "#fff1cd",
  員工道: "#168476",
  入口: "#ffdc8c",
  工作門: "#c49163",
  圍欄: "#80957a",
  林木: "#629069",
};
export function sites(w: World) {
  // Terrain editing closes the map. Only connectivity is stable for its lifetime.
  return w.land.flatMap(({ type }, p) => {
    if (
      type !== "食臺" &&
      type !== "茶屋" && type !== "禮品店" &&
      type !== "驛站" &&
      type !== "觀景臺"
    )
      return [];
    return [
      {
        p,
        type,
        connected: type === "食臺" || !!route(w, gate, false, (q) => q === p),
        access: type === "觀景臺" || !!deliveryPath(w, gate, p),
      },
    ];
  });
}
export function readSite(
  w: World,
  { p, type, connected, access }: ReturnType<typeof sites>[number],
) {
  const c = w.land[p],
    k = w.keeper,
    rank = orders(k).indexOf(p);
  const stocked = type !== "觀景臺",
    active = k?.job === p;
  const count = c.queue.length;
  const line =
    type === "食臺"
      ? ""
      : `隊伍 ${count}/${serviceRules[type].limit}（含服務）`;
  const stock = stocked ? `庫存 ${c.stock}` : "";
  const warning = !connected
    ? "道路未通"
    : c.gift && issue(w,p) ? issue(w,p) : closedForRepair(w, p) ? "故障 · 請至員工管理" : !access
      ? "補給路阻斷"
      : stocked && !c.stock
        ? "缺貨"
        : type !== "食臺" && count >= serviceRules[type].limit
          ? "客滿"
          : stocked && c.stock <= 2
            ? "低庫存"
            : "";
  const order = active ? k!.status : rank >= 0 ? "排程 " + (rank + 1) : "";
  const text = [type + " (" + (x(p) + 1) + "," + (z(p) + 1) + ")", stock, line]
    .filter(Boolean)
    .join(" · ");
  return {
    text,
    warning,
    order,
    badge: type === "食臺" ? c.stock : count,
    canSend:
      stocked &&
      access &&
      w.staff &&
      !!k &&
      c.stock <= 10 &&
      !order &&
      w.cash >= deliveryPrice(w),
  };
}
export function serviceMap(
  w: World,
  head: HTMLElement,
  action: (label: string, run: () => void) => HTMLButtonElement,
  visit: (p: number) => void,
  back: () => void,
) {
  const root = head.parentElement!;
  head.id = "operations";
  const map = document.createElement("div");
  map.id = "siteMap";
  const stops = sites(w);
  let selected = stops.findIndex((s) => !!readSite(w, s).warning);
  if (selected < 0) selected = 0;
  const cells = w.land.map(({ type }, p) => {
    const el = document.createElement("span");
    el.style.backgroundColor = terrain[type] ?? "#b6cf9d";
    if (p === gate) el.textContent = "入";
    map.append(el);
    return el;
  });
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${sideOf(w)} ${sideOf(w)}`);
  const line = document.createElementNS(ns, "polyline");
  const pin = document.createElementNS(ns, "circle");
  pin.setAttribute("r", "0.35");
  svg.append(line, pin);
  map.append(svg);
  root.prepend(map);
  const detail = document.createElement("p");
  detail.id = "siteReadout";
  root.append(detail);
  const choose = (i: number) => {
    selected = i;
    refresh();
  };
  const buttons = stops.map(({ p }, i) => {
    const button = document.createElement("button");
    button.dataset.site = String(p);
    button.dataset.kind = w.land[p].type;
    button.onclick = () => choose(i);
    cells[p].replaceChildren(button);
    return button;
  });
  const previous = action("上一站", () =>
    choose((selected + stops.length - 1) % stops.length),
  );
  const next = action("下一站", () => choose((selected + 1) % stops.length));
  const go = action("看現場", () => visit(stops[selected].p));
  previous.disabled = next.disabled = go.disabled = !stops.length;
  const send = action("補貨 $"+deliveryPrice(w), () => {
    const stop = stops[selected];
    if (stop && readSite(w, stop).canSend) supply(w, stop.p);
    refresh();
  });
  action("返回營運", back);
  function refresh() {
    const k = w.keeper;
    const heading =
      "● 觀景臺隊伍　▲ 茶屋及禮品店隊伍　◆ 驛站隊伍　■ 食臺庫存\n紅色需留意 · 藍色已排程\n" +
      (k ? "橘點 補給員 · " + k.status : "尚未聘請補給員");
    if (head.textContent !== heading) head.textContent = heading;
    svg.style.display = k ? "" : "none";
    if (k) {
      const d = k.path[0] ?? k.p;
      const u = x(k.p) + 0.5 + (x(d) - x(k.p)) * k.t,
        v = z(k.p) + 0.5 + (z(d) - z(k.p)) * k.t;
      pin.setAttribute("cx", String(u));
      pin.setAttribute("cy", String(v));
      line.setAttribute(
        "points",
        [
          u + "," + v,
          ...k.path.map((p) => x(p) + 0.5 + "," + (z(p) + 0.5)),
        ].join(" "),
      );
    }
    let caption = "請先建茶屋、禮品店、食臺、驛站或觀景臺";
    let enabled = false;
    stops.forEach((s, i) => {
      const b = buttons[i],
        r = readSite(w, s);
      const label = String(r.badge);
      if (b.textContent !== label) b.textContent = label;
      b.setAttribute(
        "aria-label",
        [r.text, r.warning, r.order].filter(Boolean).join(" "),
      );
      b.setAttribute("aria-pressed", String(selected === i));
      b.className = r.order ? "assigned" : r.warning ? "alert" : "";
      if (selected === i) {
        const reason =
          s.type === "觀景臺"
            ? ""
            : !w.staff
              ? "需聘補給員"
              : w.land[s.p].stock > 10
                ? "庫存充足"
                : w.cash < deliveryPrice(w)
                  ? "資金不足"
                  : "卸貨扣款";
        caption =
          r.text +
          "\n" +
          ([r.warning, r.order || (!s.access ? "" : reason)]
            .filter(Boolean)
            .join(" · ") || "可服務");
        enabled = r.canSend;
      }
    });
    send.disabled = !enabled;
    if (detail.textContent !== caption) detail.textContent = caption;
  }
  refresh();
  return refresh;
}
