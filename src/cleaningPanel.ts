import { sweepTicks } from "./staffSkill.ts";
import { shiftStatus } from "./shifts.ts";
import {assigned} from "./workzones.ts";
import {
  capacity,
  binCost,
  combineStops,
  dispatch,
  enableCleaning,
  installBin,
  price,
  recruitCleaner,
  removeBin,
  cleaningPayroll,
  status,
} from "./cleaning.ts";
import { label } from "./personnel.ts";
import type { World } from "./world.ts";
type Action = (
  title: string,
  run: () => void,
  on?: boolean,
) => HTMLButtonElement;
export function cleaningPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  focus: (tile?: number) => void,
) {
  const panel = p.parentElement!;
  let point: number | undefined,
    note = "",
    refresh = () => {};
  function update(msg: string) {
    note = msg;
    render();
  }
  function render() {
    panel.replaceChildren(p);
    panel.scrollTop = 0;
    const s = w.cleaning;
    if (!s) {
      p.textContent =
        "環境清潔\n啟用後，每杯茶飲、每件禮品、每份鮮果、每次公廁或飲水服務各產生一件垃圾。未設分類桶或桶滿時會落地。路過有 3 件以上散落垃圾的旅客，離園評價少一星。\n每園啟用一次，僅計算之後的消費。";
      action("啟用清潔計畫", () => update(enableCleaning(w)), true);
      action("返回營運", back);
      return;
    }
    const k = s.staff;
    const texts: Array<() => void> = [];
    refresh = () => {
      const layers = Object.values(w.cleaning!.sites);
      const state = w.cleaning!;
      const text = [
        "環境清潔 · 現金 $" + w.cash,
        "地面 " +
          layers.reduce((n, d) => n + d.loose, 0) +
          " · 桶內 " +
          layers.reduce((n, d) => n + d.sorted, 0) +
          " · 在途 " +
          ((state.staff?.sorted ?? 0) + (state.staff?.loose ?? 0)),
        "已交運 " +
          state.trips +
          " 趟 · 一般 " +
          state.disposed +
          " · 回收 " +
          state.recycled,
        (w.shifts?.清潔員 ? shiftStatus(w,"清潔員")+" · " : "") + (w.skills?.清潔員?.remaining
          ? (k?.duty ? "清運課程" : "停班暫停課程") + " · 剩 " + w.skills.清潔員.remaining/10 + " 秒"
          : status(state)) + (k ? " · 清掃 " + sweepTicks(w)/10 + " 秒" : "") +
          " · 聘薪 $" +
          cleaningPayroll(w) +
          " · 處理 $" +
          price(state),
        k && k.job !== null ? "作業站 · " + label(w,k.job) : "",
        k && (state.combine || state.extraStops) ?
          (state.combine ? "順路清運中" : "單站清運") + " · 累計順收 " + (state.extraStops ?? 0) + " 站" : "",
        point === undefined
          ? "地面有垃圾或桶內達 4 件自動出勤，每趟最多 8 件。一般 $5／件，分類 $2／件。每 10 秒薪資 $12，三趟休息 4 秒。"
          : label(w, point) +
            " · 地面 " +
            (state.sites[point]?.loose ?? 0) +
            " 件 · " +
            (state.sites[point]?.bin
              ? "桶內 " + state.sites[point].sorted + "/" + capacity
              : "未設分類桶") +
            (state.priority === point ? " · 下一站" : "") +
            "\n地面 ≥3 件，旅客路過評價少一星。桶滿溢出，清空後可移除。",
        note,
      ]
        .filter(Boolean)
        .join("\n");
      if (p.textContent !== text) p.textContent = text;
      for (const paint of texts) paint();
    };
    if (point === undefined) {
      if (!k) action("聘清潔員 $80", () => update(recruitCleaner(w)), true);
      else {
        action(k.duty ? "本趟後停班" : "恢復出勤", () => {
          k.duty = !k.duty;
          update("");
        });
        action(s.combine ? "改回單站清運" : "開啟順路清運", () =>
          update(combineStops(w,!s.combine) || (s.combine
            ? "回程未滿 8 件時，沿最短路線收取區內垃圾，未滿 4 件的桶也收。優先單可跨區。"
            : "已接工作會完成，之後每趟一站。")));
        action("跟隨清潔員", () => focus());
      }
      const sites = w.land.flatMap((c, i) =>
        c.type === "茶屋" || c.type === "禮品店" || w.amenities?.sites[i] ? [i] : [],
      );
      if (!sites.length) {
        const tip = document.createElement("p");
        tip.textContent = "先興建茶屋或禮品店，再設置分類桶。";
        panel.append(tip);
      }
      for (const i of sites) {
        const b = action(label(w, i), () => {
          point = i;
          update("");
        });
        texts.push(() => {
          const d = w.cleaning!.sites[i],
            title =
              label(w, i) +
              (assigned(w,"清潔員",i)?" · 地面 ":" · 區外 · 地面 ") +
              (d?.loose ?? 0) +
              (d?.bin ? " · 桶 " + d.sorted + "/" + capacity : "");
          if (b.textContent !== title) b.textContent = title;
        });
      }
      action("返回營運", back);
    } else {
      const i = point,
        bin = s.sites[i]?.bin;
      action(
        bin ? "移除分類桶" : "設分類桶 $" + binCost,
        () => update(bin ? removeBin(w, i) : installBin(w, i)),
        !bin,
      );
      action("優先清掃", () =>
        update(dispatch(w, i) || "已列為下一站，清潔員恢復出勤"),
      );
      action("前往現場", () => focus(i));
      action("返回清潔", () => {
        point = undefined;
        update("");
      });
    }
    refresh();
  }
  render();
  return () => refresh();
}
