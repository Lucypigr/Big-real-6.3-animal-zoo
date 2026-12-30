import { location } from "./plots.ts";
import type { Species, World } from "./world.ts";
import type { Party } from "./admission.ts";
import type { SpeciesResult, SpeciesRow } from "./speciesStudy.ts";

function health(label: string, h: SpeciesResult["resident"]) {
  if (!h) return "";
  return (
    "\n" +
    label +
    h.count +
    " 隻 · 最低健康 " +
    h.low.toFixed(1) +
    (h.missed
      ? " · 未進食 " + h.missed + " 隻"
      : " · 最晚首餐 " + (h.wait / 10).toFixed(1) + " 秒") +
    (h.lost ? " · 離園 " + h.lost + " 隻" : "")
  );
}
export function speciesStudyPanel(
  w: World,
  species: Species,
  site: number,
  party: Party,
  head: HTMLElement,
  action: (label: string, run: () => void) => HTMLButtonElement,
  back: (choice?: Species) => void,
) {
  const source = JSON.stringify(w),
    section = head.parentElement!;
  let worker: Worker | undefined;
  const close = () => {
    worker?.terminate();
    worker = undefined;
  };
  function reset(text: string) {
    section.replaceChildren(head);
    section.scrollTop = 0;
    head.textContent = text;
    action("返回同址比較", () => back());
  }
  function failure() {
    close();
    reset("試算中斷，未扣款。請返回確認園況或重試。");
    if (JSON.stringify(w) === source) action("重新試算", run);
  }
  function run() {
    const rows: SpeciesRow[] = [];
    reset("正在推演兩個園日 · 原園暫停中");
    try {
      const task = new Worker(
        new URL(
          "./forecast.worker.js" + new URL(import.meta.url).search,
          import.meta.url,
        ),
        { type: "module" },
      );
      worker = task;
      task.onerror = task.onmessageerror = () => {
        if (worker === task) failure();
      };
      task.onmessage = ({ data }) => {
        if (worker !== task) return;
        if (!data.row || !data.total) return failure();
        rows.push(data.row);
        head.textContent =
          "兩園日試算 · 已完成 " + rows.length + " / " + data.total;
        if (rows.length < data.total) return;
        close();
        const base = rows[0].result;
        if (!base || JSON.stringify(w) !== source) return failure();
        reset(
          location(site) +
            " · " +
            (party === "一對" ? "雌雄一對" : "單隻" + party) +
            " · 兩園日\n沿用" +
            (w.open ? "開園" : "休園") +
            "狀態。現金含引進費，差額與不引進比較。觀賞按觀景臺完成服務計次。",
        );
        for (const row of rows) {
          const title = document.createElement("h3");
          title.textContent = row.species ?? "不引進";
          section.append(title);
          const p = document.createElement("p");
          const r = row.result;
          section.append(p);
          if (!r) {
            p.textContent = row.issue ?? "無法引進";
            continue;
          }
          const delta = r.cash - base.cash;
          p.textContent =
            (row.species
              ? "引進 $" +
                r.cost +
                " · 期末差額 " +
                (delta > 0 ? "+" : "") +
                delta +
                "\n"
              : "") +
            "期末 $" +
            r.cash +
            " · 最低 $" +
            r.minCash +
            (r.minCash < 0 ? " · 資金不足" : "") +
            "\n票收 $" +
            r.tickets +
            " · 全園觀賞 " +
            r.views +
            " 次" +
            (row.species ? " · 新引進 " + r.newcomers + " 次" : "") +
            health("新引進 ", r.incoming) +
            health("原有 ", r.resident);
          if (row.species)
            action("選擇" + row.species, () => {
              if (JSON.stringify(w) !== source) return failure();
              back(row.species);
            });
        }
      };
      task.postMessage({ kind: "species", world: w, species, site, party });
    } catch {
      failure();
    }
  }
  run();
  return close;
}
