import { hatchStatus } from "./hatch.ts";
import {
  enrollField, fieldFee, trainingStatus,
  standbyFee, toggleReserve, siteTeam, reservePay, supportsReserve,
  hired,
  roles,
  rates,
  setShift,
  paidSince,
  shiftStatus,
  pauseShift,
  rewardTeam, supportTeam, bonusCost,
  type Role,
} from "./shifts.ts";
import { shifts } from "./personnel.ts";
import type { World } from "./world.ts";
const taskLabel = (role: Role) =>
  role === "房務員" ? "退房結帳" : role === "售貨員" ? "收銀" :
  role === "保全" ? "巡查或結案" : role === "導覽員" ? "完課" : role === "果攤員" ? "協助取餐" :
  role === "獸醫" ? "診察" : role === "清潔員" ? "交運" : "送達";
type Action = (
  name: string,
  run: () => void,
  on?: boolean,
) => HTMLButtonElement;
export function shiftsPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  maintenance: () => void,
  clear: () => void,
  study: (r:"房務員"|"售貨員")=>void,
) {
  const section = p.parentElement!;
  let specialist = false, details = false;
  const h = w.vet?.clinic?.hatch;
  let role: Role | undefined,
    message = "";
  const update = () => {
    const s = w.time % 600;
    const text = [
      "員工班表 · " +
        (s < 300 ? "早班" : "晚班") +
        "剩 " +
        Math.ceil((300 - (s % 300)) / 10) +
        " 秒 · 現金 $" +
        w.cash,
      message,
    ];
    if (h && !role) text.push("復育專員 · " + (h.shift ?? "全天") + " · " + (hatchStatus(w) || "待命"));
    if (specialist) {
      text.push("每班 30 秒。園內培育委託先收費，含專員工資。未到班就在入口等候，已出發則完成工作後返站。",
        "停班期間可在圖鑑與研究轉回入口培育，保留工時，成功率改為 70%。");
    } else if (!role) {
      for (const r of roles)
        if (hired(w, r)) {
          const e = w.shifts?.[r];
          text.push(
            r +
              " · " +
              (e ? e.shift + " · " + shiftStatus(w, r) : "原規則") +
              (e?.morale ? " · 士氣 " + Math.floor(e.morale.points / 4) + "%" : "") +
              " · $" +
              rates[r] +
              "/10 秒",
          );
        }
      text.push(
        "點已聘職種排班。原規則不變，選班後改按出勤累計工時，每滿 10 秒發薪。職務開關另由各單位管理。",
        "維護員沿用員工管理。售貨員全店同班，每間開店各計一份薪資。",
      );
    } else {
      const e = w.shifts?.[role];
      text.push(
        role + " · " + (e?.shift ?? "原規則") + " · " + shiftStatus(w, role),
      );
      if (e)
        text.push(
          (e.reserve ? "正班疲勞 " : "疲勞 ") +
            Math.round(e.fatigue / 3) +
            "% · 出勤 " +
            e.worked / 10 +
            " 秒 · 已發 $" +
            paidSince(w, role),
        );
      const b = e?.reserve;
      if (b) {
        const state = b.active ? (e?.closing ? siteTeam(role) ? "收尾" : (shiftStatus(w,role)==="替班交接" ? "交接" : "返程") : "出勤") :
          !b.enabled ? "未啟用" : b.rest ? "休息" : b.morale?.recovering ? "恢復中" : "待命";
        text.push("替班" + state + " · 疲勞 " + Math.floor(b.fatigue / 3) +
          "% · 出勤 " + b.worked / 10 + " 秒 · 已發 $" + reservePay(w,role) +
          " · " + taskLabel(role) + " " + b.completed + " 次" + (b.rest ? " · 排休 " + Math.ceil(b.rest/10) + " 秒" : ""));
      }
      if (e && (!b || details) && supportsReserve(role))
        text.push((siteTeam(role)?"全店同班。每班分別累計各店工時，每滿 10 秒發薪。":"正班下班或休息時在入口交接，各自計薪。") + (role === "保全" ? "停班仍須救援。" : "停班雙方停派。"));
      if (e?.training) text.push("正班" + trainingStatus(e));
      if (b?.training) text.push("替班" + trainingStatus(b));
      const m = e?.morale;
      for (const [label, mood] of [[b ? "正班" : "", m], ["替班", b?.morale]] as const) {
        if (!mood) continue;
        const m = mood;
        const wait = m.last < 0 ? 0 : Math.ceil((600 - w.time + m.last) / 10);
        text.push(label + "士氣 " + Math.floor(m.points / 4) + (m.recovering ? "%（恢復中）" : "%") + " · 累計獎金 $" + m.awards * bonusCost +
          (wait > 0 ? " · 再等 " + wait + " 秒可發" : " · 獎金提升 20%，每 60 秒一次"));
      }
      if (!details) {
        if (!m && e && !b) text.push("士氣制持續生效，低於 40% 休至 60%。");
        if (!e) text.push("每滿 10 秒 $" + rates[role] + " · 早晚各 30 秒");
      } else {
        text.push(
          "每滿 10 秒 $" +
            rates[role] +
            "。早晚各 30 秒，疲勞滿 100% 後自動休息 6 秒。下班及班表休息停薪。",
          "下一刻生效，停派新工。完成在途任務並返回後才停薪。原有短休照付。",
        );
        if (supportsReserve(role)) {
          const task = taskLabel(role);
          text.push("耐力課按人計算。報名後出勤滿 10 秒且親自完成一次" + task +
            "，之後每 5 步出勤只累積 4 步疲勞。原有疲勞不變。");
        }
        if (b && role === "清潔員") text.push("共用清運車，交運後才換班。順收多站仍計一趟，每三趟在入口短休 4 秒。");
        if (b && !siteTeam(role)) text.push("正班與替班分開休息、計算士氣及獎金冷卻。共用裝備和職務技術，交接須等返站。");
        if (e) text.push("士氣制啟用後持續生效。疲勞達 80% 或收班返程會消耗士氣，低於 40% 停接新工，休至 60% 再派。");
        if (role === "保全")
          text.push("警報由在勤替班員處理，否則召回正班。全員返站結案後才交班，救援照付。下班期間門閂仍會磨損。");
        if (role === "房務員") text.push("全店同班，已訂床者退房後才下班。薪資合計各值勤門店。");
        if (role === "售貨員")
          text.push(
            "全店同班，服務完正在前往或排隊的顧客後休店。出勤列班次秒數，薪資合計各開店櫃員。",
          );
        if (role === "導覽員")
          text.push("在現場導覽開始路線。本輪走完才交接，遊客聽完才計一次完課。");
        if (role === "果攤員") text.push("到攤並協助交餐才計一次。交接空檔由遊客自助取餐。");
        if (role === "補給員")
          text.push("停班仍可排補給，巡迴車送完目前一站返程。");
      }
    }
    const value = text.filter(Boolean).join("\n");
    if (p.textContent !== value) p.textContent = value;
  };
  function show() {
    section.replaceChildren(p);
    section.scrollTop = 0;
    const r = role;
    if (specialist && h) {
      for (const shift of shifts) {
        const selected = (h.shift ?? "全天") === shift;
        action(shift, () => {
          h.shift = shift;
          clear();
          show();
        }, selected).setAttribute("aria-pressed", String(selected));
      }
      action("所有職種", () => { specialist = false; show(); });
    } else if (r) {
      for (const shift of shifts) {
        const selected = shift === w.shifts?.[r]?.shift;
        action(
          shift,
          () => {
            message = setShift(w, r, shift) || r + " · 已排" + shift;
            clear();
            show();
          },
          selected,
        ).setAttribute("aria-pressed", String(selected));
      }
      if (w.shifts?.[r])
        action(w.shifts?.[r]?.reserve ? "正班休息 6 秒" : "休息 6 秒", () => {
          message = pauseShift(w, r) || "已安排休息";
          clear();
          show();
        });
      const entry = w.shifts?.[r];
      if (entry) {
        if(siteTeam(r))action("門店試算",()=>study(r));
        if (supportsReserve(r)) {
          const b = entry.reserve;
          action(!b ? "增聘替班員 $" + standbyFee : b.enabled ? "暫停替班" : "恢復替班", () => {
            message = toggleReserve(w,r) || (entry.reserve?.enabled ? "已安排替班" : "已停派替班員");
            clear();
            show();
          });
        }
        if (entry.reserve) action("替班休息 6 秒", () => {
          message = pauseShift(w, r, true) || "已安排替班休息";
          clear();
          show();
        });
        for (const reserve of entry.reserve ? [false, true] : [false]) {
          const trainee = reserve ? entry.reserve : entry;
          if (supportsReserve(r) && !trainee?.training) {
            const person = reserve ? "替班" : "正班";
            action(person + "耐力課 $" + fieldFee, () => {
              if (!confirm(person + "在職訓練 $" + fieldFee + "，出勤滿 10 秒並完成一單後，疲勞累積減緩 20%。不影響另一班。")) return;
              message = enrollField(w,r,reserve) || person + "已報名";
              clear();
              show();
            });
          }
          const active = !!(reserve ? entry.reserve : entry)?.morale;
          const who = reserve ? "替班" : entry.reserve ? "正班" : "團隊";
          const label = active ? "發" + who + "獎金 $" + bonusCost :
            "啟用" + (entry.reserve ? who : "") + "士氣制";
          action(label, () => {
            message = active ? rewardTeam(w, r, reserve) || "已發" + who + "獎金" :
              supportTeam(w, r, reserve) || "已啟用" + who + "士氣制";
            clear();
            show();
          });
        }
      }
      action(details ? "收合規則" : "班表規則", () => {
        details = !details;
        message = "";
        show();
      }).setAttribute("aria-expanded", String(details));
      action("所有職種", () => {
        details = false;
        role = undefined;
        message = "";
        show();
      });
    } else {
      for (const job of roles)
        if (hired(w, job))
          action("排班 · " + job, () => {
            role = job;
            show();
          });
      if (h) action("排班 · 復育專員", () => { specialist = true; message = ""; show(); });
      action("維護員班次", maintenance);
    }
    action("返回營運", back);
    update();
  }
  show();
  return update;
}
