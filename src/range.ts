import { catalog, gate, type Species, type World } from "./world.ts";
import { allocate } from "./finance.ts";
import { adverseWeather } from "./climate.ts";
import { supplied } from "./utilities.ts";

export const responses = ["恢復食源", "清理通道", "修復庇護"] as const;
type Response = (typeof responses)[number];
export type RangeStudy = {
  serial: number;
  species: Species;
  start: number;
  orders: { day: number; action: Response }[];
  prior: number; // successful studies before this one
};
const duration = 12;
export const ageDays = (study: RangeStudy, time: number) =>
  Math.min(duration, Math.floor((time - study.start) / 600));
const problems = ["食源短缺", "通道阻塞", "庇護受損"];
const regions: Record<string,string[]> = {
  陸地: ["林緣", "溪谷", "高地"],
  水生: ["淺灣", "深槽", "礁台"],
  兩棲: ["灘地", "水潭", "岸林"],
  飛行: ["棲樹", "山脊", "覓食林"],
};
// Replay at most twelve field days from the intervention log. Independent of
// the park RNG, render frequency and later changes to the research queue.
export function rangeReport(study: RangeStudy, time: number, seed: number) {
  const domain = catalog[study.species].domain;
  const sites = regions[domain];
  const elapsed = ageDays(study, time);
  const resource = [3, 3, 3];
  const offset = (seed ^ Math.imul(study.serial, 0x45d9f3b)) >>> 0;
  const step = domain === "飛行" ? 2 : 1;
  let place = offset % 3,
    energy = 80,
    health = 100,
    visited = 1 << place;
  const rows: string[] = [];
  for (let day = 0; day < duration; day++) {
    const next = (place + step) % 3;
    const event =
      (day + (offset % 3)) % 3 === 1
        ? ((offset >>> 8) + Math.floor(day / 3)) % 3
        : -1;
    const action = study.orders.find((o) => o.day === day)?.action;
    const move = resource[place] < 2 || day % 3 === 2;
    if (day === elapsed) {
      const issue = event < 0 ? "平穩" : problems[event];
      return {
        rows,
        place: sites[place],
        energy,
        health,
        visited,
        action,
        forecast:
          issue + " · " + (move ? "預計移往" + sites[next] : "留駐覓食"),
        issue: event < 0 ? undefined : responses[event],
        done: false,
        success: false,
      };
    }
    const blocked = event === 1 && action !== "清理通道";
    const shortage = event === 0 && action !== "恢復食源";
    const exposed = event === 2 && action !== "修復庇護";
    if (move && !blocked) {
      place = next;
      visited |= 1 << place;
      energy -= domain === "飛行" ? 9 : 6;
    }
    if (action === "恢復食源") resource[place] = 3;
    const ate = !shortage && resource[place] > 0;
    if (ate) resource[place]--;
    for (let j = 0; j < 3; j++)
      if (j !== place) resource[j] = Math.min(3, resource[j] + 1);
    energy = Math.max(
      0,
      Math.min(
        100,
        energy + (ate ? 8 : -24) - (blocked ? 20 : 0) - (exposed ? 16 : 0),
      ),
    );
    health = Math.min(
      100,
      Math.max(
        0,
        health +
          (energy < 50 ? -12 : 3) -
          (exposed ? 18 : 0) -
          (blocked ? 9 : 0) -
          (shortage ? 10 : 0),
      ),
    );
    rows.push(
      "第 " +
        (day + 1) +
        " 日 · " +
        sites[place] +
        " · " +
        (ate ? "覓食" : "缺食") +
        (event < 0
          ? ""
          : " · " +
            problems[event] +
            (action === responses[event] ? "已解除" : "")) +
        " · 體況 " +
        health,
    );
  }
  return {
    rows,
    place: sites[place],
    health,
    energy,
    visited,
    done: true,
    success: visited === 7 && health >= 80 && energy >= 50,
  };
}
export function enrollRange(w: World) {
  const s = w.institute,
    b = s?.monitor,
    m = b?.last;
  if (!s || !b || !m || m.score < 80 || m.records.length < 3)
    return "需先成功完成一次保育追蹤";
  const old = b.range;
  if (old?.serial === m.serial) return "本次交接已登記";
  if (old && ageDays(old, w.time) < duration) return "請等現有年度觀察結束";
  if (!supplied(w, gate)) return "研究站水電中斷";
  if (w.cash < 50 || !s.materials) return "年度觀察需要 $50 和 1 份耗材";
  w.cash -= 50;
  w.spent += 50;
  allocate(w, "research", 50);
  s.materials--;
  const prior = old
    ? old.prior + Number(rangeReport(old, w.time, s.seed).success)
    : 0;
  b.range = {
    species: m.species,
    serial: m.serial,
    start: w.time,
    orders: [],
    prior,
  };
  return "";
}
export function intervene(w: World, action: Response) {
  const s = w.institute,
    study = s?.monitor?.range;
  if (!s || !study || !responses.includes(action)) return "尚未登記年度觀察";
  const day = ageDays(study, w.time);
  if (day === duration) return "年度觀察已結束";
  if (study.orders.some((o) => o.day === day)) return "今日已派出巡護隊";
  if (!supplied(w, gate)) return "研究站水電中斷";
  if (adverseWeather(w)) return "天候阻礙出勤，請稍後再試";
  if (w.cash < 30 || !s.materials) return "巡護需要 $30 和 1 份耗材";
  w.cash -= 30;
  w.spent += 30;
  allocate(w, "research", 30);
  s.materials--;
  study.orders.push({ day, action });
  return "";
}
export function rangeTick(w: World) {
  const s = w.institute!,
    study = s.monitor!.range!;
  if (w.time !== study.start + 7200) return;
  const success = rangeReport(study, w.time, s.seed).success;
  if (success) s.points++;
  s.last =
    study.species +
    (success ? " · 年度適應成功 · +1 保育點" : " · 轉交合作單位持續照護");
}
export function validRange(w: World) {
  const s = w.institute!,
    b = s.monitor!,
    r = b.range;
  if (r === undefined) return true;
  if (
    !r ||
    !b.last ||
    !Number.isSafeInteger(r.start) ||
    r.start < 900 ||
    r.start > w.time ||
    !Number.isSafeInteger(r.serial) ||
    r.serial < 1 ||
    r.serial > b.last.serial ||
    !Number.isSafeInteger(r.prior) ||
    r.prior < 0 ||
    r.prior >= b.completed ||
    !s.cases.some((c) => c.species === r.species && c.restored > 0) ||
    !Array.isArray(r.orders) ||
    r.orders.length > duration
  )
    return false;
  if (
    r.serial === b.last.serial &&
    (r.species !== b.last.species ||
      b.last.score < 80 ||
      b.last.records.length < 3 ||
      r.start < b.last.records.at(-1)!.at)
  )
    return false;
  if (
    r.serial !== b.last.serial &&
    b.last.records.length >= 3 &&
    b.last.score >= 80 &&
    r.prior + 2 > b.completed
  )
    return false;
  return r.orders.every(
    (o, i) =>
      o &&
      Number.isInteger(o.day) &&
      o.day >= 0 &&
      o.day < duration &&
      o.day <= ageDays(r, w.time) &&
      (!i || o.day > r.orders[i - 1].day) &&
      responses.includes(o.action),
  );
}
