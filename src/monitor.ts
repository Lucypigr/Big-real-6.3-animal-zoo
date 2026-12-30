import { validRange, type RangeStudy } from "./range.ts";
// Optional field work follows a single handover. The park never creates a
// second resident or rolls its visitor RNG to simulate the field team.
import { catalog, type World, type Species, gate } from "./world.ts";
import { allocate } from "./finance.ts";
import { slowTransit } from "./climate.ts";
import { supplied } from "./utilities.ts";
export const support = ["棲地修復", "食源調查", "通道巡護"] as const;
type Measure = (typeof support)[number];
type Observation = { at: number; measure: Measure; score: number };
type Mission = {
  species: Species;
  serial: number;
  started: number;
  remaining: number;
  signal: Measure;
  score: number;
  records: Observation[];
};
export type Monitoring = {
  range?: RangeStudy;
  completed: number;
  aborted: number;
  live?: Mission;
  last?: Mission;
};
const period = 300;
function signal(seed: number, serial: number, i: number) {
  const offset = (seed ^ Math.imul(serial, 2654435761)) >>> 0;
  return support[((offset % 3) + i * (1 + ((offset >>> 16) % 2))) % 3];
}
export function monitor(w: World, n: Species) {
  const s = w.institute!;
  const book = (s.monitor ??= { completed: 0, aborted: 0 });
  book.live = {
    species: n,
    serial: s.attempts,
    started: w.time,
    remaining: period,
    signal: signal(s.seed, s.attempts, 0),
    score: 40,
    records: [],
  };
  w.cash -= 60;
  w.spent += 60;
  allocate(w, "research", 60);
  s.materials--;
}
export function fieldSurvey(w: World) {
  const m = w.institute?.monitor?.live;
  if (m && m.remaining && supplied(w, gate) && !slowTransit(w)) m.remaining--;
}
export function signs(m: Mission) {
  const d = catalog[m.species].domain;
  return m.signal === "食源調查"
    ? "覓食記錄稀少，需確認食物分布"
    : m.signal === "通道巡護"
      ? d === "水生"
        ? "洄游水道出現阻隔"
        : d === "飛行"
          ? "離巢航線受到干擾"
          : "活動廊道出現阻隔"
      : d === "水生"
        ? "水岸遮蔽減少，需恢復水域環境"
        : d === "飛行"
          ? "休息棲架不足，需修復林冠"
          : "躲藏空間減少，需恢復植被";
}
export function respond(w: World, measure: Measure) {
  const s = w.institute,
    b = s?.monitor,
    m = b?.live;
  if (!s || !b || !m || m.remaining || !support.includes(measure))
    return "請等待現場觀察";
  if (!supplied(w, gate)) return "研究站水電中斷";
  if (w.cash < 25 || !s.materials) return "行動需要 $25 和 1 份耗材";
  w.cash -= 25;
  w.spent += 25;
  allocate(w, "research", 25);
  s.materials--;
  const hit = measure === m.signal;
  m.score = Math.max(0, m.score + (hit ? 20 : -10));
  m.records.push({ at: w.time, measure, score: m.score });
  if (m.records.length >= 3 && m.score >= 80) {
    b.completed++;
    b.last = m;
    delete b.live;
    s.points++;
    s.last = m.species + " · 長期追蹤完成 · +1 保育點";
  } else if (m.records.length === 6) {
    b.aborted++;
    b.last = m;
    delete b.live;
    s.last = m.species + " · 追蹤期滿，轉交合作單位照護";
  } else {
    m.remaining = period;
    m.signal = signal(s.seed, m.serial, m.records.length);
  }
  return "";
}
export function stopSurvey(w: World) {
  const b = w.institute?.monitor;
  if (!b?.live) return "目前沒有追蹤";
  b.aborted++;
  b.last = b.live;
  delete b.live;
  return "";
}
export function validMonitor(w: World) {
  const s = w.institute!,
    b = s.monitor;
  if (b === undefined) return true;
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    !b ||
    !nat(b.completed) ||
    !nat(b.aborted) ||
    !!b.last !== b.completed + b.aborted > 0 ||
    (!b.live && !b.last)
  )
    return false;
  const total = s.cases.reduce((n, c) => n + c.restored, 0);
  if (b.completed + b.aborted + Number(!!b.live) > total) return false;
  for (const m of [b.last, b.live]) {
    if (m === undefined) continue;
    if (
      !m ||
      !s.cases.some((c) => c.species === m.species && c.restored > 0) ||
      !nat(m.serial) ||
      !m.serial ||
      m.serial > s.attempts ||
      !nat(m.started) ||
      m.started > w.time ||
      !nat(m.remaining) ||
      m.remaining > period ||
      !Array.isArray(m.records) ||
      m.records.length > 6
    )
      return false;
    let at = m.started,
      score = 40;
    for (const [i, r] of m.records.entries()) {
      if (
        !r ||
        !nat(r.at) ||
        r.at < at + period ||
        r.at > w.time ||
        !support.includes(r.measure) ||
        (i >= 3 && score >= 80)
      )
        return false;
      at = r.at;
      score = Math.max(
        0,
        score + (r.measure === signal(s.seed, m.serial, i) ? 20 : -10),
      );
      if (r.score !== score) return false;
    }
    const finished =
      (m.records.length >= 3 && score >= 80) || m.records.length === 6;
    if (
      (m === b.live && finished) ||
      (finished && m.remaining !== 0) ||
      score !== m.score ||
      m.signal !==
        signal(s.seed, m.serial, m.records.length - Number(finished)) ||
      (at + period - m.remaining > w.time && !finished)
    )
      return false;
  }
  return !(b.live && b.last && b.live.serial <= b.last.serial) && validRange(w);
}
