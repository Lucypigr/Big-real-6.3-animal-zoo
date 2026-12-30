// Only visits observed from admission through departure enter the rolling sample.
export type Visit = {
  fieldCourse?: true;
  guided?: import("./world.ts").Species;
  gift?: import('./gift.ts').Product;
  giftWait?: number;
  donation?: 3 | 8;
  rested?: true;
  lodged?: 18 | 28;
  dirty?: true;
  discomfort?: boolean;
  evacuated?: boolean;
  learned?: boolean;
  entered: number;
  views: number;
  favorite: boolean;
  tea: boolean;
  deckWait: number;
  teaWait: number;
};
export type Review = Visit & { left: number };
export const sampleSize = 30;
export const startVisit = (entered: number): Visit => ({
  entered,
  views: 0,
  favorite: false,
  tea: false,
  deckWait: 0,
  teaWait: 0,
});
export function completeVisit(reviews: Review[], visit: Visit, left: number) {
  reviews.push({ ...visit, left });
  if (reviews.length > sampleSize) reviews.shift();
}
const count = (v: number) => Number.isSafeInteger(v) && v >= 0;
export function validVisit(v: Visit, at: number) {
  return (
    !!v &&
    (v.evacuated === undefined || v.evacuated === true) &&
    (v.dirty === undefined || v.dirty === true) &&
    (v.rested === undefined || v.rested === true) &&
    (v.lodged === undefined || (v.rested === true && v.views>0 && (v.lodged===18||v.lodged===28))) &&
    (v.discomfort === undefined || typeof v.discomfort === "boolean") &&
    count(v.entered) &&
    count(at) &&
    v.entered <= at &&
    count(v.views) &&
    v.views <= 2 &&
    (v.guided === undefined || (typeof v.guided === "string" && v.learned === true && v.views > 0)) &&
    (v.fieldCourse === undefined || (v.fieldCourse === true && v.learned === true && v.views === 2)) &&
    (v.learned === undefined || (v.learned === true && v.views > 0)) &&
    typeof v.favorite === "boolean" &&
    (!v.favorite || v.views > 0) &&
    (v.gift === undefined || (v.views > 0 && ["棲地明信片","動物木雕"].includes(v.gift))) &&
    (v.giftWait === undefined || count(v.giftWait)) &&
    (v.donation === undefined ||
      (v.views > 0 && !v.evacuated &&
        ((v.donation === 3 && stars(v) >= 4) ||
          (v.donation === 8 && v.learned === true && stars(v) === 5)))) &&
    typeof v.tea === "boolean" &&
    count(v.deckWait) &&
    count(v.teaWait) &&
    v.deckWait + v.teaWait + (v.giftWait ?? 0) <= at - v.entered
  );
}
export function validReviews(rows: Review[], now: number) {
  return (
    Array.isArray(rows) &&
    rows.length <= sampleSize &&
    rows.every(
      (v, i) =>
        !!v &&
        validVisit(v, v.left) &&
        v.left <= now &&
        (!i || rows[i - 1].left <= v.left),
    )
  );
}

// One star for admission, one each for a sighting, meeting the main
// interest, buying a drink, and waiting at most 10s outside service.
export function stars(v: Visit) {
  if (v.evacuated) return 1 + Number(v.views > 0);
  return Math.max(1,
    1 - Number(!!v.dirty) +
    Number(v.views > 0) +
    Number(v.favorite || v.learned === true) +
    Number(v.tea || !!v.gift) +
    Number(v.deckWait + v.teaWait + (v.giftWait ?? 0) <= 100 && !v.discomfort)
  );
}
export function feedback(rows: Review[]) {
  const n = rows.length;
  if (!n)
    return "離園回饋 · 尚無完整行程\n開園後，遊客從購票到走回入口才計入。舊存檔中途入園的遊客不追溯。";
  let total = 0,
    repeat = 0,
    missed = 0,
    favorites = 0,
    cups = 0,
    decks = 0,
    tea = 0,
    duration = 0;
  for (const v of rows) {
    const score = stars(v);
    total += score;
    if (score >= 4 && v.views > 0) repeat++;
    if (!v.views) missed++;
    if (v.favorite) favorites++;
    if (v.tea) cups++;
    decks += v.deckWait;
    tea += v.teaWait;
    duration += v.left - v.entered;
  }
  const seconds = (value: number) => (value / n / 10).toFixed(1);
  const tip = missed
    ? "有遊客沒看到動物，請檢查觀景臺視線與動物活動範圍。"
    : decks + tea > n * 100
      ? decks >= tea
        ? "觀景排隊較久，可增設看得到動物的觀景臺。"
        : "茶屋排隊較久，可增設分店分流。"
      : cups < n
        ? "有人未買到茶，請檢查茶屋價格、庫存和通路。"
        : favorites < n
          ? "部分遊客錯過偏好物種，請檢查各展區的觀賞紀錄。"
          : "本批都看到偏好物種並買到茶。";
  return [
    "最近 " + n + " 人 · 口碑 " + (total / n).toFixed(1) + " / 5",
    "有回訪意願 " + repeat + " 人（評價至少 4 星）",
    "看到偏好物種 " + favorites + " 人 · 未見動物 " + missed + " 人",
    (rows.some(v=>v.gift) ? "選購禮品 " + rows.filter(v=>v.gift).length + " 人 · " : "") + "買茶 " + cups + " 人 · 平均停留 " + seconds(duration) + " 秒",
    ...(rows.some(v => v.dirty) ? ["沿路垃圾扣星 " + rows.filter(v => v.dirty && !v.evacuated).length + " 人"] : []),
    ...(rows.some(v => v.donation)
      ? ["出口捐款 " + rows.filter(v => v.donation).length + " 人 · 共 $" +
          rows.reduce((n,v) => n + (v.donation ?? 0), 0)]
      : []),
    "平均排隊（不含服務）觀景 " +
      seconds(decks) +
      " 秒 · 茶屋 " +
      seconds(tea) +
      " 秒",
    ...(rows.some((v) => v.evacuated)
      ? [
          "緊急離園 " +
            rows.filter((v) => v.evacuated).length +
            " 人，行程中斷只計入園和觀賞星等。",
        ]
      : [tip]),
    ...(rows.some((v) => v.discomfort !== undefined)
      ? [
          "驛站服務 " +
            rows.filter((v) => v.rested).length +
            " 人 · 不舒適 " +
            rows.filter((v) => v.discomfort).length +
            " 人。需求過高會失去等候加分，請加設驛站並補貨。",
        ]
      : []),
    ...(rows.some(v=>v.lodged) ? ["林間住宿 "+rows.filter(v=>v.lodged).length+" 人"] : []),
    ...(rows.some(v=>v.guided) ? ["參加現場導覽 " + rows.filter(v=>v.guided).length + " 人"] : []),
    "解說學習 " + rows.filter((v) => v.learned).length + " 人 · 兩站結業 " + rows.filter((v) => v.fieldCourse).length + " 人",
    "起評 1 星。觀賞、看到偏好物種或聽取解說、買茶、排隊合計 10 秒內各加 1 星。",
  ].join("\n");
}
