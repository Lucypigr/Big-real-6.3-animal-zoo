import { running } from "./marketing.ts";
import type { World } from "./world.ts";
import { allocate } from "./finance.ts";
export const capacities = [12, 48, 120, 200] as const;
export type OpenDay = {
  start: number;
  limit: number;
  accepted: number;
  denied: number;
  full: number;
  unavailable: number;
  sales: number;
  cancelled?: number;
};
export function inSession(w: World) {
  const e = w.openDay;
  return !!e && e.cancelled === undefined && w.time - e.start < 600;
}
export function invite(w: World, limit: number) {
  if (running(w)) return "請先停止物種招客";
  if (inSession(w)) return "已有開放日在進行";
  if (!w.open) return "請先開園";
  if (!capacities.some((n) => n === limit)) return "請選擇入場上限";
  if (w.cash < 90) return "宣傳費不足";
  if (!w.animals.length || !w.land.some((c) => c.type === "觀景臺"))
    return "請先引進動物並建造觀景臺";
  w.cash -= 90;
  w.spent += 90;
  allocate(w, "supplies", 90);
  w.openDay = {
    start: w.time,
    limit,
    accepted: 0,
    denied: 0,
    full: 0,
    unavailable: 0,
    sales: 0,
  };
  return "";
}
export function endDay(w: World) {
  if (w.openDay && inSession(w)) w.openDay.cancelled = w.time;
}
export function validDay(w: World) {
  const e = w.openDay;
  if (e === undefined) return true;
  if (
    !e ||
    !capacities.some((n) => n === e.limit) ||
    ![e.start, e.accepted, e.denied, e.full, e.unavailable, e.sales].every(
      (x) => Number.isSafeInteger(x) && x >= 0,
    ) ||
    e.start > w.time
  )
    return false;
  const end = e.cancelled ?? Math.min(e.start + 600, w.time);
  if (
    e.cancelled !== undefined &&
    (!Number.isSafeInteger(e.cancelled) ||
      end < e.start ||
      end > w.time ||
      end >= e.start + 600)
  )
    return false;
  return (
    e.accepted + e.denied + e.full + e.unavailable <= 3 * Math.floor(Math.min(599, end - e.start) / 4) &&
    e.sales >= 25 * e.accepted &&
    e.sales <= 55 * e.accepted &&
    e.sales <= w.tickets &&
    (e.sales - 25 * e.accepted) % 10 === 0 &&
    e.denied <= w.pricing.declined
  );
}
export function dayReport(w: World) {
  const e = w.openDay;
  if (!e)
    return "開放日 · $90 宣傳 60 秒，增加購票人潮。設定活動期間全園入場上限，已在園內者可繼續遊覽。";
  return [
    (inSession(w)
      ? "開放日剩 " + Math.ceil((e.start + 600 - w.time) / 10) + " 秒"
      : e.cancelled !== undefined
        ? "已提前結束 · 宣傳費不退"
        : "開放日結算") +
      " · 在園 " +
      w.guests.length +
      " 人 · 活動上限 " +
      e.limit,
    "期間入園 " + e.accepted + " 人 · 票收 $" + e.sales + " · 宣傳費 $90",
    "滿園 " +
      e.full +
      " 人 · 無觀景席 " +
      e.unavailable +
      " 人 · 票價勸退 " +
      e.denied +
      " 人",
    e.full
      ? "達到上限，請等遊客離園或下次提高上限。"
      : e.unavailable
        ? "請確認動物可見、步道暢通，或增設觀景臺。"
        : e.denied
          ? "部分遊客買不起門票，可試著調低票價。"
          : "閉園會暫停入場，活動仍計時。",
  ].join("\n");
}
