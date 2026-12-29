import type { World } from "./world.ts";
export type Rounds = Record<
  number,
  {
    days: 1 | 3 | 7;
    since: number;
    due: number;
    checks: number;
    last?: number;
    retry?: number;
  }
>;
export function scheduleChecks(w: World, ids: number[], days: 1 | 3 | 7) {
  const v = w.vet,
    residents = new Set(w.animals.map((a) => a.id));
  if (!v) return "請先聘請獸醫";
  if (!ids.length || !ids.every((id) => residents.has(id)))
    return "請選擇工作區內的在園個體";
  if (![1, 3, 7].includes(days)) return "請確認週期";
  const rounds = (v.rounds ??= {});
  let changed = 0;
  for (const id of ids) {
    const r = rounds[id];
    if (!r) rounds[id] = { days, since: w.time, due: w.time, checks: 0 };
    else {
      if (r.days === days) continue;
      r.days = days;
      // An overdue visit cannot be postponed retroactively.
      if (r.due > w.time && r.last !== undefined) r.due = r.last + days * 600;
    }
    changed++;
  }
  return changed
    ? "已更新 " + changed + " 隻 · 新登記即排首診"
    : "週期相同，已保留原進度";
}
export function forgetCheck(w: World, id: number) {
  const v = w.vet;
  if (!v?.rounds) return;
  delete v.rounds[id];
  if (!Object.keys(v.rounds).length) delete v.rounds;
}
export function checked(w: World, id: number) {
  const r = w.vet?.rounds?.[id];
  if (!r || r.due > w.time) return;
  r.last = w.time;
  r.due = w.time + 600 * r.days;
  r.checks++;
  delete r.retry;
}
export function validRounds(w: World) {
  const v = w.vet,
    d = v?.rounds;
  if (!v) return true;
  if (
    v.scheduled !== undefined &&
    (!d ||
      v.target === undefined ||
      v.scheduled !== true ||
      !d[v.target] ||
      d[v.target].due > v.started ||
      v.orders.includes(v.target))
  )
    return false;
  if (d === undefined) return true;
  if (!d || typeof d !== "object" || Array.isArray(d)) return false;
  const ids = new Set(w.animals.map((a) => a.id));
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  let total = 0;
  for (const [k, r] of Object.entries(d)) {
    if (
      !r ||
      String(+k) !== k ||
      !ids.has(+k) ||
      ![1, 3, 7].includes(r.days) ||
      !nat(r.since) ||
      r.since > w.time ||
      !nat(r.checks) ||
      !nat(r.due)
    )
      return false;
    if (
      r.retry !== undefined &&
      (!nat(r.retry) || r.retry < r.due || r.retry > w.time + 100)
    )
      return false;
    if (r.last === undefined) {
      if (r.checks !== 0 || r.due !== r.since) return false;
    } else if (
      !nat(r.last) ||
      r.last > w.time ||
      !r.checks ||
      r.last <= r.since + (r.checks - 1) * 600 ||
      r.due <= r.last ||
      ![600, 1800, 4200].includes(r.due - r.last) ||
      (r.due > w.time && r.due !== r.last + 600 * r.days)
    )
      return false;
    total += r.checks;
  }
  return total <= v.checks;
}
