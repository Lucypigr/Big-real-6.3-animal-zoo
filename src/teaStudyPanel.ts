import { location } from "./plots.ts";
import { teaPrice, teaPrices, type TeaPrice } from "./tea.ts";
import type { TeaTrial } from "./teaStudy.ts";
import type { World } from "./world.ts";

export function teaStudyPanel(
  w: World,
  site: number,
  p: HTMLElement,
  action: (label: string, run: () => void) => HTMLButtonElement,
  back: () => void,
  apply: (price: TeaPrice) => void,
) {
  const panel = p.parentElement!,
    snapshot = JSON.stringify(w),
    current = teaPrice(w.land[site]);
  const rows: TeaTrial[] = [];
  let days: 1 | 3 = 1;
  let task: Worker | undefined;
  const close = () => {
    task?.terminate();
    task = undefined;
  };
  const reset = (text: string) => {
    panel.replaceChildren(p);
    panel.scrollTop = 0;
    p.textContent = text;
    action("返回茶屋調度", back);
  };
  const fail = (text: string) => {
    close();
    reset(text);
    action("重新試算", run);
  };
  function summary() {
    const base = rows.find((r) => r.price === current)!;
    reset(
      "茶屋 " +
        location(site) +
        " · 未來" +
        days +
        "園日\n只調整這家店，其他分店維持原價。" +
        (w.open ? "" : "目前休園。") +
        "點選價格比較各店。",
    );
    action(days === 1 ? "試算三園日" : "改看一園日", () => {
      days = days === 1 ? 3 : 1;
      run();
    });
    for (const r of rows) {
      const own = r.details.find((s) => s.p === site)!;
      const diff = r.revenue - base.revenue;
      const b = action(
        (r.price === current ? "現價 · " : "") +
          "每杯 $" +
          r.price +
          "\n本店 " +
          own.cups +
          " 杯 · $" +
          own.revenue +
          "\n全園茶收 $" +
          r.revenue +
          (r !== base ? "（" + (diff > 0 ? "+" : "") + diff + "）" : "") +
          "\n期末現金 $" +
          r.end +
          (r.low < 0 ? " · 曾赤字" : ""),
        () => detail(r, base),
      );
      b.className = "deck";
      b.dataset.teaPlan = String(r.price);
    }
  }
  function detail(r: TeaTrial, base: TeaTrial) {
    reset(
      "茶屋 " +
        location(site) +
        " · 每杯 $" +
        r.price +
        "\n全園 " +
        r.cups +
        " 杯 · 茶收 $" +
        r.revenue +
        "\n期末現金 $" +
        r.end +
        " · 最低 $" +
        r.low,
    );
    action("比較其他茶價", summary);
    if (r.price !== current)
      action("套用每杯 $" + r.price, () => {
        if (snapshot !== JSON.stringify(w)) return fail("園況已變，未調價。");
        apply(r.price);
      });
    if (days === 3) {
      const timeline = document.createElement("p");
      timeline.className = "key";
      timeline.dataset.teaDaily = "3";
      timeline.textContent =
        "從現在起，每 60 秒為一段。以下為茶收，未扣薪資與補貨。\n" +
        r.daily
          .map(
            (d, i) =>
              "第 " +
              (i + 1) +
              " 日 · 本店 $" +
              d.own +
              "，缺貨 " +
              d.empty / 10 +
              " 秒\n全園 " +
              d.cups +
              " 杯 · $" +
              d.revenue +
              "，期末 $" +
              d.end,
          )
          .join("\n");
      panel.append(timeline);
    }
    const note = document.createElement("p");
    note.className = "key";
    note.textContent =
      "杯數增減與現價方案相比。超出預算或願付上限的遊客，每店只計一次，可能改去別店。尖峰含服務中。";
    panel.append(note);
    for (const s of r.details) {
      const diff = s.cups - base.details.find((t) => t.p === s.p)!.cups;
      const line = document.createElement("p");
      line.dataset.teaResult = String(s.p);
      line.textContent =
        (s.p === site ? "本店 " : "分店 ") +
        location(s.p) +
        " · $" +
        s.price +
        "／杯\n" +
        s.cups +
        " 杯（" +
        (diff > 0 ? "+" : "") +
        diff +
        "）· 實收 $" +
        s.revenue +
        "\n超出上限 " +
        s.refused +
        " 人 · 尖峰 " +
        s.peak +
        " 人\n剩 " +
        s.stock +
        " 杯 · 缺貨 " +
        s.empty / 10 +
        " 秒";
      panel.append(line);
    }
  }
  function run() {
    close();
    rows.length = 0;
    if (JSON.stringify(w) !== snapshot) return back();
    reset("暫停試算茶價 · 0/3");
    try {
      const worker = (task = new Worker(
        new URL(
          "./forecast.worker.js" + new URL(import.meta.url).search,
          import.meta.url,
        ),
        { type: "module" },
      ));
      worker.onerror = worker.onmessageerror = () => {
        if (worker === task) fail("試算中斷，未調價。");
      };
      worker.onmessage = ({ data }: MessageEvent<TeaTrial>) => {
        if (worker !== task) return;
        if (
          data?.site !== site ||
          data.daily?.length !== days ||
          data.price !== teaPrices[rows.length] ||
          !data.details?.some((s) => s.p === site)
        )
          return fail("未取得本店資料，未調價。");
        rows.push(data);
        if (rows.length === teaPrices.length) {
          close();
          summary();
        } else p.textContent = "暫停試算茶價 · " + rows.length + "/3";
      };
      worker.postMessage({ kind: "tea", site, world: w, days });
    } catch {
      fail("無法啟動試算，未調價。");
    }
  }
  run();
  return close;
}
