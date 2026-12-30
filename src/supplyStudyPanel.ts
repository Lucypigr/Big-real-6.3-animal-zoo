import { location } from "./plots.ts";
import {
  supplyOptions,
  projectionTicks,
  type Projection,
} from "./supplyStudy.ts";
import type { World } from "./world.ts";
export function studyPanel(
  w: World,
  p: HTMLElement,
  action: (text: string, fn: () => void) => HTMLButtonElement,
  apply: (next: World) => void,
  locate: (p: number) => void,
  back: () => void,
) {
  const snapshot = JSON.stringify(w),
    panel = p.parentElement!;
  let worker: Worker | undefined;
  const close = () => {
    worker?.terminate();
    worker = undefined;
  };
  const rows: Projection[] = [];
  function reset(text: string) {
    panel.replaceChildren(p);
    panel.scrollTop = 0;
    p.textContent = text;
  }
  function failed() {
    close();
    reset("補給試算未完成。原園和資金均未變動。");
    action("重新試算", run);
    action("返回通道檢查", back);
  }
  const health = (r: Projection) =>
    r.health === null ? "無動物" : "最低健康 " + r.health.toFixed(1);
  const summary = (r: Projection) =>
    r.name +
    " · $" +
    r.cost +
    "\n" +
    (r.empty.length ? "缺料 " + r.empty.length + " 臺" : "食臺未斷料") +
    " · " +
    health(r) +
    "\n卸貨 " +
    r.drops +
    " 次 · 期末 $" +
    r.cash +
    (r.depot
      ? "\n卸貨款 $" +
        r.depot.charges +
        " · 各臺缺料共 " +
        (r.depot.emptyTicks / 10).toFixed(1) +
        " 秒"
      : "");
  function compare() {
    reset(
      "補給比較 · " +
        projectionTicks(w) / 10 +
        " 秒\n維持目前" +
        (w.open ? "開園" : "休園") +
        "狀態起算。點選方案看位置和費用。" +
        (rows.length === 1 ? "目前沒有可負擔的改建或租車方案。" : ""),
    );
    action("返回通道檢查", back);
    rows.forEach((r, i) => {
      action(summary(r), () => detail(i)).className = "deck";
    });
  }
  function detail(i: number) {
    const r = rows[i];
    reset(
      summary(r) +
        (r.depot
          ? "\n" +
            (r.depot.auto ? "自動補訂" : "手動訂貨") +
            " · " +
            (r.depot.aid ? "缺貨互助" : "停派互助") +
            " · 調撥 " +
            r.depot.moved +
            " 趟\n各動物飢餓超過 90 共 " +
            (r.depot.hungry / 10).toFixed(1) +
            " 秒。保留在途訂單及派工。"
          : "") +
        "\n現金低點 $" +
        r.low +
        (r.subject ? " · " + r.subject : "") +
        "\n起始無通路 " +
        r.blocked.length +
        " 站" +
        (r.first !== undefined
          ? " · 首次缺料 " + (r.first / 10).toFixed(1) + " 秒"
          : "") +
        (r.doors.length
          ? "\n圍欄改工作門 " + r.doors.map(location).join("、")
          : "") +
        (r.rent ? "\n補給員回入口領車，保留在途訂單。" : "") +
        (i
          ? "\n現在扣 $" +
            r.cost +
            "，餘 $" +
            (w.cash - r.cost) +
            "。未來卸貨另計。"
          : ""),
    );
    action("返回比較", compare);
    if (i)
      action("採用方案 $" + r.cost, () => {
        if (JSON.stringify(w) !== snapshot) return back();
        const plan = supplyOptions(w)[i];
        if (
          !plan ||
          plan.name !== r.name ||
          plan.cost !== r.cost ||
          (r.depot &&
            (r.depot.auto !== plan.draft.depot?.auto ||
              r.depot.aid !== !!plan.draft.depot?.mutualAid)) ||
          plan.doors.join() !== r.doors.join()
        )
          return failed();
        apply(plan.draft);
      });
    for (const [tile, ticks] of r.empty)
      action(
        "定位食臺 " +
          location(tile) +
          " · 缺料 " +
          (ticks / 10).toFixed(1) +
          " 秒",
        () => locate(tile),
      );
  }
  function run() {
    close();
    rows.length = 0;
    reset("補給比較 · 園區已暫停\n正在用副本推演各方案的庫存、健康與收支…");
    action("取消試算", back);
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
        if (worker === task) failed();
      };
      task.onmessage = ({
        data,
      }: MessageEvent<{ total: number; row: Projection }>) => {
        if (worker !== task) return;
        if (!data.row || !data.total) return failed();
        rows.push(data.row);
        p.textContent =
          "補給比較 · 已完成 " +
          rows.length +
          " / " +
          data.total +
          "\n" +
          summary(data.row);
        if (rows.length === data.total) {
          close();
          compare();
        }
      };
      task.postMessage({ kind: "supply", world: w });
    } catch {
      failed();
    }
  }
  run();
  return close;
}
