import { allocate, openLedger } from "./finance.ts";
import { lifespan, supplied } from "./utilities.ts";
import { gate, type World } from "./world.ts";

export const causes = ["門閂", "圍欄", "風暴", "熱浪", "寒流"] as const;
export type Cause = (typeof causes)[number];
export const upgrades = {
  圍欄: ["防水護套", 120, "已巡檢圍欄免受降雨額外磨損，仍須定期維修。"],
  門閂: ["強化鎖舌", 120, "每 10 秒門閂損耗 −1，仍須巡查。"],
  風暴: [
    "電網防突波",
    165,
    "風暴第 5 秒管網磨耗由 3000 降至 750，不代替排水或維修。",
  ],
  熱浪: [
    "降溫照護",
    110,
    "口渴超標時，未防護熱浪傷害由每 2 秒改為每 4 秒判定。",
  ],
  寒流: [
    "保暖照護",
    110,
    "飢餓超標時，未防護寒流傷害由每 2 秒改為每 4 秒判定。",
  ],
} as const;
type RecordRow = { at: number; drill: boolean; people: number } & (
  | { kind: "門閂" | "圍欄"; animal: number; duration: number; cost: number }
  | { kind: Exclude<Cause, "門閂" | "圍欄">; protected: boolean; disrupted: boolean }
);
type Study = {
  row: RecordRow;
  started: number;
  work: number;
  done?: number;
  installed?: number;
};
export type Incidents = {
  version: 1;
  history: RecordRow[];
  studies: Partial<Record<Cause, Study>>;
};
function lastGate(w: World): RecordRow | undefined {
  const r = w.watch?.report;
  if (r)
    return {
      kind: r.cause === "圍欄破裂" ? "圍欄" : "門閂",
      at: r.at,
      drill: r.cause === "模擬門閂鬆脫",
      people: r.count,
      animal: r.id,
      duration: r.elapsed,
      cost: r.cost,
    };
}
function lastWeather(w: World): RecordRow | undefined {
  const r = w.hazards?.last;
  if (r)
    return {
      kind: r.kind,
      at: r.start + 200,
      drill: r.practice,
      people: r.exposed,
      protected: r.protected,
      disrupted: r.disrupted,
    };
}
// Disaster resolution precedes the rescue team in the simulation tick.
export function logCase(w: World, source: "weather" | "gate") {
  const d = w.incidents;
  if (!d) return;
  const row = source === "gate" ? lastGate(w) : lastWeather(w);
  if (!row || d.history.some((r) => r.at === row.at && r.kind === row.kind))
    return;
  d.history.push(row);
  d.history.sort((a, b) => a.at - b.at);
  if (d.history.length > 12) d.history.shift();
}
export function beginLog(w: World) {
  if (w.incidents) return "已啟用";
  w.incidents = { version: 1, history: [], studies: {} };
  logCase(w, "weather");
  logCase(w, "gate");
  return "";
}
export function installed(w: World, k: Cause) {
  return w.incidents?.studies[k]?.installed !== undefined;
}
export function suspension(w: World) {
  if (w.watch?.incident || w.hazards?.current) return "應變優先，結案後續查";
  const u = w.utilities;
  if (
    w.institute
      ? !supplied(w, gate)
      : u && !u.backup && (u.shut || u.wear >= lifespan)
  )
    return "入口缺水電，恢復後續查";
  return "";
}
function charge(
  w: World,
  n: number,
  category: "research" | "safety" | "disaster",
) {
  openLedger(w);
  w.cash -= n;
  w.spent += n;
  allocate(w, category, n);
}
export function investigate(w: World, k: Cause, at: number) {
  const d = w.incidents,
    row = d?.history.find((r) => r.kind === k && r.at === at);
  if (!d || !row) return "查無此案";
  if (d.studies[k]) return "已有同類研究";
  if (Object.values(d.studies).some((s) => !s.done))
    return "請等待調查員完成手上案件";
  const hold = suspension(w);
  if (hold) return hold;
  if (w.cash < 60) return "調查需要 $60";
  charge(w, 60, "research");
  d.studies[k] = { row: { ...row }, started: w.time, work: 0 };
  return "";
}
export function investigateTick(w: World) {
  const s = Object.values(w.incidents!.studies).find((s) => !s.done);
  if (!s || suspension(w)) return;
  if (++s.work === 100) s.done = w.time;
}
export function retrofit(w: World, k: Cause) {
  const s = w.incidents?.studies[k];
  if (!s?.done || s.installed) return "請先完成調查，改善僅需一次";
  if (w.watch?.incident || w.hazards?.current) return "請等警報解除再施工";
  const fee = upgrades[k][1];
  if (w.cash < fee) return "資金不足，研究成果已保留";
  charge(w, fee, k === "門閂" || k === "圍欄" ? "safety" : "disaster");
  s.installed = w.time;
  return "";
}
export function validIncidents(w: World) {
  const d = w.incidents;
  if (d === undefined) return true;
  if (
    !d ||
    d.version !== 1 ||
    !Array.isArray(d.history) ||
    d.history.length > 12 ||
    !d.studies ||
    typeof d.studies !== "object" ||
    Array.isArray(d.studies)
  )
    return false;
  const n = (v: number) => Number.isSafeInteger(v) && v >= 0;
  const valid = (r: RecordRow) => {
    if (
      !r ||
      !n(r.at) ||
      r.at > w.time ||
      !n(r.people) ||
      typeof r.drill !== "boolean"
    )
      return false;
    if (r.kind === "門閂" || r.kind === "圍欄")
      return (
        !(r.kind === "圍欄" && r.drill) &&
        !!w.watch?.report &&
        r.at <= w.watch.report.at &&
        n(r.animal) &&
        r.animal > 0 &&
        n(r.duration) &&
        r.duration > 0 &&
        r.duration <= r.at &&
        r.cost === 110 &&
        r.people <= w.watch.evacuated &&
        (r.drill ? w.watch.drills : w.watch.accidents) > 0
      );
    return (
      "protected" in r &&
      !!w.hazards?.last &&
      r.at >= 300 &&
      r.at <= w.hazards.last.start + 200 &&
      causes.includes(r.kind) &&
      typeof r.protected === "boolean" &&
      typeof r.disrupted === "boolean" &&
      ((!r.disrupted && !r.drill) || r.kind === "風暴")
    );
  };
  const same = (a: RecordRow, b: RecordRow) =>
    Object.entries(a).every(
      ([k, v]) => Object.hasOwn(b, k) && b[k as keyof RecordRow] === v,
    );
  if (
    !d.history.every(
      (r, i, rows) =>
        valid(r) &&
        (!i ||
          rows[i - 1].at < r.at ||
          (rows[i - 1].at === r.at &&
            (r.kind === "門閂" || r.kind === "圍欄") &&
            rows[i - 1].kind !== "圍欄" &&
            rows[i - 1].kind !== "門閂")),
    )
  )
    return false;
  for (const row of [lastGate(w), lastWeather(w)]) {
    if (
      row &&
      (d.history.length < 12 || row.at > d.history[0].at) &&
      !d.history.some((b) => same(row, b))
    )
      return false;
  }
  const gates = d.history.filter((r) => r.kind === "門閂" || r.kind === "圍欄");
  if (
    gates.filter((r) => r.drill).length > (w.watch?.drills ?? 0) ||
    gates.filter((r) => !r.drill).length > (w.watch?.accidents ?? 0) ||
    d.history.length - gates.length > (w.hazards?.completed ?? 0)
  )
    return false;
  let busy = 0,
    total = 0,
    safety = 0,
    disaster = 0;
  for (const [key, s] of Object.entries(d.studies)) {
    if (
      !s ||
      !valid(s.row) ||
      key !== s.row.kind ||
      !n(s.started) ||
      s.started < s.row.at ||
      !n(s.work) ||
      s.work > 100 ||
      s.work + s.started > w.time
    )
      return false;
    if (
      (d.history.length < 12 || s.row.at > d.history[0].at) &&
      !d.history.some((r) => same(s.row, r))
    )
      return false;
    total += 60;
    if (s.done === undefined) {
      if (++busy > 1 || s.work >= 100 || s.installed !== undefined)
        return false;
    } else if (
      s.work !== 100 ||
      !n(s.done) ||
      s.done < s.started + 100 ||
      s.done > w.time
    )
      return false;
    if (s.installed !== undefined) {
      if (
        !s.done ||
        !n(s.installed) ||
        s.installed < s.done ||
        s.installed > w.time
      )
        return false;
      if (key === "門閂" || key === "圍欄") safety += upgrades[key][1];
      else disaster += upgrades[s.row.kind][1];
    }
  }
  const t = w.finance?.totals;
  return (
    !total ||
    (!!t && t.research >= total && t.safety >= safety && t.disaster >= disaster)
  );
}
