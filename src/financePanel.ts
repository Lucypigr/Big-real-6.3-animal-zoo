import { x as gridX, z as gridZ } from "./board.ts";
import { profitsPanel } from "./profitsPanel.ts";
import { supportIncome } from "./funding.ts";
import type { World } from "./world.ts";
import { N } from "./world.ts";
import {
  borrow,
  dayTicks,
  emergency,
  installment,
  openLedger,
  relief,
  repay,
  statement,
  supplyReserve,
  terms,
} from "./finance.ts";

type Action = (
  label: string,
  run: () => void,
  active?: boolean,
) => HTMLButtonElement;
const money = (n: number) =>
  (n < 0 ? "−$" : "$") + Math.abs(n).toLocaleString("en-US");
const line = (a: string, b: number) => a + " " + money(b);
export function financePanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  pricing: () => void,
  study: () => void,
) {
  const panel = p.parentElement!;
  p.id = "finance";
  p.style.overflowWrap = "anywhere";
  let refresh = () => {};
  let notice = "";
  function reset() {
    panel.replaceChildren(p);
    panel.scrollTop = 0;
  }
  const update = (text: string) => {
    const value = (notice ? notice + "\n" : "") + text;
    if (p.textContent !== value) p.textContent = value;
  };
  function book(monthly: boolean, index = 0) {
    reset();
    notice = "";
    const follow = index === 0;
    const { tick } = (monthly ? w.finance!.months : w.finance!.days).at(
      -1 - index,
    )!;
    const prev = action("上一" + (monthly ? "月" : "日"), () =>
      book(monthly, index + 1),
    );
    const next = action("下一" + (monthly ? "月" : "日"), () =>
      book(monthly, index - 1),
    );
    action(monthly ? "切換日帳" : "切換月帳", () => book(!monthly));
    action("本期損益",()=>{
      const period=statement(w,monthly,index)?.period;
      refresh=profitsPanel(w,p,action,home,monthly,period);
    });
    action("返回財務", home);
    const details = document.createElement("p");
    details.style.overflowWrap = "anywhere";
    panel.append(details);
    refresh = () => {
      const history = monthly ? w.finance!.months : w.finance!.days;
      const current = follow
        ? history.length - 1
        : history.findIndex((r) => r.tick === tick);
      index = current < 0 ? history.length - 1 : history.length - 1 - current;
      const r = statement(w, monthly, index)!;
      const d = r.delta;
      prev.disabled = index === history.length - 1;
      next.disabled = index === 0;
      update(
        "第 " +
          r.period +
          (monthly ? " 月" : " 日") +
          (index ? " · 已結帳" : " · 進行中") +
          "　現金流 " +
          money(r.change) +
          "\n" +
          line("期初", r.opening) +
          " → " +
          line("期末", r.closing) +
          "\n" +
          line("門票", d("tickets")) +
          "　" +
          line("茶飲", d("sales")) +
          (w.amenities?"　"+line("公共衛生",d("amenities")):"")+
          (w.inns ? "　" + line("旅宿", d("rooms")) : "") +
          (w.docent ? "　" + line("現場導覽", d("education")) : "") +
          (w.retail ? "　" + line("禮品", d("gifts")) : "") +
          "　" +
          line("車船票", d("fares")) +
          "　" +
          line(w.balloon?"空中交通":"纜車", d("cable")) +
          "　" +
          line("回收", d("salvage")) +
          "\n" +
          (w.funding ? line("管理合約", d("management")) + "　" +
            line("研究資助", d("grants")) + "　" + line("捐款", d("donations")) + "\n" : "") +
          (w.expedition?.backing ? line("沙盒補貼", d("sponsored")) + "　" + line("週轉異動", d("float")) + "\n" : "") +
          line("撥入", d("received")) +
          "　" +
          line("撥出", d("sent")) +
          "\n" +
          line("支出", d("spent")) +
          "　" +
          line("收支淨額", r.net) +
          "\n" +
          line("借入", d("draws")) +
          "　" +
          line("還本", d("repayments")),
      );
      const detail = [
        "支出明細 · 含利息，還本另計",
        ...(w.campaign ? [line("物種招客", d("marketing"))] : []),
        ...(w.funding ? [line("簽約準備與捐款箱", d("outreach"))] : []),
        line("工程", d("construction")) + "　" + line("引進", d("animals")),
        line("手動醫療", d("care")) +
          "　" +
          line("獸醫", d("vet")) +
          "　" +
          line("補貨與宣傳", d("supplies")),
        line(w.inns || w.docent || w.cleaning ? "員工薪資及聘用" : w.retail ? "補給、維護及禮品人事" : w.personnel ? "補給與維護人事" : "補給薪資", d("wages")) + "　" + line("維護", d("maintenance")),
        line("防災", d("disaster")) +
          "　" +
          line("交通", d("transport")) +
          "　" +
          line("安全", d("safety")),
        line("科研", d("research")) + "　" + line("水電", d("utilities")),
        line("利息", d("interest")) + "　" + line("其他", r.unclassified),
        ...(r.sites.length
          ? [
              "\n各地格 · 茶飲收入／補貨支出",
              ...r.sites.map(
                (s) =>
                  "(" +
                  (gridX(s.p) + 1) +
                  ", " +
                  (gridZ(s.p) + 1) +
                  ")　" +
                  money(s.sales) +
                  " ／ " +
                  money(s.supplies),
              ),
            ]
          : []),
        "\n自開帳起記錄，首期可能不足整期。每 60 秒一日，每 30 日一月。保留最近 30 日與 12 月。",
      ].join("\n");
      if (details.textContent !== detail) details.textContent = detail;
    };
    refresh();
  }
  function proposal(amount: number) {
    reset();
    notice = "";
    const payments = Array.from(
      { length: 6 },
      (_, i) => amount / 6 + (amount - (i * amount) / 6) / 50,
    );
    action("確認借入 " + money(amount), () => {
      notice = borrow(w, amount) || "已撥款 " + money(amount);
      home();
    });
    action("取消借款", home);
    refresh = () =>
      update(
        "周轉貸款 " +
          money(amount) +
          " · 六期\n首期在 " +
          dayTicks / 10 +
          " 秒後，每期按剩餘本金收 2% 利息。\n前 3 期　" +
          payments.slice(0, 3).map(money).join("、") +
          "\n後 3 期　" +
          payments.slice(3).map(money).join("、") +
          "\n按期利息共 " +
          money((amount * 7) / 100) +
          "，撥款後現金 " +
          money(w.cash + amount) +
          "。\n自動扣款保留 " +
          money(supplyReserve) +
          " 補貨金。未足額則順延，收入回升後補扣，不加罰息。",
      );
    refresh();
  }
  function payment(all: boolean) {
    reset();
    notice = "";
    const old = w.finance!.loan!;
    const initial = old.balance;
    const { principal, interest, total } = installment(old, all);
    action("確認還款 " + money(total), () => {
      if (w.finance?.loan !== old || old.balance !== initial)
        notice = "帳款已更新，請重新確認";
      else
        notice =
          repay(w, all) ||
          "已付 " + money(total) + " · 其中利息 " + money(interest);
      home();
    });
    action("取消還款", home);
    refresh = () =>
      update(
        (all ? "全部結清" : "先繳一期") +
          " · " +
          line("應付", total) +
          "\n" +
          line("本金", principal) +
          "　" +
          line("本期利息", interest) +
          "\n" +
          line("餘款", w.cash - total + (w.expedition?.backing?.float ? interest : 0)) +
          "　" +
          line("剩餘本金", initial - principal) +
          (w.cash < total
            ? "\n還款還差 " + money(total - w.cash)
            : w.cash - total < supplyReserve
              ? "\n主動還款將動用補貨金。"
              : ""),
      );
    refresh();
  }
  function home() {
    reset();
    const loan = w.finance?.loan;
    const ledger = !!w.finance;
    if (!ledger)
      action("開立帳本", () => {
        openLedger(w);
        notice = "已開帳，從此刻開始記錄";
        home();
      });
    if (loan) {
      action("先繳一期", () => payment(false));
      action("全部結清", () => payment(true));
      const help = action("緊急周轉 +$600", () => {
        reset();
        notice = "";
        refresh = () =>
          update(
            "追加本金 " +
              money(relief) +
              "，本期到期日不變。利息依新餘額計算，每期多付 $12 利息至抵銷追加本金為止。每筆貸款僅一次。",
          );
        action("確認追加", () => {
          notice = emergency(w) || "周轉金已入帳";
          home();
        });
        action("取消追加", home);
        refresh();
      });
      help.dataset.relief = "";
      help.hidden = loan.extended || w.cash >= supplyReserve;
    } else
      for (const amount of terms)
        action("借款 " + money(amount), () => proposal(amount));
    if (ledger) {
      action("十天現金流",study);
      action("每日帳本", () => book(false));
      action("每月帳本", () => book(true));
    }
    action("跨園損益",()=>{refresh=profitsPanel(w,p,action,home)});
    action("門票設定", pricing);
    action("返回營運", back);
    refresh = () => {
      if (w.finance?.loan !== loan || !!w.finance !== ledger) {
        notice = "貸款已結清";
        home();
        return;
      }
      const intro =
        "園區財務　" +
        line("現金", w.cash) +
        "\n" +
        line(
          "累計收支",
          supportIncome(w) +
          (w.amenities?.income ?? 0) +
          (w.inns?.income ?? 0) +
          (w.docent?.income ?? 0) +
          (w.retail?.income ?? 0) +
          w.sales +
            w.tickets +
            (w.transport?.income ?? 0) +
            (w.boat?.income ?? 0) +
            (w.balloon?.income ?? 0) +
            (w.cable?.income ?? 0) +
            (w.salvage ?? 0) -
            w.spent,
        ) +
        " · 不含借還本金與園際調撥";
      if (!loan) {
        update(
          intro +
            "\n" +
            (ledger ? "目前無貸款。" : "借款同步開帳。") +
            "選擇金額查看六期還款表。",
        );
        return;
      }
      const { principal, interest, total } = installment(loan);
      const due = loan.due - w.time;
      const low = w.cash < supplyReserve && !loan.extended;
      const help = panel.querySelector<HTMLButtonElement>("[data-relief]");
      if (help) help.hidden = !low;
      update(
        intro +
          "\n" +
          line("未還本金", loan.balance) +
          "　" +
          Math.ceil(loan.balance / (loan.amount / 6)) +
          " 期\n" +
          line("下期應付", total) +
          "（" +
          line("本", principal) +
          "、" +
          line("息", interest) +
          "）\n" +
          (due > 0
            ? Math.ceil(due / 10) + " 秒後扣款，保留 $70。"
            : "順延中，現金達 " +
              money(total + supplyReserve) +
              " 自動扣款。") +
          (low
            ? "\n補貨金不足，可申請一次周轉。"
            : due <= 0
              ? "\n檢查門票與客流，降低固定支出。"
              : ""),
      );
    };
    refresh();
  }
  home();
  return () => refresh();
}
