import {
  box,
  boxPrice,
  careFault,
  choices,
  eligible,
  earned,
  sampleGoal,
  sign,
  tenders,
  type Funding,
  type Tender,
} from "./funding.ts";
import { dayTicks } from "./finance.ts";
import type { World } from "./world.ts";
type Action = (
  name: string,
  run: () => void,
  on?: boolean,
) => HTMLButtonElement;
type Record = Funding["history"][number];
const fee = (t: Tender) =>
  "$" + tenders[t].cost + (t === "科普調查" ? " 及 2 份耗材" : "");
const criteria =
  "簽約起 60 秒，每秒抽查全園。無疏散、至少一隻動物，全部健康 ≥90、飢餓與口渴 ≤85 才合格。";
const progress = (a: Record) =>
  tenders[a.kind].description +
  " " +
  a.count +
  "/" +
  tenders[a.kind].goal +
  (a.kind === "救護安置" ? " 案" : " 人") +
  "\n照護合格 " +
  a.good +
  "/" +
  sampleGoal +
  " 次";
function result(a: Record) {
  const money = earned(a),
    d = tenders[a.kind];
  const missed = [
    a.good < sampleGoal ? "照護" : "",
    a.count < d.goal ? "件數或人次" : "",
  ].filter(Boolean);
  return (
    a.kind +
    " · " +
    (money ? "已入帳 $" + money : "未達標 · " + missed.join("、")) +
    "\n" +
    progress(a)
  );
}
export function fundingPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
) {
  const section = p.parentElement!;
  let refresh = () => {};
  const page = (read: () => string) => {
    section.replaceChildren(p);
    section.scrollTop = 0;
    refresh = () => {
      const text = read();
      if (p.textContent !== text) p.textContent = text;
    };
    refresh();
  };
  p.setAttribute("aria-live", "polite");
  function donate(note = "") {
    page(() => {
      const f = w.funding;
      return [
        "出口捐款箱 · " +
          (f?.box === undefined
            ? "未設置"
            : f.box
              ? "邀請捐 $" + f.box
              : "已暫停"),
        "只從離園遊客的剩餘預算收取，無消費能力或疏散時不收。每人最多一次。設置費 $" +
          boxPrice +
          "，之後調整免費。",
        "小額 $3 · 看過動物且至少四星\n教育 $8 · 學過解說或兩站結業，且五星",
        "小額 " +
          (f?.small ?? 0) +
          " 人 · 教育 " +
          (f?.major ?? 0) +
          " 人\n累計 $" +
          (f?.donations ?? 0) +
          " · 現金 $" +
          w.cash,
        note,
      ]
        .filter(Boolean)
        .join("\n");
    });
    for (const amount of [3, 8, 0] as const) {
      if (!amount && w.funding?.box === undefined) continue;
      action(
        !amount
          ? "暫停募款"
          : (w.funding?.box === undefined ? "設置 $" + boxPrice + " · " : "") +
              "邀請捐 $" +
              amount,
        () => {
          const error = box(w, amount);
          donate(error || "設定已生效");
        },
        amount === w.funding?.box,
      );
    }
    action("返回合約", () => home());
  }
  function past() {
    page(() => {
      const f = w.funding;
      return [
        "結算紀錄 · 最近 10 份",
        ...(f?.history.length
          ? [...f.history]
              .reverse()
              .map(
                (a) =>
                  "第 " +
                  Math.ceil((a.start + dayTicks) / dayTicks) +
                  " 日 · " +
                  result(a),
              )
          : ["尚無已到期合約"]),
        "各類累計 · 達標／簽約",
        ...choices.map(
          (t) =>
            t +
            "　" +
            (f?.totals[t].paid ?? 0) +
            "/" +
            (f?.totals[t].submitted ?? 0),
        ),
        "管理收入 $" +
          (f?.management ?? 0) +
          " · 研究資助 $" +
          (f?.grants ?? 0) +
          "\n準備與設置費 $" +
          (f?.outreach ?? 0),
      ].join("\n");
    });
    action("返回合約", () => home());
  }
  function offer(t: Tender) {
    const d = tenders[t];
    page(() =>
      [
        d.partner + " · " + t,
        "入帳 $" + d.income + " · 準備費 " + fee(t),
        d.description +
          " ≥" +
          d.goal +
          (t === "救護安置" ? " 案" : " 人") +
          "。另需照護合格至少 " +
          sampleGoal +
          " 次。",
        criteria,
        "每園同時一份，到期自動結算。未達標不付款，準備費與耗材不退，期滿可再接。",
        eligible(w, t) || "可簽約 · 現金 $" + w.cash,
      ].join("\n"),
    );
    action(
      "簽約 · " + fee(t),
      () => {
        const reason = sign(w, t);
        if (reason) return refresh();
        home();
      },
      true,
    );
    action("返回合約", () => home());
  }
  function home() {
    const initial = w.funding?.current;
    page(() => {
      const f = w.funding,
        a = f?.current,
        last = f?.history.at(-1);
      return [
        "合約與捐款 · 現金 $" + w.cash,
        ...(a
          ? [
              a.kind +
                " · 剩 " +
                Math.ceil((dayTicks - w.time + a.start) / 10) +
                " 秒 · 目標 $" +
                tenders[a.kind].income,
              progress(a),
              "目前 " + (careFault(w) || "照護合格"),
              a.good + 60 - Math.floor((w.time - a.start) / 10) < sampleGoal
                ? "合格次數已不足，到期可重接。"
                : criteria,
            ]
          : [
              last
                ? result(last)
                : "選擇委託查看條件與風險。每份 60 秒，簽約前已入園的訪客不計入。",
            ]),
        "出口捐款 $" +
          (f?.donations ?? 0) +
          " · " +
          (f?.box ? "每人邀請 $" + f.box : "未募款"),
      ].join("\n");
    });
    if (initial) {
      const update = refresh;
      refresh = () => {
        if (!w.funding?.current) return home();
        update();
      };
    } else
      for (const t of choices)
        action(t + " $" + tenders[t].income, () => offer(t));
    action("出口捐款箱", () => donate());
    action("結算紀錄", past);
    action("返回營運", back);
  }
  home();
  return () => refresh();
}
