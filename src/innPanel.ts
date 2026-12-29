import { x, z, gate, route, N, type World } from "./world.ts";
import {
  upgradeInn,
  revertInn,
  residents,
  priceRoom,
  repairRoom,
  issue,
  bill,
  morning,
} from "./inn.ts";
import { closing } from "./shifts.ts";
type Action = (
  name: string,
  run: () => void,
  on?: boolean,
) => HTMLButtonElement;
const coord = (i: number) => x(i) + 1 + "," + (z(i) + 1);
export function innPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  change: (rebuild?: boolean, site?: number) => string,
  view: (n: number) => void,
) {
  const section = p.parentElement!;
  let selected: number | undefined,
    note = "",
    refresh = () => {};
  function apply(n: number, error: string, rebuild = false) {
    note = error;
    if (!error) {
      selected = n;
      change(rebuild);
    }
    show();
  }
  function show() {
    section.replaceChildren(p);
    section.scrollTop = 0;
    const n = selected;
    const s = n === undefined ? undefined : w.inns?.sites[n];
    if (n === undefined || !s) {
      refresh = () => {
        const t = [
          note,
          "林間旅宿 · 現金 $" +
            w.cash +
            " · 歷來房費 $" +
            (w.inns?.income ?? 0),
          "一般驛站可改建為兩床旅宿，取代免費休息。建造 $180、房務聘金 $60。每店值勤每 10 秒 $4。",
          "開放分組後，午後疲勞 ≥40、有目擊及預算的旅客會考慮訂床。入住耗 1 份補給，翌晨退房才扣房費。",
          "未訂到床可改去其他一般驛站。",
        ]
          .filter(Boolean)
          .join("\n");
        if (p.textContent !== t) p.textContent = t;
      };
      action(w.parties ? "停止分組入園" : "開放分組入園", () => {
        if (w.parties) delete w.parties;
        else w.parties = true;
        change();
        show();
      });
      for (const [i, c] of w.land.entries())
        if (c.type === "驛站" && !c.house && !w.amenities?.sites[i]) {
          if (w.inns?.sites[i])
            action("管理旅宿 " + coord(i), () => {
              selected = i;
              note = "";
              show();
            });
          else
            action("改建 " + coord(i) + " $240", () =>
              apply(i, upgradeInn(w, i), true),
            );
        }
      for (const i of [gate + N - 1, gate + N + 1, gate - 1, gate + 1])
        if (
          w.land[i].type === "草地" &&
          route(
            w,
            gate,
            false,
            (q) => Math.abs(x(q) - x(i)) + Math.abs(z(q) - z(i)) === 1,
          )
        ) {
          action("建驛站 " + coord(i) + " $240", () => {
            note = change(true, i);
            show();
          });
          break;
        }
    } else {
      refresh = () => {
        const s = w.inns!.sites[n];
        const list = residents(w, n);
        if (!s.open && !list.length && note === "請先停接，等房客退房")
          note = "";
        const state =
          issue(w, n) ||
          (!s.open || closing(w, "房務員")
            ? "停接"
            : list.length >= 2
              ? "滿房"
              : !w.land[n].stock
                ? "缺寢具"
                : "接待中");
        const t = [
          note,
          "林間旅宿 " + coord(n) + " · " + state + " · 每床 $" + s.rate,
          "訂床 " +
            list.length +
            "/2 · 寢具 " +
            w.land[n].stock +
            " · 房耗 " +
            s.wear +
            "/8",
          ...list.map((g) => {
            const b = g.outing!.room!;
            return (
              "床 " +
              (b.bed + 1) +
              " · #" +
              g.id +
              " · $" +
              b.rate +
              " · " +
              (b.arrived === undefined
                ? "前往中"
                : "剩 " + Math.ceil((morning(b.arrived) - w.time) / 10) + " 秒")
            );
          }),
          "退房 " +
            (s.budget + s.premium) +
            " 人 · 收入 $" +
            bill(s) +
            " · 中斷 " +
            s.lost +
            " 人",
          "全園房務薪資 $" +
            Math.floor(w.inns!.hours / 100) * 4 +
            " · 現金 $" +
            w.cash,
          "調價只影響新訂房。停接後留守至最後一人退房。水電或警報中斷免房費，已用寢具不退。停接且空房才可還原，不退款。",
        ]
          .filter(Boolean)
          .join("\n");
        if (p.textContent !== t) p.textContent = t;
      };
      action("查看旅宿", () => view(n));
      action(s.open ? "停止接客" : "恢復接客", () => {
        w.inns!.sites[n].open = !w.inns!.sites[n].open;
        apply(n, "");
      });
      for (const price of [18, 28] as const)
        action(
          "房價 $" + price,
          () => apply(n, priceRoom(w, n, price)),
          price === s.rate,
        );
      action("整修 $36", () => apply(n, repairRoom(w, n)));
      action("還原驛站", () => apply(n, revertInn(w, n), true));
      action("旅宿總覽", () => {
        selected = undefined;
        note = "";
        show();
      });
    }
    action("返回營運", back);
    refresh();
  }
  show();
  return () => refresh();
}
