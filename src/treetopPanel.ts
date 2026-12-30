import { x as gridX, z as gridZ, shiftTile as gridMove } from "./board.ts";
import { N, type World } from "./world.ts";
import {
  bridgeAt,
  bridgeLife,
  bridgeRemaining,
  bridgesFrom,
  changeBridge,
  crossing,
  price,
  type Job,
  type Walkway,
} from "./treetop.ts";
import type { canopyPanel } from "./canopyPanel.ts";
import { location } from "./plots.ts";
type Args = Parameters<typeof canopyPanel>;
const name = (a: number, b: number) => location(a) + " ↔ " + location(b);
export function treetopPanel(
  w: World,
  info: HTMLElement,
  btn: Args[2],
  commit: Args[4],
  look: Args[5],
  back: () => void,
) {
  const points = Object.keys(w.canopy?.sites ?? {}).map(Number);
  function reset(text: string) {
    const panel = info.parentElement!;
    info.removeAttribute("role");
    info.textContent = text;
    panel.replaceChildren(info);
    panel.scrollTop = 0;
  }
  function quote(a: number, b: number, job: Job) {
    const next = structuredClone(w),
      err = changeBridge(next, a, b, job);
    const center = job === "拆除" ? a : gridMove(Math.min(a,b),0,1);
    reset(
      name(a, b) +
        " · " +
        job +
        "棧道 $" +
        price(a, b, job) +
        "\n" +
        (err || "餘額 $" + next.cash + " · 暫停中可從建造撤銷"),
    );
    if (err) info.setAttribute("role", "alert");
    else btn("確認" + job + "棧道", () => commit(next, center), true);
    btn("返回棧道", list);
  }
  function manage(l: Walkway) {
    const { from, to } = l,
      remaining = bridgeRemaining(l),
      locked = crossing(w, from) || crossing(w, to);
    const state = !remaining
      ? "待修"
      : !l.open
        ? "停用"
        : !bridgesFrom(w, from).includes(to)
          ? "請檢查兩端攀爬架"
          : locked
            ? "動物使用中"
            : "開放";
    reset(
      name(from, to) +
        " · " +
        state +
        "\n全長 " +
        (gridZ(to)-gridZ(from))*3 +
        " 公尺 · 累計通行 " +
        l.uses +
        " 次 · 耐久 " +
        remaining +
        "/" +
        bridgeLife +
        "\n使用中不可施工。維護後保留手動停用狀態。",
    );
    btn("觀察棧道", () => look(gridMove(from,0,1)));
    const toggle = l.open ? "停用" : "啟用";
    btn(toggle + "棧道", () => quote(from, to, toggle)).disabled =
      locked || (!l.open && !remaining);
    btn("維護棧道 $30", () => quote(from, to, "維護")).disabled =
      locked || l.uses === l.serviced;
    btn("拆除棧道 $10", () => quote(from, to, "拆除")).disabled = locked;
    btn("返回棧道", list);
  }
  function endpoints(a: number) {
    const ends = points.filter(
      (b) => gridX(a)===gridX(b)&&[2,3].includes(Math.abs(gridZ(a)-gridZ(b))) && !bridgeAt(w, a, b),
    );
    reset(
      "起點 " +
        location(a) +
        " · " +
        (ends.length
          ? "選擇終點預覽費用。"
          : "找不到同列可連接的樹架，請在南北相隔 2 或 3 格處搭建另一座。"),
    );
    for (const b of ends)
      btn("終點 " + location(b) + " · $" + price(a, b), () =>
        quote(a, b, "搭建"),
      );
    btn("返回棧道", list);
  }
  function list() {
    reset(
      "樹冠棧道 · 連接同高樹架，南北相隔 2 格 $100 或 3 格 $200，中間需同高空草地。兩端和棧道開放時，獼猴可從高臺通往另一座樹架。\n" +
        (points.length < 2
          ? "請先搭建兩座攀爬架。"
          : "點選既有棧道管理或選起點新建。"),
    );
    btn("返回攀爬架", back);
    for (const l of w.treetop?.lines ?? [])
      btn(name(l.from, l.to), () => manage(l));
    if (points.length >= 2)
      for (const p of points) btn("起點 " + location(p), () => endpoints(p));
  }
  list();
}
