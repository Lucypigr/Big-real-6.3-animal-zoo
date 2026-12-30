import {
  rotationOptions,
  remaining,
  prepare,
  type CashRow,
  type Policy,
} from "./cashStudy.ts";
import { location } from "./plots.ts";
import { supplyReserve } from "./finance.ts";
import type { World } from "./world.ts";

const money = (n: number) =>
  (n < 0 ? "−$" : "$") + Math.abs(n).toLocaleString("en-US");
const title = (p: Policy) =>
  "票價 $" +
  p.fee +
  (p.bins.length ? " · 加桶 " + p.bins.length + " 處" : "") +
  (p.shops.length ? " · 休店 " + p.shops.length + " 間" : "") +
  (p.shift ? " · 補給員" + p.shift : "");

export function cashPanel(
  w: World,
  head: HTMLElement,
  action: (s: string, f: () => void) => HTMLButtonElement,
  back: () => void,
  apply: (next: World) => void,
) {
  const panel = head.parentElement!,
    rows: CashRow[] = [];
  let worker: Worker | undefined,
    snapshot = "";
  const close = () => {
    worker?.terminate();
    worker = undefined;
  };
  function reset(msg: string) {
    panel.replaceChildren(head);
    panel.scrollTop = 0;
    head.textContent = msg;
  }
  function failed(msg = "試算中斷，未更動園區。") {
    close();
    reset(msg);
    action("重新試算", () => run());
    action("返回財務", back);
  }
  function compare() {
    const base = rows[0];
    const extra = remaining(w, rows);
    reset(
      "十天現金流 · " +
        (w.open ? "開園" : "休園，票價不會吸引新客") +
        " · 現金 " +
        money(w.cash) +
        "\n基準為目前設定。" +
        (extra.length
          ? "先比四種票價，再用原票價與期末現金最高的票價試算加桶、休店。"
          : "票價、加桶與休店組合已算完。") +
        "點方案查明細。",
    );
    action("返回財務", back);
    if (extra.length) action("補算其他票價組合", () => run(extra));
    for (const r of [base, ...rows.slice(1).sort((a, b) => b.end - a.end)]) {
      const b = action(
        (r === base ? "目前 · " : "") +
          title(r.plan) +
          "\n期末 " +
          money(r.end) +
          (r === base
            ? ""
            : " · 比目前 " +
              (r.end >= base.end ? "+" : "") +
              money(r.end - base.end)) +
          "\n最低 " +
          money(r.low) +
          (r.first !== null
            ? " · 出現赤字"
            : r.low < supplyReserve
              ? " · 補貨資金偏低"
              : "") +
          (r.health !== null && r.health < 90
            ? " · 健康 " + r.health.toFixed(1)
            : ""),
        () => detail(r),
      );
      b.className = "deck";
      b.dataset.cashPlan = String(rows.indexOf(r));
    }
  }
  function detail(r: CashRow) {
    const { bins, shops } = r.plan;
    const shifts = rotationOptions(w, r.plan, rows);
    reset(
      title(r.plan) +
        " · 未來十天" +
        (bins.length
          ? "\n增設分類桶 " +
            bins.map(location).join("、") +
            " · 設置費 " +
            money(r.cost)
          : "") +
        (shops.length
          ? "\n暫停禮品店 " +
            shops.map(location).join("、") +
            "，顧客會改道。從禮品店營運可復業。"
          : "") +
        "\n套用後 " +
        money(r.start) +
        " → 期末 " +
        money(r.end) +
        " · 低點 " +
        money(r.low) +
        (r.first === null
          ? ""
          : "\n首次赤字 " + (r.first / 10).toFixed(1) + " 秒") +
        "\n收入 " +
        money(r.income) +
        " · 門票 " +
        money(r.tickets) +
        " · 禮品 " +
        money(r.gifts) +
        " · 嫌貴 " +
        r.refused +
        " 人" +
        "\n支出 " +
        money(r.out) +
        "（含加桶） · 薪資 " +
        money(r.wages) +
        " · 補給 " +
        money(r.supplies) +
        " · 維護 " +
        money(r.maintenance) +
        "（含清運 " +
        money(r.cleaning) +
        "）" +
        "\n收支差 " +
        money(r.income - r.out) +
        " · 借還款淨額 " +
        money(r.credit) +
        " · 跨園 " +
        money(r.transfers) +
        " · 沙盒補貼 " +
        money(r.support) +
        "\n" +
        (r.health === null ? "無動物" : "最低健康 " + r.health.toFixed(1)) +
        " · 食臺缺料合計 " +
        (r.empty / 10).toFixed(1) +
        " 秒" +
        (r.plan.shift ? "\n採用後依員工班表輪休，可在營運調班。" : "") +
        "\n每 60 秒餘額\n" +
        r.days.map(money).join(" → ") +
        "\n套用只改上述設定，時間不快進。",
    );
    action("返回比較", compare);
    if (shifts.length) action("比較補給員班次", () => run(shifts));
    if (r !== rows[0])
      action("採用方案", () => {
        if (JSON.stringify(w) !== snapshot)
          return failed("園況已變，請重新試算。");
        const draft = prepare(w, r.plan);
        if (!draft || draft.cash !== r.start) return failed();
        apply(draft);
      });
  }
  function run(extra?: Policy[]) {
    close();
    if (extra && JSON.stringify(w) !== snapshot)
      return failed("園況已變，請重新試算。");
    snapshot = JSON.stringify(w);
    if (!extra) rows.length = 0;
    const prior = rows.length;
    reset("十天現金流 · 園區已暫停，正在試算票價…");
    action(
      "取消試算",
      extra
        ? () => {
            close();
            rows.length = prior;
            compare();
          }
        : back,
    );
    try {
      const task = new Worker(
        new URL(
          "./forecast.worker.js" + new URL(import.meta.url).search,
          import.meta.url,
        ),
        { type: "module" },
      );
      worker = task;
      task.onmessageerror = task.onerror = () => {
        if (worker === task) failed();
      };
      task.onmessage = ({ data }) => {
        if (worker !== task) return;
        if (data.done) {
          close();
          if (rows.length < 4) return failed();
          compare();
          return;
        }
        if (!data.row) return failed();
        rows.push(data.row);
        head.textContent =
          "十天現金流 · 已試算 " +
          (rows.length - prior) +
          (data.total ? " / " + data.total : "") +
          " 組\n" +
          title(data.row.plan) +
          " · 期末 " +
          money(data.row.end);
      };
      task.postMessage({ kind: "cashStudy", world: w, extra });
    } catch {
      failed();
    }
  }
  run();
  return close;
}
