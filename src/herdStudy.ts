import type { World } from "./world.ts";
import { herds } from "./herd.ts";

export type Study = {
  id: number;
  start: number;
  samples: number;
  close: number;
  apart: number;
  missing: number;
  healthy: number;
  max: number;
  stopped?: true;
};
export const running = (s?: Study) => !!s && !s.stopped && s.samples < 60;
export function startStudy(w: World, id: number) {
  if (!w.society || running(w.society.study) || !herds(w).get(id)?.leader)
    return false;
  w.society.study = {
    id,
    start: w.time,
    samples: 0,
    close: 0,
    apart: 0,
    missing: 0,
    healthy: 0,
    max: 0,
  };
  return true;
}
export function herdStudyTick(w: World) {
  const s = w.society?.study;
  if (!s || !running(s) || w.time - s.start !== (s.samples + 1) * 10) return;
  s.samples++;
  const g = herds(w).get(s.id);
  if (!g?.leader) {
    s.missing++;
    return;
  }
  let max = 0;
  for (const m of g.order) max = Math.max(max, g.distance.get(m.animal.p)!);
  if (max <= g.radius) s.close++;
  else s.apart++;
  s.max = Math.max(s.max, max);
  if (
    g.order.every(
      (m) =>
        m.animal.health >= 90 && m.animal.hunger <= 90 && m.animal.thirst <= 90,
    )
  )
    s.healthy++;
}
export function validStudy(w: World) {
  const s = w.society?.study;
  if (s === undefined) return true;
  if (
    !s ||
    ![
      s.id,
      s.start,
      s.samples,
      s.close,
      s.apart,
      s.missing,
      s.healthy,
      s.max,
    ].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    !s.id ||
    s.samples > 60 ||
    s.start + 10 * s.samples > w.time ||
    s.close + s.apart + s.missing !== s.samples ||
    s.healthy > s.samples - s.missing ||
    s.max >= w.land.length ||
    (s.samples === s.missing ? s.max !== 0 : s.max < 1) ||
    (s.stopped !== undefined && (s.stopped !== true || s.samples === 60))
  )
    return false;
  return (
    !running(s) ||
    !!(
      w.society?.active &&
      w.society.herds &&
      w.animals.some((a) => a.id === s.id) &&
      Math.floor((w.time - s.start) / 10) === s.samples
    )
  );
}
export function studyText(s: Study) {
  const label = s.stopped ? "觀察中止" : running(s) ? "觀察中" : "觀察結案";
  const tip =
    running(s) || s.stopped
      ? ""
      : s.missing
        ? "檢查圍欄、群體規模與健康。"
        : s.healthy < 60
          ? "先查食臺庫存及飲水岸。"
          : s.apart > s.close
            ? "多數時間有成員離隊，可比較分散採食和活動空間。"
            : "多數時間全群靠近，請保留分散採食空間。";
  return (
    label +
    " #" +
    s.id +
    " · " +
    s.samples +
    " / 60 秒\n全群靠近 " +
    s.close +
    " 秒 · 有成員離隊 " +
    s.apart +
    " 秒 · 無帶隊 " +
    s.missing +
    " 秒\n全群健康且食水無警訊 " +
    s.healthy +
    " 秒 · 最遠 " +
    s.max +
    " 步\n" +
    tip
  );
}
