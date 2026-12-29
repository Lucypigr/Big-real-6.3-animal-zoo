import { type World, x, z } from "./world.ts";
import { network } from "./utilities.ts";
import {
  capacity,
  catchment,
  charges,
  enableDrainage,
  jam,
  service,
  wetRoads,
  type Work,
} from "./drainage.ts";
type Action = (
  name: string,
  run: () => void,
  on?: boolean,
) => HTMLButtonElement;
const at = (p: number) => x(p) + 1 + "," + (z(p) + 1);
export function drainagePanel(
  w: World,
  p: HTMLElement,
  action: Action,
  go: (name: string) => void,
  visit: (p: number) => void,
  changed: () => void,
) {
  const panel = p.parentElement!;
  let refresh = () => {},
    message = "";
  let tile: number | undefined;
  const roads = w.land.flatMap((c, i) => (c.type === "步道" ? [i] : []));
  const update = (value: string) => {
    if (p.textContent !== value) p.textContent = value;
  };
  function render() {
    panel.replaceChildren(p);
    panel.scrollTop = 0;
    const d = w.drainage;
    if (!d) {
      update(
        "雨水排水\n啟用後，四季降雨及手動降雨都會讓步道積水。鄰樹遮雨，水往低處流。積水達 12 mm，步行降至 55% 並影響離園評價。天晴會退水。\n可依步道設溝，選配抽水泵。啟用一次，舊雨量不追溯。",
      );
      action(
        "啟用雨水排水",
        () => {
          const reason = enableDrainage(w);
          if(reason) return update(reason);
          changed();
          render();
        },
        true,
      );
    } else if (tile === undefined) {
      const links: Array<() => void> = [];
      refresh = () => {
        const s = w.drainage!;
        const text = [
          "雨水排水 · " + (w.rainUntil ? "降雨中" : "無雨") + " · $" + w.cash,
          "減速 " +
            wetRoads(w).length +
            " 格 · 堵塞 " +
            Object.values(s.inlets).filter((g) => g.used === jam).length +
            " 處",
          "累計排出 " + s.removed * 9 + " L · 搶險 " + s.emergency * 9 + " L",
          "步道積水 ≥12 mm 使遊客不適並減速。選地點預覽集水範圍。" +
            (!roads.length ? "請先鋪設步道。" : ""),
        ];
        update(text.join("\n"));
        for (const fn of links) fn();
      };
      const urgent = action("定位最深積水", () => {
        const a = w.drainage!.depth;
        tile = roads.reduce((p, q) => ((a[p] ?? 0) >= (a[q] ?? 0) ? p : q));
        render();
      });
      urgent.disabled = !roads.length;
      action("排水熱圖", () => go("排水熱圖"));
      action("水電管網", () => go("水電"));
      for (const i of roads) {
        const b = action(at(i), () => {
          tile = i;
          message = "";
          render();
        });
        links.push(() => {
          const s = w.drainage!,
            g = s.inlets[i],
            value =
              "步道 " +
              at(i) +
              " · " +
              (s.depth[i] ?? 0) +
              " mm" +
              (g
                ? " · " + (g.used === jam ? "堵塞" : g.pump ? "泵" : "溝")
                : "");
          if (b.textContent !== value) b.textContent = value;
        });
      }
      refresh();
    } else {
      const i = tile,
        zone = catchment(w, i);
      refresh = () => {
        const s = w.drainage!,
          g = s.inlets[i],
          issue = g?.pump && g.on ? network(w)?.byCell.get(i)?.issue : "";
        update(
          [
            "步道 " + at(i) + " · " + (s.depth[i] ?? 0) + " mm · $" + w.cash,
            "沿路兩格內的同高或上游步道 · " + zone.map(at).join("／"),
            g
              ? "排水 " +
                capacity(w, i) +
                " mm·格／秒 · 淤積 " +
                g.used +
                "/" +
                jam +
                (g.used === jam
                  ? " · 請清淤"
                  : g.pump
                    ? !g.on
                      ? " · 泵關閉"
                      : issue
                        ? " · " + issue + "，重力排水"
                        : " · 抽水中"
                    : " · 重力排水")
              : "可設截水溝，每秒排 5 mm·格。",
            "每格 1 mm 為 9 L。加泵後共排 22 mm·格／秒，開泵占 3 電。淤積滿 300 堵塞，清淤 $24。",
            message,
          ]
            .filter(Boolean)
            .join("\n"),
        );
      };
      const act = (name: string, job: Work) =>
        action(name + (charges[job] ? " $" + charges[job] : ""), () => {
          message = service(w, i, job);
          if (!message) {
            changed();
            message = job + "完成";
          }
          render();
        });
      const g = d.inlets[i];
      if (!g) act("設截水溝", "設溝");
      else {
        if (g.pump) act(g.on ? "關閉泵" : "開啟泵", "開關");
        else act("加裝抽水泵", "加泵");
        act("清淤", "清淤");
        act("移除設備", "移除");
      }
      action("前往步道", () => visit(i));
      action("返回排水", () => {
        tile = undefined;
        message = "";
        render();
      });
      refresh();
    }
    action("返回營運", () => go("營運"));
  }
  render();
  return () => refresh();
}
