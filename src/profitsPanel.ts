import { x as gridX, z as gridZ } from "./board.ts";
import { N, type World } from "./world.ts";
import { openLedger } from "./finance.ts";
import {
  latest,
  parks,
  parkTitle,
  periods,
  portfolio,
  reconcileMonth,
} from "./profits.ts";
type Action = (
  name: string,
  run: () => void,
  on?: boolean,
) => HTMLButtonElement;
const money = (v: number) =>
  (v < 0 ? "−$" : "$") + Math.abs(v).toLocaleString("en-US");
const line = (name: string, value: number) => name + " " + money(value);
export function profitsPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  initialMonth = true,
  initialNumber?: number,
) {
  const section = p.parentElement!;
  let monthly = initialMonth,
    selected = initialNumber,
    park: World | undefined,
    view = "損益",
    lastTick = -1;
  let refresh = () => {};
  function show() {
    section.replaceChildren(p);
    section.scrollTop = 0;
    lastTick = -1;
    const unit = monthly ? "月" : "日";
    if (parks(w).some((a) => !a.finance))
      action("為未開帳園區開帳", () => {
        for (const x of parks(w)) openLedger(x);
        selected = undefined;
        show();
      });
    const prev = action("往前一" + unit, () => move(-1));
    const next = action("往後一" + unit, () => move(1));
    function move(d: number) {
      const list = periods(w, monthly),
        i = list.indexOf(selected ?? latest(w, monthly) ?? 0);
      selected = list[i + d];
      show();
    }
    action(monthly ? "按日比較" : "按月比較", () => {
      monthly = !monthly;
      selected = undefined;
      view = "損益";
      show();
    });
    action(
      "跟隨本園",
      () => {
        selected = undefined;
        show();
      },
      selected === undefined,
    );
    if (!park) {
      for (const a of parks(w))
        action("分析 " + parkTitle(a), () => {
          park = a;
          view = "損益";
          show();
        });
    } else {
      for (const name of [
        "損益",
        "成本",
        "設施",
        ...(monthly ? ["逐日核帳"] : []),
      ])
        action(
          name,
          () => {
            view = name;
            show();
          },
          view === name,
        );
      action("跨園總覽", () => {
        park = undefined;
        show();
      });
    }
    action("返回財務", back);
    const details = document.createElement("p");
    details.style.overflowWrap = "anywhere";
    section.append(details);
    refresh = () => {
      if (lastTick === w.time) return;
      lastTick = w.time;
      const periodsHere = periods(w, monthly);
      const n = selected ?? latest(w, monthly);
      const i = periodsHere.indexOf(n ?? 0);
      prev.disabled = i < 1;
      next.disabled = i < 0 || i === periodsHere.length - 1;
      if (!n || i < 0) {
        p.textContent = n
          ? "該期已超出保留期。請點跟隨本園。"
          : "尚無帳本。開帳後只記錄往後的交易，不回填過往收支。";
        details.textContent = "";
        return;
      }
      const portfolioData = portfolio(w, n, monthly);
      const text = [
        "第 " + n + " " + unit + " · " + (park ? parkTitle(park) : "跨園損益"),
      ];
      const more: string[] = [];
      if (!park) {
        for (const { park: a, data, reason } of portfolioData.rows) {
          text.push(
            (w === a ? "● " : "") +
              parkTitle(a) +
              " · " +
              (data
                ? data.full
                  ? "整期"
                  : (data.r.to - data.r.from) / 10 + " 秒 · 未滿期"
                : reason),
          );
          if (data)
            text.push(
              line("收", data.r.income) +
                "　" +
                line("支", data.r.delta("spent")) +
                "　" +
                line("淨", data.r.net),
            );
        }
        text.push(
          (portfolioData.complete
            ? "全園整期"
            : "已有帳目 " +
              portfolioData.count +
              "/" +
              portfolioData.rows.length) +
            " · " +
            line("合計淨額", portfolioData.net),
        );
        more.push(
          "● 目前園區。各園按自己的經營日曆對齊，未切入的園區暫停。只合計有帳目的園區，未滿期不外推。",
          "調撥、借還本金與沙盒補貼不計收支。" +
            line("本期調撥差額", portfolioData.transfers) +
            "，兩端可能在不同園齡入帳。",
          "每月 30 日，保留最近 12 月及 30 日。",
        );
      } else {
        const { data, reason } = portfolioData.rows.find(
          (a) => a.park === park,
        )!;
        if (!data) text.push(reason);
        else {
          const { r } = data,
            d = r.delta;
          text.push(
            (data.tail ? "進行中" : "已結帳") +
              " · " +
              (data.full ? "整期" : "未滿期") +
              " · " +
              (r.to - r.from) / 10 +
              " 秒",
          );
          if (view === "損益") {
            text.push(
              line("營業額", data.sales) +
                "　" +
                line("資助與捐款", data.outside),
              line("營運支出", data.operating) +
                "　" +
                line("營運差額", data.margin),
              line("工程與引進", data.investment) +
                "　" +
                line("回收", d("salvage")) +
                "　" +
                line("利息", d("interest")),
              line("收支淨額", r.net) +
                " · " +
                (data.comparison === undefined
                  ? "無整期可比"
                  : line("較上" + unit, data.comparison)),
              line("期初", r.opening) + " → " + line("期末", r.closing),
            );
            more.push(
              line("淨借入", data.principal) +
                "　" +
                line("淨撥入", data.transfers) +
                "　" +
                line("沙盒", data.sandbox),
              line("現金變動", r.change) +
                " · " +
                (r.change ===
                r.net + data.principal + data.transfers + data.sandbox
                  ? "已核對"
                  : "請核對來源"),
              "採收付制。營運差額含合約、研究補助及捐款；再扣工程、引進及利息，加回拆除回收，得到收支淨額。",
            );
          } else if (view === "成本") {
            text.push(line("營運支出", data.operating));
            if (data.top[1])
              text.push("最大項目 · " + line(data.top[0], data.top[1]));
            const rows = data.costs
              .filter((x) => x[1])
              .map(
                ([name, v]) =>
                  line(name, v) +
                  " · " +
                  (data.operating
                    ? Math.round((v / data.operating) * 100)
                    : 0) +
                  "%",
              );
            text.push(...rows.slice(0, 4));
            more.push(
              ...rows.slice(4),
              "基礎維護按地格固定計收。補貨依實際送達計價，值勤薪資隨班次變動。保全及獸醫薪資列在各自項目。",
            );
            if (r.register.partial)
              more.push("舊帳未拆出的定期維護包含在其他維護。");
          } else if (view === "設施") {
            const rows = r.register.rows;
            text.push(
              "地格直接差額 · 先看虧損處",
              (park.amenities
                ? "茶飲、鮮果、禮品、旅宿及衛生站"
                : "茶飲、禮品及旅宿") +
                "，扣該格補貨、禮品與旅宿聘金及直接整修。",
            );
            const lines = rows.map(
              (a) =>
                "(" +
                (gridX(a.p) + 1) +
                "," +
                (gridZ(a.p) + 1) +
                ") " +
                [
                  line("茶", a.sales),
                  line("禮", a.gifts),
                  line("宿", a.rooms),
                  ...(a.amenities ? [line("衛", a.amenities)] : []),
                ].join(" ") +
                "\n" +
                line("補貨", a.supplies) +
                " " +
                line("聘修", a.repairs + a.hiring) +
                " · " +
                line("差額", a.balance),
            );
            text.push(...(lines.length ? lines.slice(0, 2) : ["無逐格交易"]));
            more.push(
              ...lines.slice(2),
              line("未歸店收入", data.unlocated),
              "僅含當期可追溯交易，改建前後沿用同格。共用薪資、水電、建造及其他收入未分攤。",
            );
            if (r.register.partial)
              more.push("本期含舊帳，缺少逐店明細的金額不回填。");
          } else {
            const check = reconcileMonth(park, n)!;
            text.push(
              check.matches
                ? "月帳與 " + check.days.length + " 筆日帳相符"
                : check.complete
                  ? "日月收支不符"
                  : "日帳已部分到期，無法整月核對",
            );
            const lines = check.days.map(
              (a) =>
                "第 " +
                a.period +
                " 日　" +
                line("收", a.income) +
                " " +
                line("支", a.delta("spent")) +
                " " +
                line("淨", a.net),
            );
            text.push(...lines.slice(0, 3));
            more.push(...lines.slice(3));
          }
        }
      }
      const head = text.join("\n"),
        body = more.join("\n");
      if (p.textContent !== head) p.textContent = head;
      if (details.textContent !== body) details.textContent = body;
    };
    refresh();
  }
  show();
  return () => refresh();
}
