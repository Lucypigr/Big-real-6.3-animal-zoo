import type { World } from "./world.ts";
import { guide } from "./guide.ts";

const topics = [
  "調整視野",
  "連通步道",
  "引進動物",
  "補充飼料",
  "檢疫與康復",
  "接待遊客",
  "取得營收",
  "繁育後代",
  "研究與保育",
  "安全演練",
];
export type Training = {
  version: 1;
  page: number;
  zoom: boolean;
  feed: boolean;
  clear: boolean;
  skipped: number[];
  hidden: boolean;
};
export function begin(w: World) {
  w.training = {
    version: 1,
    page: 0,
    zoom: false,
    feed: false,
    clear: false,
    skipped: [],
    hidden: false,
  };
}
export function validTraining(w: World) {
  const t = w.training;
  if (t === undefined) return true;
  const page = (n: number) =>
    Number.isInteger(n) && n >= 0 && n < topics.length;
  return (
    !!t &&
    t.version === 1 &&
    page(t.page) &&
    [t.zoom, t.feed, t.clear, t.hidden].every((b) => typeof b === "boolean") &&
    Array.isArray(t.skipped) &&
    t.skipped.length <= topics.length &&
    t.skipped.every(page) &&
    new Set(t.skipped).size === t.skipped.length
  );
}
export function progress(w: World) {
  const t = w.training!,
    steps = guide(w);
  const station = w.institute;
  return [
    t.zoom,
    steps[0][0] && steps[1][0],
    steps[2][0],
    t.feed && steps[4][0],
    t.clear,
    w.views > 0,
    w.sales > 0 && w.tickets > 0,
    w.animals.some((a) => a.parents),
    !!station?.cases.some((n) => n.restored || n.admitted || n.lessons >= 5),
    !!w.watch?.report,
  ];
}
export function hint(w: World, i: number) {
  const c = w.institute?.current;
  switch (i) {
    case 0:
      return "關閉面板，按右側放大或縮小，再從更多回到實習手冊。若已達極限，改按另一方向。";
    case 1:
      return "建造 → 道路與圍欄，從入口鋪步道，連接觀景臺和茶屋。若道路中斷，先用地景降低高差或繞過池塘。";
    case 2:
      return "用圍欄、工作門圍出棲地，留池塘和食臺。動物 → 引進動物，選物種，點觀景臺前三格的適合地面。可用建造 → 園區藍圖 → 雙狐繁育園練習。";
    case 3:
      return "動物 → 餵食與治療 → 補料，點庫存不超過 10 份的食臺。若動物仍挨餓，在福利巡查檢查水岸和通路。";
    case 4:
      if (!w.institute && w.cash < 480)
        return "先開園並恢復計時，等門票與茶屋收入累積到 $480，再設研究站、救援赤狐並完成檢疫。可先聘補給員，留意食臺庫存。";
      return !w.institute
        ? "研究 → 圖鑑與研究 → 設置研究站。點選赤狐，委託救援。"
        : "圖鑑與研究 → " +
            (c ? c.species + " · " + c.phase : "赤狐 → 救援") +
            "。恢復計時，救援後委託檢疫，若待治療請委託康復。檢查耗材和水電。";
    case 5:
      return "營運 → 開園並恢復計時。若無觀賞，檢查步道能否通到觀景臺，移除遮擋視線的樹。";
    case 6:
      return "讓看完展覽的遊客到茶屋消費。若有門票但沒有茶資，降低票價、補足茶飲並確認通電。";
    case 7:
      return "動物 → 繁育與家譜，配對同種異性成體。生下幼體才完成。檢查空間、水源、營養及親緣。";
    case 8:
      return "圖鑑與研究 → 安置、合適放歸或移交保護區。也可為園內動物開設解說，讓五位遊客聽完。";
    default:
      return "安全中心 → 聘請保全 → 封園演練。需可連到步道的工作門及成體。等待撤離、修門和保全返回，再手動開園。";
  }
}
export function advancePage(w: World, skip = false) {
  const t = w.training!,
    passed = progress(w);
  if (!passed[t.page] && !skip) return false;
  if (skip && !passed[t.page] && !t.skipped.includes(t.page))
    t.skipped.push(t.page);
  if (t.page < topics.length - 1) t.page++;
  return true;
}
// Shortcuts only navigate. Completion is always derived from the park.
export function practice(w: World): [string, string] {
  switch (w.training!.page) {
    case 0:
      return ["練習鏡頭", ""];
    case 1:
      return w.animals.length || w.land.some((c) => c.type === "步道")
        ? ["前往建造", "建造"]
        : ["預覽雙狐繁育園", "狐園"];
    case 2:
      return ["前往引進", "照護"];
    case 3:
      return ["前往補料", "照護"];
    case 4:
      if (!w.institute && w.cash < 480) return ["前往營運", "營運"];
      return ["前往研究站", "圖鑑"];
    case 5:
      return ["前往營運", "營運"];
    case 6:
      return ["檢視茶屋", "茶屋調度"];
    case 7:
      return ["前往配對", "家譜"];
    case 8:
      return ["前往研究站", "圖鑑"];
    default:
      return ["前往安全中心", "安全中心"];
  }
}
export function handbook(
  w: World,
  p: HTMLElement,
  action: (s: string, fn: () => void) => HTMLButtonElement,
  back: () => void,
  close: () => void,
  navigate: (tab: string) => void,
  locate: (compact?:boolean, outer?:boolean) => void,
) {
  const t = w.training!;
  t.hidden = false;
  const section = p.parentElement!;
  function show() {
    section.replaceChildren(p);
    section.scrollTop = 0;
    const jump = action("", () => navigate(practice(w)[1]));
    action("現地指引", () => locate());
    const compact = action("小園逐格", () => locate(true));
    const wing = action("側翼小園", () => locate(true,true));
    const previous = action("前一課", () => {
      if (t.page > 0) t.page--;
      show();
    });
    previous.disabled = t.page === 0;
    const next = action("下一課", () => {
      advancePage(w);
      show();
    });
    const skip = action("跳過本課", () => {
      advancePage(w, true);
      show();
    });
    action("從頭重看", () => {
      t.page = 0;
      t.skipped = [];
      show();
    });
    action("回園練習", close);
    action("隱藏教學", () => {
      t.hidden = true;
      back();
    });
    refresh = () => {
      const pass = progress(w),
        i = t.page;
      wing.hidden = compact.hidden = (i !== 1 && i !== 2) || w.animals.length > 0;
      const text =
        "實習手冊　" +
        (i + 1) +
        " / " +
        topics.length +
        " · " +
        topics[i] +
        "\n" +
        (pass[i]
          ? "✓ 已達成"
          : t.skipped.includes(i)
            ? "已跳過 · 待實作"
            : "練習中") +
        "\n" +
        hint(w, i) +
        (compact.hidden ? "" : "\n小園逐格走入口中央。中央受阻可選側翼小園。每次沿用同一按鈕，點標記蓋一格，直到引進赤狐。") +
        "\n" +
        (pass.every(Boolean)
          ? "全課完成 · 園長實習結業"
          : "已達成 " +
            pass.filter(Boolean).length +
            " 課　待完成 " +
            topics.filter((_, j) => !pass[j]).join("、"));
      if (p.textContent !== text) p.textContent = text;
      const [label] = practice(w);
      if (jump.textContent !== label) jump.textContent = label;
      jump.hidden = pass[i];
      next.disabled = !pass[i] || i === topics.length - 1;
      skip.disabled = pass[i] || i === topics.length - 1;
    };
    refresh();
  }
  let refresh = () => {};
  show();
  return () => refresh();
}
