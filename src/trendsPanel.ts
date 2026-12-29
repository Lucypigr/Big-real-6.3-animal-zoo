import {
  duration,
  lifetime,
  observe,
  periodNumber,
  timeline,
  type Period,
} from "./trends.ts";
import { policies, setPolicy } from "./alliance.ts";
import { parks, parkTitle } from "./profits.ts";
import { chapters } from "./expedition.ts";
import { fares, type World } from "./world.ts";

type Action = (
  label: string,
  run: () => void,
  active?: boolean,
) => HTMLButtonElement;
type View = "各園比較" | "營運趨勢" | "策略影響" | "生涯回顧" | "統計方式";
const signed = (v: number) => (v > 0 ? "+" + v : String(v));
const rating = (r: Period) => (r.left ? (r.stars / r.left).toFixed(1) : "—");
const paid = (r: Period) =>
  "入園 " + r.entered + " · 拒購 " + r.denied + " · 評價 " + rating(r);
const delta = (r: Period, prev?: Period) =>
  prev
    ? "較上期 · 淨額 " +
      signed(r.net - prev.net) +
      " · 入園 " +
      signed(r.entered - prev.entered) +
      " · 拒購 " +
      signed(r.denied - prev.denied)
    : "完整連續兩期後顯示差額";
const summary = (r: Period) =>
  "收支淨額 $" + r.net + " · 門票 $" + r.tickets + "\n" + paid(r);
