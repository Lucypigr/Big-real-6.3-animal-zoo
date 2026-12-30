import { location } from "./plots.ts";
import { prepareSites, type ShopRole, type SiteReport } from "./siteStudy.ts";
import type { World } from "./world.ts";

export function siteStudyPanel(
  w: World,
  role: ShopRole,
  p: HTMLElement,
  action: (name: string, run: () => void) => HTMLButtonElement,
  back: () => void,
  apply: (draft: World) => void,
) {
  const snapshot = JSON.stringify(w),
    section = p.parentElement!;
  let task: Worker | undefined;
  const close = () => {
    task?.terminate();
    task = undefined;
  };
  const reset = (text: string) => {
    section.replaceChildren(p);
    section.scrollTop = 0;
    p.textContent = text;
    action("返回員工班表", back);
  };
  const rows: SiteReport[] = [];
  function summary() {
    reset(
      role +
        " · 門店試算 2 園日\n維持" +
        (w.open ? "開園" : "休園") +
        "。薪資為此職種合計，期末為全園現金，含立即支出。點方案查各店停接原因。",
    );
    for (const row of rows) {
      if (!row.details) {
        p.textContent += "\n" + row.choice + " · " + row.error;
        continue;
      }
      const label = row.steps.find((s) => s.p === undefined)?.text;
      const title =
        (label
          ? label + (row.choice === "替班與整備" ? "＋整備" : "")
          : row.choice) +
        " · 立即 $" +
        row.cost +
        "\n店收 $" +
        row.revenue +
        " · 薪資 $" +
        row.wages +
        "\n期末 $" +
        row.cash;
      action(title, () => {
        if (!row.details) return;
        const lines = [
          title + " · 最低 $" + row.low,
          "各店每步只列一項停接原因，步道以起始連通性為準。",
        ];
        for (const d of row.details) {
          const reasons = Object.entries(d.blocked).map(
            ([label, n]) => label + " " + n / 10 + " 秒",
          );
          lines.push(
            location(d.p) +
              " · 收入 $" +
              d.earned +
              " · 期末庫存 " +
              d.stock +
              "\n" +
              (reasons.join("、") || "未見停接"),
          );
        }
        for (const step of row.steps)
          lines.push(
            (step.p === undefined ? "" : location(step.p) + " ") + step.text,
          );
        if (row.steps.some((s) => s.p !== undefined))
          lines.push("手動補貨會取消該站原補給單，檢修沿用門店規則。");
        reset(lines.join("\n"));
        action("比較其他方案", summary);
        if (row.steps.length)
          action("套用方案 $" + row.cost, () => {
            if (snapshot !== JSON.stringify(w))
              return reset("園況已變，請重新試算。");
            const next = prepareSites(w, role, row.choice);
            if (!next.draft || next.cost !== row.cost)
              return reset("方案已失效，未扣款。");
            apply(next.draft);
          });
      }).className = "deck";
    }
  }
  const fail = () => {
    close();
    reset("試算中斷，未扣款。");
    action("重新試算", run);
  };
  function run() {
    rows.length = 0;
    reset("門店試算 · 暫停中，未扣款");
    try {
      const worker = (task = new Worker(
        new URL(
          "./forecast.worker.js" + new URL(import.meta.url).search,
          import.meta.url,
        ),
        { type: "module" },
      ));
      worker.onerror = () => {
        if (task === worker) fail();
      };
      worker.onmessage = ({ data }) => {
        if (task !== worker) return;
        rows.push(data.row);
        if (rows.length === data.total) {
          close();
          summary();
        } else p.textContent = "門店試算 · " + rows.length + "/" + data.total;
      };
      worker.postMessage({ kind: "sites", world: w, role });
    } catch {
      fail();
    }
  }
  run();
  return close;
}
