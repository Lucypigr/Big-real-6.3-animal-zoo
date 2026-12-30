import { address, layouts, removeSluice } from "./sluice.ts";
import { location } from "./plots.ts";
import type { World } from "./world.ts";

export function sluicePanel(
  w: World,
  p: HTMLElement,
  action: (text: string, run: () => void) => HTMLButtonElement,
  apply: (w: World) => void,
  back: () => void,
) {
  const l = w.watch?.sluice;
  if (l) {
    p.textContent =
      address(l) +
      "\n平時保持關閉。安全中心 → 封園演練，待遊客撤離後引導動物穿越水閘並返回。救援 $45，檢修 $65。拆除保留岸站通道。";
    const q = removeSluice(w);
    if (q.error) p.textContent += "\n" + q.error;
    if (q.world) action("拆除水閘與緩衝池 $20", () => apply(q.world!));
  } else {
    const choices = layouts(w);
    p.textContent =
      "每園一座，含升降閘、緩衝池與岸站。需要水生動物、從主池向外延伸兩格等高空草地，第一格旁有可接通步道的岸站。緩衝池不可連到其他池塘。";
    if (!choices.length)
      p.textContent +=
        "\n無可施工位置。請保留 $125 至 $155 並檢查占用和通路。可從更多 → 示範園區 → 錦鯉池開始。";
    for (const plan of choices) {
      const label =
        address(plan.site) +
        (plan.change
          ? " · 岸站圍欄改建為步道"
          : plan.site.access !== undefined
            ? " · 保留工作門 " + location(plan.site.access)
            : "");
      action("試算 " + location(plan.site.door) + " · $" + plan.cost, () => {
        p.parentElement!.replaceChildren(p);
        p.textContent =
          label +
          "\n工程 $" +
          plan.cost +
          " · 餘 $" +
          plan.world.cash +
          "。岸站步道阻隔動物通行。暫停時可從建造撤銷。";
        action("興建水閘 $" + plan.cost, () => apply(plan.world));
        action("返回選址", () => {
          p.parentElement!.replaceChildren(p);
          sluicePanel(w, p, action, apply, back);
        });
      });
    }
  }
  action("返回安全中心", back);
}
