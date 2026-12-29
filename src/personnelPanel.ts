import { installed } from "./incidents.ts";
import {assigned,resetWorkzone} from "./workzones.ts";
import {workzonePanel} from "./workzonePanel.ts";
import { crewRoute } from "./staffRoad.ts";
import { lessonPanel } from "./staffSkill.ts";
import { type World, gate,links } from "./world.ts";
import {
  inspectFence,
  fencePressure,
  label,
  workTime,
  working,
  dispatch,
  course,
  refill,
  recruit,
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
  focus: () => void,
) {
  const section = p.parentElement!;
  let message = "",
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
      render = workzonePanel(w,p,action,()=>open("值勤"));
      return;
    }
    if (page === "技能") {
      const lesson = lessonPanel(w, action, (s) => {
        message = s;
        render();
      });
      if (a && !a.trained && !a.course)
        action("在職培訓 $90", () => run(course(w), "維護員已排課"));
      action("返回值勤", () => open("值勤"));
      action("返回營運", back);
      render = () =>
        update(
          [
            "員工技能訓練　現金 $" + w.cash,
            lesson(),
            "維護員 " +
              (!a
                ? "尚未到職"
                : a.course
                  ? "上課剩 " + a.course / 10 + " 秒"
                  : a.trained
                    ? "檢修 1 秒 · 已結訓"
                    : "檢修 2 → 1 秒 · 上課 10 秒"),
            "入口上課，保留工單。停聘保留學程，警報優先救援。初訓後完成 3 站卸貨或 1 次巡查／救援可進階。",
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
    const k = a.staff;
    const brief = () =>
      [
        a.shift + " · " + (w.workzones?.維護員?"自訂分區":a.zone) + " · " + a.priority + "　$" + w.cash,
        a.status + (k.job === null ? "" : " · " + label(w, k.job)),
        (a.rest ? "已排休 " + a.rest / 10 + " 秒 · " : "") +
          (a.course ? "培訓剩 " + a.course / 10 + " 秒 · " : "") +
          "疲勞 " +
          Math.min(100, Math.floor(a.fatigue / 3)) +
          "% · 士氣 " +
          a.morale,
        "零件 " + a.stock + "/6　已修 " + a.repairs + "　外包 " + a.outsourced,
      ].join("\n");
    if (page === "圍欄" || page === "工單") {
      const fences = page === "圍欄";
      const rows = w.land.flatMap((c, i) => {
        if (fences ? c.type !== "圍欄" || w.watch?.sluice?.door === i : c.type !== "茶屋" && c.type !== "驛站" && c.type !== "禮品店")
          return [];
        const reachable = !!crewRoute(w,gate,(p)=>links(w,i).includes(p));
        const enroll = fences ? action("", () => {
          message = inspectFence(w, i) || label(w, i) +
            (a.fences?.[i] === undefined ? " 已停止巡檢" : " 已納入巡檢");
          render();
        }) : undefined;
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
              ? "\n巡檢 " + Object.keys(a.fences ?? {}).length + " 段 · 門閂加壓 +" + fencePressure(w) +
                "\n每 10 秒磨損 +1，" + (installed(w,"圍欄") ? "已防水，動物靠近再 +1。" : "雨天、動物靠近各再 +1。") + "8 起派工，12 可能破裂。聘保全後會封園救援，支出 $110。未通路需接步道或員工道。" +
                (rows.length ? "" : "\n園內尚無一般圍欄。")
              : "\n手動派工可跨區。8 次自動檢修，12 次故障改道。外包立即修好，不消耗零件。" +
            (rows.length ? "" : "\n請先建造茶屋、禮品店或驛站。")),
        );
        for (const { i, order, vendor, reachable, enroll } of rows) {
          const n = a.wear[i] ?? 0;
          if (enroll) {
            const enabled = a.fences?.[i] !== undefined;
            const caption = label(w,i) + (enabled ? " 停止巡檢" : reachable ? " 加入巡檢" : " 未通路");
            if (enroll.textContent !== caption) enroll.textContent = caption;
            enroll.hidden = !!n;
            enroll.disabled = !enabled && !reachable;
            order.hidden = !n;
          }
          const emergency = w.watch?.incident?.door === i;
          if (enroll && emergency) enroll.hidden = true;
          order.disabled = emergency;
          if (emergency) order.hidden = false;
          const text = emergency ? label(w,i) + " 保全處置中" :
            label(w, i) +
            " " +
            n +
            "/12" + (!assigned(w,"維護員",i)?" · 區外":"") +
            (n === 12 ? fences ? " 嚴重受損" : " 故障" : "") +
            " · " +
            (!reachable
              ? "步道未通"
              : k.job === i
                ? "已出勤"
                : a.queue.includes(i)
                  ? "撤單"
                  : n
                    ? "指定檢修"
                    : "良好");
          if (text !== order.textContent) order.textContent = text;
          vendor.hidden = emergency || !n || k.job === i;
        }
      };
    } else if (page === "排班") {
      render = () =>
        update(
          brief() +
            "\n每園日 60 秒，前後各半。現在第 " +
            Math.floor((w.time % 600) / 10) +
            " 秒 · " +
            (working(w) ? "排班中" : "未排班") +
            "。收班後完成在途工單並計薪至返回。故障先於區內偏好。",
        );
      for (const shift of shifts)
        action(
          shift,
          () => {
            a.shift = shift;
            run("", "已安排" + shift);
          },
          a.shift === shift,
        );
      for (const zone of districts)
        action(
          zone,
          () => {
            resetWorkzone(w,"維護員");
            a.zone = zone;
            run("", "派駐" + zone);
          },
          !w.workzones?.維護員 && a.zone === zone,
        );
      action("分區派工", () => open("分區"),!!w.workzones?.維護員);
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
            "\n故障 " +
            Object.values(a.wear).filter((n) => n === 12).length +
            " 處 · 指定待辦 " +
            a.queue.length +
            " 件\n" +
            (a.trained ? "熟練" : "一般") +
            " · 檢修 " +
            workTime(a) / 10 +
            " 秒 · 每 10 秒 $16，已付 $" +
            a.paid +
            "\n入口培訓 10 秒，檢修縮短 1 秒。疲勞滿回站休 6 秒，士氣低於 40 多需 1 秒。",
        );
      action("分區派工", () => open("分區"));
      action("技能訓練", () => open("技能"));
      action("圍欄巡檢", () => open("圍欄"));
      action("檢修工單", () => open("工單"));
      action("排班與工作區", () => open("排班"));
      action("跟拍維護員", focus);
      action("補充 3 組 $36", () => run(refill(w), "已補充零件"));
      action("安排休息", () => run(requestBreak(w), "返回入口休息"));
      if (!a.trained && !a.course)
        action("在職培訓 $90", () => run(course(w), "培訓只在班內進行"));
    }
    if (page !== "值勤") action("返回值勤", () => open("值勤"));
    action("返回營運", back);
    render();
  }
  show();
  return () => render();
}
