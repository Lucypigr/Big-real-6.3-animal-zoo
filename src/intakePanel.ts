import {
  metrics,
  type IntakeReport,
  type IntakeComparison,
  type IntakeRow,
} from "./intakeStudy.ts";
import { location } from "./plots.ts";
import type { World, Species } from "./world.ts";
import type { Party } from "./admission.ts";

const sites = (r: IntakeRow) => r.places.map(location).join("、");
function summary(row: IntakeReport) {
  if (!row.cohort.length) return "原區無動物";
  const { lost, missed, low, wait } = metrics(row);
  return (
    "最低健康 " +
    low.toFixed(1) +
    " · " +
    (missed
      ? missed + " 隻未進食"
      : "最晚首餐 " + (wait / 10).toFixed(1) + " 秒") +
    (lost ? " · " + lost + " 隻離園" : "")
  );
}
export function intakePanel(
  w: World,
  species: Species,
  site: number,
  party: Party,
  head: HTMLElement,
  action: (name: string, fn: () => void, active?: boolean) => HTMLButtonElement,
  back: (p?: number) => void,
) {
  const section = head.parentElement!;
  const snapshot = JSON.stringify(w);
  let worker: Worker | undefined;
  function stop() {
    worker?.terminate();
    worker = undefined;
  }
  function reset(text: string) {
    section.replaceChildren(head);
    section.scrollTop = 0;
    head.textContent = text;
  }
  function leave() {
    back();
  }
  function failure() {
    stop();
    reset("取食比較中斷，沒有扣款。");
    action("再試一次", run);
    action("返回引進試算", leave);
  }
  function show(report: IntakeComparison) {
    const { selected, options, base } = report;
    function list() {
      reset(
        species +
          " · 引進後兩天（1× 120 秒）\n同區原有個體與新成體，按方案查看每隻動物。\n不引進 · " +
          summary(base),
      );
      action("返回引進試算", leave);
      action("查看原有個體", () => detail(base));
      for (const row of [selected, ...options]) {
        const btn = action(
          (row === selected ? "原選 " : "另選 ") +
            sites(row) +
            "\n" +
            summary(row),
          () => detail(row),
          row === selected,
        );
        btn.classList.add("deck");
      }
      const hint = document.createElement("small");
      hint.textContent =
        "最多另試四處。依離園數、未進食數、最低健康與最晚首餐排序。沿用目前開園、天氣與補給設定。";
      section.append(hint);
    }
    function detail(row: IntakeReport | IntakeRow) {
      const choice = "places" in row ? row : undefined;
      reset(
        (choice ? sites(choice) : "不引進") +
          "\n" +
          summary(row) +
          "\n全園最低現金 $" +
          row.minCash +
          " · 期末 $" +
          row.cash,
      );
      action("返回比較", list);
      if (choice)
        action(
          "預覽 " + sites(choice),
          () => {
            if (snapshot !== JSON.stringify(w)) return leave();
            back(choice.places[0]);
          },
          true,
        );
      const residents = new Set(w.animals.map((a) => a.id));
      for (const r of row.cohort) {
        const info = document.createElement("p");
        info.className = "key";
        info.textContent =
          (residents.has(r.id) ? "原有 " : "新增 ") +
          r.species +
          " " +
          r.id +
          " · " +
          r.meals +
          " 餐" +
          (r.firstMeal
            ? " · 首餐 " + (r.firstMeal / 10).toFixed(1) + " 秒"
            : " · 未進食") +
          "\n最高飢餓 " +
          r.peakHunger.toFixed(1) +
          " · 最高口渴 " +
          r.peakThirst.toFixed(1) +
          "\n健康 " +
          r.initial.toFixed(1) +
          " → 最低 " +
          r.low.toFixed(1) +
          (r.left ? " · 第 " + r.left / 10 + " 秒離園" : "");
        section.append(info);
      }
    }
    list();
  }
  function run() {
    reset("正在比較兩天取食 · 不影響目前園區");
    action("取消比較", leave);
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
        if (task === worker) failure();
      };
      task.onmessage = ({ data }) => {
        if (task !== worker) return;
        if (data.count) {
          head.textContent = "兩天取食 · 已試算 " + data.count + " 組";
          return;
        }
        stop();
        if (!data.result || JSON.stringify(w) !== snapshot) return failure();
        show(data.result);
      };
      task.postMessage({ kind: "intake", world: w, species, site, party });
    } catch {
      failure();
    }
  }
  run();
  return stop;
}
