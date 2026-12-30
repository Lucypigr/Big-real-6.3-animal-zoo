import {
  type Challenge,
  validateChallenge,
  objectives,
} from "./customChallenge.ts";
import type { World } from "./world.ts";
import { catalog } from "./fauna.ts";
import { extinct } from "./institute.ts";
export const regions = [
  "長風草原",
  "霧溪林地",
  "雨冠盆地",
  "蘆灣濕地",
  "紅岩荒漠",
  "霜河寒帶",
  "星沙海岸",
  "浮島山地",
] as const;
export const chapters = [
  [
    "第一張門票",
    "林沅 · 把舊渡口改成能養活自己的小園。先讓遊客看到動物，再試著留人喝茶。",
    "八區藍圖一期 → 聘補給員 → 開園",
  ],
  [
    "霧溪野課",
    "許禾 · 社區想認識看得見的動物。挑選一個展區，讓講解有真實的觀察對象。",
    "設置研究站，在園內物種圖鑑開設解說。",
  ],
  [
    "原棲地來信",
    "卓青 · 一隻野生動物需要中途照護。即使展示有收益，康復後仍請讓牠回家。",
    "在圖鑑申請現代野生動物救援，完成檢疫與放歸。",
  ],
  [
    "育幼室的燈",
    "林沅 · 為下一代預留位置，食臺也要照顧到剛離開母親的幼獸。",
    "雙狐繁育園 → 聘補給員並開園 → 繁育與家譜配對。",
  ],
  [
    "不該放走的旅客",
    "卓青 · 合作保護區已經準備好。為滅絕物種重建棲地，不能讓牠進入現代野外。",
    "研究站發掘、考證、虛構培育、檢疫，再交給保護區。",
  ],
  [
    "兩個時代的潮汐",
    "許禾 · 讓飛鳥、水中居民與遠古動物各有家園。維持現金與健康，讓園區長久營運。",
    "八區藍圖分期擴建。調整門票並留足飼料。",
  ],
] as const;
export type Mode = "生涯" | "挑戰" | "沙盒";
export const aides = [
  "創作資金",
  "無限資金",
  "成果試用",
  "福利保護",
  "快速研究",
  "自然陣雨",
  "節育",
  "預防疾病",
  "安全門閂",
  "四季開局",
  "開放團客",
] as const;
export type Aid = (typeof aides)[number];
export type Expedition = {
  version: 1;
  custom?: Challenge;
  mode: Mode;
  stage: number;
  region: number;
  seed: number;
  rules: Aid[];
  backing?: import("./sandboxCash.ts").Backing;
  result?: "過關" | "逾時";
  finished?: number;
  score?: number;
  history: number[];
  best: number;
};
export const limits = [1500, 2100, 1100, 3600, 1800, 12500];
export const deadline = (e: Expedition) =>
  e.custom ? e.custom.seconds * 10 : limits[e.stage];
