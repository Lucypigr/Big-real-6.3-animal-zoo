import {
  metrics,
  shores,
  type IntakeReport,
  type IntakeComparison,
  type IntakeRow,
} from "./intakeStudy.ts";
import { location } from "./plots.ts";
import { catalog, type World, type Species } from "./world.ts";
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
  back: (p?: number, side?: number, second?: number) => void,
  expand = false,
  second?: number,
  split = false,
) {
  const land = catalog[species].domain === "陸地";
  const title = (r: IntakeRow) =>
    r.side === undefined
      ? sites(r)
      : shores[r.side] + (land ? "側優先 · 合計 $" : "岸 · 合計 $") + r.cost;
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
          (split
            ? " · 分開落腳（兩天）\n雌、雄各靠近不同食臺，仍可自由移動。"
            : expand
              ? (land ? " · 擴欄 " : " · 擴池 ") +
                report.gap +
                (land
                  ? " 格，試算兩天\n先建新欄再拆舊欄。指定側不足時由其他側補足。"
                  : " 格，試算兩天\n優先沿指定岸向擴建，相同範圍只列一次。")
              : " · 引進後兩天（1× 120 秒）\n同區原有個體與新成體，按方案查看每隻動物。") +
          "\n不引進 · " +
          summary(base),
      );
      action("返回引進試算", leave);
      action("查看原有個體", () => detail(base));
      for (const row of [selected, ...options]) {
        const btn = action(
          (expand
            ? row === selected
              ? "只引進 "
              : ""
            : row === selected
              ? "原選 "
              : "另選 ") +
            title(row) +
            "\n" +
            summary(row),
          () => detail(row),
          row === selected,
        );
        btn.classList.add("deck");
      }
      if (report.issues?.length) {
        const errors = document.createElement("p");
        errors.textContent = report.issues.join("\n");
        section.append(errors);
      }
      const hint = document.createElement("small");
      hint.textContent =
        (expand ? "不另預留新子代空間。" : "最多另試四處。") +
        "依離園數、未進食數、最低健康與最晚首餐排序。沿用目前開園、天氣與補給設定。";
      section.append(hint);
    }
    function detail(row: IntakeReport | IntakeRow) {
      const choice = "places" in row ? row : undefined;
      reset(
        (choice
          ? title(choice) +
            (choice.expansion
              ? "\n新增 " + choice.expansion.map(location).join("、")
              : "")
          : "不引進") +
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
          "預覽 " +
            (choice.side === undefined
              ? sites(choice)
              : shores[choice.side] + (land ? "側擴欄" : "岸擴池")),
          () => {
            if (snapshot !== JSON.stringify(w)) return leave();
            back(choice.places[0], choice.side, choice.places[1]);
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
      task.postMessage({
        kind: "intake",
        world: w,
        species,
        site,
        party,
        expand,
        second,
        split,
      });
    } catch {
      failure();
    }
  }
  run();
  return stop;
}
