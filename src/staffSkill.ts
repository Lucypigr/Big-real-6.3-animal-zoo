import { allocate, openLedger } from "./finance.ts";
import { gate, type World } from "./world.ts";

export const roles = ["補給員", "保全"] as const;
type Role = (typeof roles)[number];
type Lesson = {
  rank: 0 | 1 | 2;
  started: number;
  practice: number;
  remaining: number;
};
export type Skills = Partial<Record<Role, Lesson>>;
const fee = [80, 140],
  duration = [80, 120];
const required = { 補給員: 3, 保全: 1 };
const levels = ["初訓", "進階"];
const unload = [10, 7, 5],
  rescue = [40, 30, 20];
export const unloadTicks = (w: World) => unload[w.skills?.補給員?.rank ?? 0];
export const rescueTicks = (w: World) => rescue[w.skills?.保全?.rank ?? 0];
function available(w: World, r: Role) {
  const k = r === "補給員" ? w.keeper : w.watch?.officer;
  if (!k || (r === "補給員" && !w.staff)) return "尚未到職";
  if (r === "保全" && w.watch?.incident) return "救援優先";
  if (
    k.p !== gate ||
    k.path.length ||
    k.job !== null ||
    (r === "補給員" && w.keeper?.cart?.returning)
  )
    return "請待返回入口";
  return "";
}
function reason(w: World, r: Role) {
  const s = w.skills?.[r],
    rank = s?.rank ?? 0;
  if (rank === 2) return "已結訓";
  if (s?.remaining) return "已在受訓";
  if (rank === 1 && s!.practice < required[r]) return "實務不足";
  return available(w, r) || (w.cash < fee[rank] ? "資金不足" : "");
}
export function trainStaff(w: World, r: Role) {
  const issue = reason(w, r);
  if (issue) return issue;
  const records = (w.skills ??= {});
  const s = (records[r] ??= {
    rank: 0,
    started: w.time,
    practice: 0,
    remaining: 0,
  });
  openLedger(w);
  w.cash -= fee[s.rank];
  w.spent += fee[s.rank];
  allocate(w, "wages", fee[s.rank]);
  s.remaining = duration[s.rank];
  if (r === "補給員") w.keeper!.status = "入口受訓";
  return "";
}
// Called only on a successful delivery or a guard's completed patrol/rescue.
export function practice(w: World, r: Role) {
  const s = w.skills?.[r];
  if (s?.rank === 1 && !s.remaining && s.practice < required[r]) s.practice++;
}
export function studying(w: World, r: Role) {
  const s = w.skills?.[r];
  if (!s?.remaining || available(w, r)) return false;
  if (!--s.remaining) s.rank++;
  if (r === "補給員") w.keeper!.status = s.remaining ? "入口受訓" : "訓練完成";
  return true;
}
export function validSkills(w: World) {
  const records = w.skills;
  if (records === undefined) return true;
  if (
    !records ||
    Array.isArray(records) ||
    typeof records !== "object" ||
    !Object.keys(records).length ||
    Object.keys(records).some((k) => !roles.includes(k as Role))
  )
    return false;
  let paid = 0;
  for (const r of roles) {
    const s = records[r];
    if (s === undefined) continue;
    if (
      !s ||
      typeof s !== "object" ||
      Array.isArray(s) ||
      ![0, 1, 2].includes(s.rank) ||
      ![s.started, s.practice, s.remaining].every(
        (x) => Number.isSafeInteger(x) && x >= 0,
      ) ||
      (r === "保全" && !w.watch) ||
      (!s.rank && !s.remaining) ||
      s.remaining > (duration[s.rank] ?? 0) ||
      s.practice > required[r] ||
      (!s.rank && s.practice) ||
      ((s.rank === 2 || (s.rank === 1 && s.remaining)) &&
        s.practice < required[r])
    )
      return false;
    const billed = s.rank + Number(!!s.remaining);
    const elapsed =
      duration.slice(0, billed).reduce((a, b) => a + b, 0) - s.remaining;
    if (s.started + elapsed + s.practice > w.time) return false;
    if (s.remaining && r === "補給員" && w.staff && available(w, r))
      return false;
    paid += fee.slice(0, billed).reduce((a, b) => a + b, 0);
  }
  return (w.finance?.totals.wages ?? 0) >= paid;
}
export function lessonPanel(
  w: World,
  action: (name: string, run: () => void) => HTMLButtonElement,
  notify: (s: string) => void,
) {
  const rows = roles.map((r) => {
    const button = action("", () => {
      const reasonNow = reason(w, r);
      if (reasonNow) return notify(reasonNow);
      if (
        !confirm(
          button.textContent + "？上課期間照常計薪，暫停一般派工，學費不退。",
        )
      )
        return;
      notify(trainStaff(w, r) || r + "開始受訓");
    });
    return () => {
      const s = w.skills?.[r],
        rank = s?.rank ?? 0;
      const title = r === "補給員" ? "分揀卸貨" : "隔離與門閂檢修";
      const cost =
        rank === 2
          ? "已結訓"
          : levels[rank] +
            " $" +
            fee[rank] +
            " · " +
            duration[rank] / 10 +
            " 秒";
      const activity = s?.remaining
        ? (available(w, r) || "上課中") + " · 剩 " + s.remaining / 10 + " 秒"
        : cost;
      const effect = r === "補給員" ? unload : rescue;
      const note =
        rank === 1 ? " · 實務 " + s!.practice + "/" + required[r] : "";
      const text = r + "　" + title + "\n" + activity + note;
      if (button.textContent !== text) button.textContent = text;
      const disabled = reason(w, r);
      button.disabled = !!disabled;
      return (
        r +
        " " +
        effect[rank] / 10 +
        " 秒" +
        (rank < 2 ? " → " + effect[rank + 1] / 10 + " 秒" : "") +
        (disabled && !s?.remaining ? " · " + disabled : "")
      );
    };
  });
  return () => rows.map((fn) => fn()).join("\n");
}