export function capital(e?: Expedition) {
  return e?.mode === "沙盒" && e.rules.includes("創作資金") ? 1000000 : 6000;
}
export function active(w: World, aid: Aid) {
  return w.expedition?.mode === "沙盒" && w.expedition.rules.includes(aid);
}
type Objective = [string, number, number];
export function tasks(w: World): Objective[] {
  const e = w.expedition;
  if (!e || e.mode === "沙盒") return [];
  if (e.custom) return objectives(w, e.custom);
  const rows: Objective[] = [];
  const cases = w.institute?.cases ?? [];
  const required = (name: string, now: number, target: number) =>
    rows.push([name, now, target]);
  const views = (n: number) => required("完成觀賞", w.views, n);
  const welfare = () =>
    required(
      "最低健康",
      w.animals.length
        ? Math.floor(Math.min(...w.animals.map((a) => a.health)))
        : 0,
      90,
    );
  const species = new Set(w.animals.map((a) => a.species));
  switch (e.stage) {
    case 0:
      views(8);
      required("茶屋營收", w.sales, 36);
      required("補給員在職", +w.staff, 1);
      welfare();
      break;
    case 1:
      required(
        "現場解說",
        cases.reduce((v, c) => v + c.lessons, 0),
        10,
      );
      required(
        "完成遊程的學員（最近 30 人）",
        w.reviews.filter((v) => v.learned).length,
        3,
      );
      welfare();
      break;
    case 2:
      required(
        "野生動物放歸",
        cases
          .filter((c) => !extinct(c.species) && c.species !== "錦鯉")
          .reduce((v, c) => v + c.restored, 0),
        1,
      );
      break;
    case 3:
      required("園內出生的子代", w.animals.filter((a) => a.parents).length, 1);
      views(10);
      welfare();
      break;
    case 4:
      required(
        "史前動物保護區交接",
        cases
          .filter((c) => extinct(c.species))
          .reduce((v, c) => v + c.restored, 0),
        1,
      );
      break;
    case 5:
      required("不同物種", species.size, 4);
      required("有史前居民", +Array.from(species).some(extinct), 1);
      required(
        "移動域",
        new Set(Array.from(species, (n) => catalog[n].domain)).size,
        3,
      );
      views(50);
      required("扣除借款後現金", w.cash - (w.finance?.loan?.balance ?? 0), 500);
      welfare();
      break;
  }
  return rows;
}
export function judge(w: World) {
  const e = w.expedition;
  if (!e || e.result || e.mode === "沙盒" || w.time % 10 !== 0) return;
  const limit = deadline(e);
  const success = tasks(w).every(([, value, goal]) => value >= goal);
  if (!success && (e.mode === "生涯" || w.time < limit)) return;
  e.result = success ? "過關" : "逾時";
  e.finished = w.time;
  e.score = success
    ? 100 +
      Math.max(0, Math.floor((limit - w.time) / 10)) +
      Math.min(
        100,
        Math.floor(Math.max(0, w.cash - (w.finance?.loan?.balance ?? 0)) / 100),
      )
    : 0;
  e.best = Math.max(e.best, e.score);
}
export function validExpedition(w: World) {
  const e = w.expedition;
  if (e === undefined) return true;
  const num = (x: number, max: number) =>
    Number.isSafeInteger(x) && x >= 0 && x <= max;
  if (
    !e ||
    e.version !== 1 ||
    !["生涯", "挑戰", "沙盒"].includes(e.mode) ||
    !num(e.stage, chapters.length - 1) ||
    !num(e.region, regions.length - 1) ||
    !num(e.seed, 0xffffffff) ||
    !Array.isArray(e.history) ||
    e.history.length !== (e.mode === "生涯" ? e.stage : 0) ||
    !e.history.every((s) => num(s, 1500) && s >= 100) ||
    !Array.isArray(e.rules) ||
    new Set(e.rules).size !== e.rules.length ||
    !e.rules.every((r) => aides.includes(r)) ||
    (e.mode !== "沙盒" && e.rules.length) ||
    !num(e.best, 1500)
  )
    return false;
  if (e.custom !== undefined) {
    if (e.mode !== "挑戰" || e.stage !== 0) return false;
    try {
      validateChallenge(e.custom);
    } catch {
      return false;
    }
  }
  if (e.result === undefined)
    return (
      e.finished === undefined &&
      e.score === undefined &&
      (e.mode !== "挑戰" || w.time < deadline(e))
    );
  if (
    e.mode === "沙盒" ||
    e.finished === undefined ||
    !num(e.finished, w.time) ||
    !e.finished ||
    e.finished % 10 ||
    e.score === undefined ||
    !num(e.score, e.best)
  )
    return false;
  return e.result === "逾時"
    ? e.mode === "挑戰" && e.finished === deadline(e) && e.score === 0
    : e.result === "過關" &&
        e.score >= 100 &&
        (e.mode === "生涯" || e.finished <= deadline(e));
}