function decisions(r: Period) {
  const lines = r.prices.flatMap((p, i) =>
    p.paid || p.lost
      ? [
          "$" +
            fares[i] +
            "　" +
            p.paid +
            " 購 · " +
            p.lost +
            " 拒 · 實收 $" +
            p.receipts,
        ]
      : [],
  );
  return [
    ...(lines.length ? lines : ["尚無有效報價"]),
    "增援 · 救護 " + r.rescue + " 件 · 考察 " + r.field + " 件",
    "加付 $" +
      (r.rescue + r.field) * 15 +
      " · 排定工時省 " +
      r.saved / 10 +
      " 秒",
  ].join("\n");
}
export function trendsPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  go: (next: string) => void,
  invalidate: () => void,
) {
  const section = p.parentElement!,
    all = parks(w);
  let monthly = false,
    index = all.indexOf(w),
    at: number | undefined,
    view: View = "各園比較",
    key = "",
    last = "";
  function update(f: () => void) {
    f();
    key = "";
    last = "";
    refresh();
  }
  function refresh() {
    const stamp = [
      w.time,
      view,
      index,
      monthly,
      at,
      w.cash,
      w.pricing.fee,
      w.district?.policy,
    ].join();
    if (last === stamp) return;
    last = stamp;
    const person = all[index],
      unit = monthly ? "月" : "日",
      n = (r: Period) => periodNumber(r, monthly),
      full = (r: Period) => r.to - r.from === duration(monthly);
    const data = all.map((x) => timeline(x, monthly)),
      periods = [...new Set(data.flatMap((a) => a.map(n)))].sort(
        (a, b) => a - b,
      );
    const period = at ?? periods.at(-1),
      i = periods.indexOf(period!),
      selected = data[index].find((x) => n(x) === period);
    const rows: string[] = [];
    if (!w.trends)
      rows.push(
        "策略年鑑 · 從啟用時記錄各園實際交易、離園評價及保育。",
        "各園依自己的天數比較，未到訪的分園不會自動推進。",
        "保留最近 60 個已結日、24 個已結月及生涯換章摘要。",
      );
    else if (view === "統計方式")
      rows.push(
        "每月 30 日，僅目前園區推進。未滿期或途中啟用標為部分。",
        "淨額含建造支出，扣除融資、園間撥款與沙盒補助。保育點增減排除園間轉帳。",
        "報價按原標價分組，收入按折扣後實收。拒購僅計超價。評價與教育按離園計。",
        "工時與同條件普通委託比較，未含停電。來客差異也受天候、展區、促銷等因素影響。",
      );
    else if (view === "生涯回顧") {
      const e = w.expedition!;
      rows.push("生涯 · 換章時保存啟用後的營運成果");
      e.history.forEach((score, j) => {
        const r = w.trends!.chapters.find((c) => c.stage === j)?.record;
        rows.push(
          chapters[j][0] +
            " · " +
            score +
            " 分\n" +
            (r ? summary(r) : "啟用前無營運紀錄"),
        );
      });
      rows.push("本章 · " + chapters[e.stage][0] + "\n" + summary(lifetime(w)));
    } else {
      rows.push(view + "　·　第 " + period + " " + unit);
      if (view === "各園比較") {
        data.forEach((a, j) => {
          const r = a.find((b) => n(b) === period);
          rows.push(
            parkTitle(all[j]) +
              (r
                ? (full(r) ? "" : " · 部分 " + (r.to - r.from) / 10 + " 秒") +
                  "\n" +
                  summary(r)
                : !a.length
                  ? " · 未啟用"
                  : n(a[0]) > period!
                    ? " · 啟用前或已逾期"
                    : " · 尚未到期"),
          );
        });
      } else if (!selected) rows.push(parkTitle(person) + " · 此期無紀錄");
      else {
        const r = selected,
          prev = data[index].find((v) => n(v) === period! - 1 && full(v));
        rows.push(
          parkTitle(person) +
            (person === w ? " · 目前園區" : "") +
            (full(r) ? "" : " · 部分"),
        );
        if (view === "策略影響") {
          rows.push(decisions(r));
          if (person === w)
            rows.push(
              "新門票 $" +
                w.pricing.fee +
                (w.district ? " · " + (w.district.policy ?? "平衡") : ""),
            );
        } else {
          rows.push(
            summary(r),
            delta(r, full(r) ? prev : undefined),
            "離園 " + r.left + " 人 · 學習 " + r.taught + " · 觀賞 " + r.views,
            "保育點 " +
              signed(r.points) +
              " · 事故 " +
              r.safety +
              " · 期末 " +
              r.species +
              " 種 · 最低健康 " +
              (r.health ?? "—"),
          );
          const series = data[index]
            .filter((v) => n(v) <= period! && full(v))
            .slice(-5);
          if (series.length > 1)
            rows.push(
              "完整期淨額 · 舊至新\n" + series.map((v) => v.net).join(" → "),
            );
        }
      }
    }
    const text = rows.join("\n");
    if (p.textContent !== text) p.textContent = text;
    const mode = [
      !!w.trends,
      view,
      index,
      monthly,
      i,
      periods.length,
      !!selected,
      w.pricing.fee,
      w.district?.policy,
    ].join();
    if (key === mode) return;
    key = mode;
    section.replaceChildren(p);
    section.scrollTop = 0;
    if (!w.trends)
      action(
        "啟用策略年鑑",
        () =>
          update(() => {
            invalidate();
            observe(w);
          }),
        true,
      );
    else {
      const open = (v: View) => {
        if (v !== view)
          action(v, () =>
            update(() => {
              view = v;
            }),
          );
      };
      if (view !== "統計方式" && view !== "生涯回顧") {
        if (i > 0)
          action("前一" + unit, () =>
            update(() => {
              at = periods[i - 1];
            }),
          );
        if (i + 1 < periods.length)
          action("下一" + unit, () =>
            update(() => {
              at = periods[i + 1];
            }),
          );
        if (at !== undefined)
          action("最新", () =>
            update(() => {
              at = undefined;
            }),
          );
        action(monthly ? "按日" : "按月", () =>
          update(() => {
            monthly = !monthly;
            at = undefined;
          }),
        );
        if (view === "各園比較")
          all.forEach((a, j) =>
            action("分析 " + parkTitle(a), () =>
              update(() => {
                index = j;
                view = "營運趨勢";
              }),
            ),
          );
        else if (all.length > 1)
          action("下一園", () =>
            update(() => {
              index = (index + 1) % all.length;
            }),
          );
        if (view === "策略影響" && person === w) {
          for (const fee of fares)
            action(
              "新票價 $" + fee,
              () =>
                update(() => {
                  invalidate();
                  w.pricing.fee = fee;
                }),
              w.pricing.fee === fee,
            );
          if (w.district)
            for (const policy of policies)
              action(
                "新委託 · " + policy,
                () =>
                  update(() => {
                    invalidate();
                    setPolicy(w, policy);
                  }),
                (w.district.policy ?? "平衡") === policy,
              );
        }
      }
      open("各園比較");
      if (view !== "各園比較") open("營運趨勢");
      open("策略影響");
      if (w.expedition?.mode === "生涯") open("生涯回顧");
      open("統計方式");
    }
    action("返回園區清單", () => go("分園"));
    action("返回營運", () => go("營運"));
  }
  refresh();
  return refresh;
}
