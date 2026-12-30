import { onShift, shiftStatus } from "./shifts.ts";
import { type World, x, z } from "./world.ts";
import { establish } from "./institute.ts";
import { plate } from "./fieldGuide.ts";
import {
  atBase,
  attendance,
  duty,
  dwell,
  guidePayroll,
  planGuide,
  prepare,
  recruitGuide,
  toggleFinish,
} from "./docent.ts";
type Action = (
  name: string,
  run: () => void,
  on?: boolean,
) => HTMLButtonElement;
const coord = (p: number) => x(p) + 1 + "," + (z(p) + 1);
export function guideStatus(w: World) {
  const s = w.docent!,
    k = s.staff;
  if (w.watch?.incident) return "警報停課 · 解除後手動出勤";
  if (k.job === null && !atBase(s)) return "步行返回入口";
  if (!onShift(w,"導覽員")) return shiftStatus(w,"導覽員");
  if (!s.books) return "缺教材 · 請加印";
  if (!s.duty) return "入口待命";
  if (s.rest) return "入口休息 · " + Math.ceil(s.rest / 10) + " 秒";
  if (k.job === null) return "準備出發";
  if (s.extension) return s.extension.until===w.time ? "末堂結束 · 準備離站" :
    "末堂延時 · 遊客 #" + s.extension.guest + " · 剩 " + (s.extension.until-w.time)/10 + " 秒";
  if (s.arrived === undefined) return "前往觀景臺 " + coord(k.job);
  return (
    "解說站 " +
    coord(k.p) +
    " · 剩 " +
    Math.ceil((dwell(s) - w.time + s.arrived) / 10) +
    " 秒"
  );
}
export function docentPanel(
  w: World,
  p: HTMLElement,
  action: Action,
  back: () => void,
  follow: () => void,
  clear: () => void,
) {
  const parent = p.parentElement!;
  let refresh = () => {},
    note = "";
  const update = (message: string) => {
    if (p.textContent !== message) p.textContent = message;
  };
  function apply(error: string) {
    if (!error) clear();
    note = error;
    render();
  }
  function render() {
    parent.replaceChildren(p);
    parent.scrollTop = 0;
    const s = w.docent;
    if (!s) {
      refresh = () =>
        update(
          [
            "現場導覽 · $" + w.cash,
            "導覽員沿步道及員工道前往觀景臺，陪同隊首遊客完整觀察動物，再依現場物種授課。每人限一次。",
            "聘金含 8 份教材。出勤每 10 秒 $14，每滿一輪休息 3 秒。可選公益場或每人 $6。",
            note,
          ]
            .filter(Boolean)
            .join("\n"),
        );
      if (!w.institute)
        action("設置研究站 $260", () => apply(establish(w)), true);
      else action("聘導覽員 $100", () => apply(recruitGuide(w)), true);
    } else {
      const change = (run: () => string) => () => apply(run());
      const start = action(
        s.duty ? "停止導覽" : "開始導覽",
        change(() => duty(w)),
        true,
      );
      action("跟隨導覽員", follow);
      action(
        "加印 8 份 $24",
        change(() => prepare(w, "教材")),
      );
      action(
        s.fee ? "改為公益場" : "改為收費 $6",
        change(() => prepare(w, "改價")),
      );
      action(s.finish ? "改回準時離站" : "講完本堂再離站", change(()=>toggleFinish(w)), !!s.finish);
      if (!s.trained)
        action(
          "進階培訓 $65",
          change(() => prepare(w, "訓練")),
        );
      for (const [i, c] of w.land.entries())
        if (c.type === "觀景臺")
          action(
            (s.stops.includes(i) ? "移除" : "加入") + "觀景臺 " + coord(i),
            change(() => planGuide(w, i)),
            s.stops.includes(i),
          );
      refresh = () => {
        const a = w.docent!,
          last = a.last;
        start.textContent = a.duty ? "停止導覽" : "開始導覽";
        update(
          [
            "現場導覽 · " + (w.shifts?.導覽員?.reserve?.active ? "替班 · " : "") + guideStatus(w),
            "路線 " +
              (a.stops.map(coord).join(" → ") || "請指定一至三座觀景臺"),
            (a.fee ? "每人 $6" : "公益場") +
              " · 教材 " +
              a.books +
              " · 完課 " +
              attendance(a) +
              " 人",
            "收入 $" +
              a.income +
              " · 聘薪 $" +
              guidePayroll(w) +
              " · 現金 $" +
              w.cash,
            a.finish ? "末堂只等當前隊首，最長延時 3.5 秒，照常計薪。停班返站後可更改。" : "準時離站 · 停班返站後可選講完本堂。",
            note,
            last
              ? "上堂課 · " +
                last +
                "\n" +
                plate(last).era +
                " · " +
                plate(last).description
              : "",
            "各站停留 " +
              dwell(a) / 10 +
              " 秒" +
              (!a.trained ? "，培訓後 24 秒" : "") +
              "。完整觀賞才付費，缺教材或警報自動返程，停止導覽會中斷本堂。回入口後可補教材或調價，停班可改路線。每物種每 5 次解說獲 1 保育點。",
          ]
            .filter(Boolean)
            .join("\n"),
        );
      };
    }
    action("返回營運", back);
    refresh();
  }
  render();
  return () => refresh();
}
