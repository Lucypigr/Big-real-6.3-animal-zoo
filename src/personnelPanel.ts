import { installed } from "./incidents.ts";
import {
  assigned,
  resetWorkzone,
  effectiveCrew,
  district,
  shareDistrict,
} from "./workzones.ts";
import { workzonePanel } from "./workzonePanel.ts";
import { crewRoute } from "./staffRoad.ts";
import { lessonPanel } from "./staffSkill.ts";
import { type World, gate, links } from "./world.ts";
import {
  toggleBackup,
  canCover,
  inspectFence,
  fencePressure,
  label,
  workTime,
  working,
  dispatch,
  course,
  refill,
  recruit,
  recruitPartner,
  reserved,
  claimed,
  requestBreak,
  outsource,
  shifts,
  districts,
  priorities,
} from "./personnel.ts";

type Action = (
  label: string,
  run: () => void,
  on?: boolean,
) => HTMLButtonElement;
export function personnelPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  focus: (id: number) => void,
) {
  const section = p.parentElement!;
  let second = false,
    message = "",
    page = "值勤",
    render = () => {};
  const clear = () => {
    section.replaceChildren(p);
    section.scrollTop = 0;
  };
  const update = (text: string) => {
    const s = [message, text].filter(Boolean).join("\n");
    if (p.textContent !== s) p.textContent = s;
  };
  const run = (issue: string, ok: string) => {
    message = issue || ok;
    show();
  };
  const open = (name: string) => {
    message = "";
    page = name;
    show();
  };
  p.setAttribute("aria-live", "polite");
  function show() {
    clear();
    const a = w.personnel;
    if (page === "分區") {
      render = workzonePanel(
        w,
        p,
        action,
        () => open("值勤"),
        a?.partner ? (second ? "維護乙" : "維護員") : undefined,
      );
      return;
    }
    if (page === "技能") {
      const lesson = lessonPanel(w, action, (s) => {
        message = s;
        render();
      });
      const trainee = second ? a?.partner : a;
      if (trainee && !trainee.trained && !trainee.course)
        action("在職培訓 $90", () => run(course(w, second), "維護員已排課"));
      action("返回值勤", () => open("值勤"));
      action("返回營運", back);
      render = () =>
        update(
          [
            "員工技能訓練　現金 $" + w.cash,
            lesson(),
            (second ? "維護乙 " : "維護員 ") +
              (!trainee
                ? "尚未到職"
                : trainee.course
                  ? "上課剩 " + trainee.course / 10 + " 秒"
                  : trainee.trained
                    ? "檢修 1 秒 · 已結訓"
                    : "檢修 2 → 1 秒 · 上課 10 秒"),
            "入口上課，保留工單。停聘保留學程，警報優先救援。初訓後完成 3 站卸貨、1 次巡查／救援或 2 趟清運可進階。",
          ].join("\n"),
        );
      render();
      return;
    }
    if (!a) {
      render = () =>
        update(
          "設施維護員　／　現金 $" +
            w.cash +
            "\n招募後接管禮品店並啟用茶屋、驛站耗損。每服務 1 人增加 1 點，8 點派工，12 點停業改道。內含 3 組零件，每在班 10 秒付 $16，停班仍需處理耗損，可外包維修。",
        );
      action(
        "招募維護員 $90",
        () => run(recruit(w), "已報到 · 全天值勤"),
        true,
      );
      action("分區派工", () => open("分區"));
      action("技能訓練", () => open("技能"));
      action("返回營運", back);
      render();
      return;
    }
    const m = second && a.partner ? a.partner : a;
    const k = m.staff;
    const role = second ? "維護乙" : "維護員";
    const zoneName = (r: "維護員" | "維護乙") =>
      (r === "維護乙" && !a.partnerZone ? "隨甲 · " : "") +
      (w.workzones?.[effectiveCrew(w, r)] ? "自訂分區" : district(w, r));
    const status = (who: typeof m) =>
      (who.covering ? "替班 · " : "") + who.status +
      (who.spare ? " · 攜備料" : "") +
      (who.staff.job === null ? "" : " · " + label(w, who.staff.job));
    const other = second ? a : a.partner;
    const brief = () =>
      [
        (a.partner ? (second ? "乙 " : "甲 ") : "") +
          m.shift +
          " · " +
          zoneName(role) +
          " · " +
          a.priority +
          "　$" +
          w.cash,
        status(m) +
          (other
            ? "\n" +
              (second ? "甲 " : "乙 ") +
              other.shift +
              " · " +
              zoneName(second ? "維護員" : "維護乙") +
              " · " +
              status(other)
            : ""),
        (m.rest ? "排休 " + m.rest / 10 + " 秒 · " : "") +
          (m.course ? "培訓剩 " + m.course / 10 + " 秒 · " : "") +
          "疲勞 " +
          Math.min(100, Math.floor(m.fatigue / 3)) +
          "% · 士氣 " +
          m.morale +
          (m.backup || m.covered ? " · 替班完成 " + (m.covered ?? 0) + " 件" : ""),
        "零件 " +
          a.stock +
          "/6 · 預留 " +
          reserved(a) +
          " · 已修 " +
          (a.repairs + (a.partner?.repairs ?? 0)) +
          " · 外包 " +
          a.outsourced,
      ].join("\n");
    if (a.partner && (page === "值勤" || page === "排班")) {
      for (const [i, name] of ["維護甲", "維護乙"].entries()) {
        action(
          name,
          () => {
            second = !!i;
            open(page);
          },
          second === !!i,
        );
      }
    }
    if (page === "圍欄" || page === "工單") {
      const fences = page === "圍欄";
      const rows = w.land.flatMap((c, i) => {
        if (
          fences
            ? c.type !== "圍欄" || w.watch?.sluice?.door === i
            : c.type !== "茶屋" && c.type !== "驛站" && c.type !== "禮品店"
        )
          return [];
        const reachable = !!crewRoute(w, gate, (p) => links(w, i).includes(p));
        const enroll = fences
          ? action("", () => {
              message =
                inspectFence(w, i) ||
                label(w, i) +
                  (a.fences?.[i] === undefined ? " 已停止巡檢" : " 已納入巡檢");
              render();
            })
          : undefined;
        const order = action("", () => {
          if (a.queue.includes(i)) {
            a.queue.splice(a.queue.indexOf(i), 1);
            message = "取消手動派工，仍按工作區自動派工";
          } else message = dispatch(w, i) || "已指定工單 · 優先於自動派工";
          render();
        });
        const vendor = action("外包檢修 $40", () => {
          message = outsource(w, i) || label(w, i) + " 已由外包維修";
          render();
        });
        return [{ i, order, vendor, reachable, enroll }];
      });
      render = () => {
        update(
          brief() +
            (fences
              ? "\n巡檢 " +
                Object.keys(a.fences ?? {}).length +
                " 段 · 門閂加壓 +" +
                fencePressure(w) +
                "\n每 10 秒磨損 +1，" +
                (installed(w, "圍欄")
                  ? "已防水，動物靠近再 +1。"
                  : "雨天、動物靠近各再 +1。") +
                "8 起派工，12 可能破裂。聘保全後會封園救援，支出 $110。未通路需接步道或員工道。" +
                (rows.length ? "" : "\n園內尚無一般圍欄。")
              : "\n手動派工可跨區。8 次自動檢修，12 次故障改道。外包立即修好，不消耗零件。" +
                (rows.length ? "" : "\n請先建造茶屋、禮品店或驛站。")),
        );
        for (const { i, order, vendor, reachable, enroll } of rows) {
          const n = a.wear[i] ?? 0;
          if (enroll) {
            const enabled = a.fences?.[i] !== undefined;
            const caption =
              label(w, i) +
              (enabled ? " 停止巡檢" : reachable ? " 加入巡檢" : " 未通路");
            if (enroll.textContent !== caption) enroll.textContent = caption;
            enroll.hidden = !!n;
            enroll.disabled = !enabled && !reachable;
            order.hidden = !n;
          }
          const emergency = w.watch?.incident?.door === i;
          if (enroll && emergency) enroll.hidden = true;
          order.disabled = emergency || claimed(a, i);
          if (emergency) order.hidden = false;
          const lead = assigned(w, "維護員", i);
          const support = a.partner && assigned(w, "維護乙", i);
          const coverage = a.partner
            ? lead
              ? support
                ? " · 甲乙區"
                : " · 甲區"
              : support
                ? " · 乙區"
                : " · 兩人區外"
            : lead
              ? ""
              : " · 區外";
          const text = emergency
            ? label(w, i) + " 保全處置中"
            : label(w, i) +
              " " +
              n +
              "/12" +
              coverage +
              (n === 12 ? (fences ? " 嚴重受損" : " 故障") : "") +
              " · " +
              (!reachable
                ? "步道未通"
                : claimed(a, i)
                  ? (a.partner ? (a.staff.job === i ? "甲" : "乙") : "") +
                    "已出勤"
                  : a.queue.includes(i)
                    ? "撤單"
                    : n
                      ? "指定檢修"
                      : "良好");
          if (text !== order.textContent) order.textContent = text;
          vendor.hidden = emergency || !n || claimed(a, i);
        }
      };
    } else if (page === "排班") {
      render = () =>
        update(
          brief() +
            (m.backup ? (canCover(w, second) ? "\n可替班 · 自動接手對方區域，同分先修本區" : "\n替班待命 · 須本人當班且同事離勤") : "") +
            "\n每園日 60 秒，前後各半。現在第 " +
            Math.floor((w.time % 600) / 10) +
            " 秒 · " +
            (working(w, m) ? "排班中" : "未排班") +
            "。收班後完成在途工單並計薪至返回。故障先於區內偏好。\n連站每趟最多兩單，有餘料才攜帶第二組。下班或疲勞滿就返站。",
        );
      if (a.partner) {
        action(m.backup ? "停止跨區替班" : "啟用跨區替班", () => {
          const issue = toggleBackup(w, second);
          run(issue, m.backup ? "已啟用 · 同事下班、休息或受訓時可代修" : "已停止 · 在途工單照常完成");
        }, !!m.backup).setAttribute("aria-pressed", String(!!m.backup));
      }
      action(m.paired ? "改為單站檢修" : "啟用連站檢修", () => {
        if (m.paired) delete m.paired;
        else m.paired = true;
        run("", m.paired ? "下次出發可攜備料" : "完成在手工單後返站");
      });
      for (const shift of shifts)
        action(
          shift,
          () => {
            m.shift = shift;
            run("", "已安排" + shift);
          },
          m.shift === shift,
        );
      if (second)
        action(
          "跟隨甲區域",
          () => {
            shareDistrict(w);
            run("", "已恢復跟隨甲");
          },
          a.partnerZone === undefined,
        );
      for (const zone of districts)
        action(
          zone,
          () => {
            resetWorkzone(w, role);
            if (second) a.partnerZone = zone;
            else a.zone = zone;
            run("", "派駐" + zone);
          },
          !w.workzones?.[role] && (second ? a.partnerZone : a.zone) === zone,
        );
      action("分區派工", () => open("分區"), !!w.workzones?.[role]);
      for (const priority of priorities)
        action(
          priority,
          () => {
            a.priority = priority;
            run("", priority);
          },
          a.priority === priority,
        );
    } else {
      render = () =>
        update(
          brief() +
            (a.partner
              ? "\n可各自分區與排班，共用優先順序與零件。"
              : "\n增聘乙可同時出勤，每人每 10 秒 $16。") +
            "\n故障 " +
            Object.values(a.wear).filter((n) => n === 12).length +
            " 處 · 指定待辦 " +
            a.queue.length +
            " 件\n" +
            (m.trained ? "熟練" : "一般") +
            " · 檢修 " +
            workTime(m) / 10 +
            " 秒 · 每 10 秒 $16，已付 $" +
            m.paid +
            "\n入口培訓 10 秒，檢修縮短 1 秒。疲勞滿回站休 6 秒，士氣低於 40 多需 1 秒。",
        );
      action("分區派工", () => open("分區"));
      if (!a.partner)
        action("增聘維護乙 $90", () => {
          const error = recruitPartner(w);
          if (!error) second = true;
          run(error, "維護乙到職 · 全天值勤");
        });
      action("技能訓練", () => open("技能"));
      action("圍欄巡檢", () => open("圍欄"));
      action("檢修工單", () => open("工單"));
      action("排班與工作區", () => open("排班"));
      action("跟拍維護員", () => focus(k.id));
      action("補充 3 組 $36", () => run(refill(w), "已補充零件"));
      action("安排休息", () => run(requestBreak(w, second), "返回入口休息"));
      if (!m.trained && !m.course)
        action("在職培訓 $90", () =>
          run(course(w, second), "培訓只在班內進行"),
        );
    }
    if (page !== "值勤") action("返回值勤", () => open("值勤"));
    action("返回營運", back);
    render();
  }
  show();
  return () => render();
}
