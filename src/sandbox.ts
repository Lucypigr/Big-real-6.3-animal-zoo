import type { World } from "./world.ts";
import { active, type Aid } from "./expedition.ts";
import { openLedger } from "./finance.ts";
import { invalidateGrid } from "./utilities.ts";

export const options: Partial<Record<Aid, string>> = {
  無限資金:
    "預支週轉金 $1,000,000，另補足原欠額。每筆實付支出獲等額補貼，借款本金照還。關閉收回週轉金，已補貼不追繳。",
  福利保護: "飢渴與缺水電仍會發生，免除這些需求及追逐造成的健康損失。",
  預防疾病: "防止棲熱新發病。已生病者仍須治療，檢疫照常。",
  安全門閂: "停止累積自然逃逸風險。保全演練、既有警報和救援仍需處理。",
  節育: "停止新配對。已懷孕者仍可生產。",
  快速研究: "新委託和新研究工時減半。已開工項目保留原定工期。",
  自然陣雨: "每 180 秒觸發陣雨。關閉後不再觸發，現有降雨與四季獨立。",
  成果試用:
    "立即套用六科研究效果。分析室、專案與紀錄獨立，關閉後只保留正式完成的成果。",
};
export const controls = Object.keys(options) as Aid[];
export function budgetMode(w: World, on: boolean) {
  const e = w.expedition;
  if (e?.mode !== "沙盒" || !!e.backing?.float === on) return;
  openLedger(w);
  const b = (e.backing ??= { paid: 0, float: 0 });
  const next = on ? 1000000 + Math.max(0, -w.cash) : 0;
  w.cash += next - b.float;
  b.float = next;
}
export function toggle(w: World, aid: Aid) {
  const e = w.expedition;
  if (e?.mode !== "沙盒" || !controls.includes(aid)) return "僅限沙盒可調選項";
  const on = !active(w, aid);
  if (aid === "無限資金") budgetMode(w, on);
  if (aid === "成果試用") invalidateGrid(w);
  if (aid === "快速研究" && w.research) {
    const r = w.research;
    // Freeze old saves' inferred pace before changing the default.
    for (const project of [...r.completed, ...(r.current ? [r.current] : [])])
      project.accelerated ??= !on;
  }
  if (on) e.rules.push(aid);
  else e.rules = e.rules.filter((a) => a !== aid);
  return "";
}

// A normal switch always rotates the transient slot. Only crossing the
// sandbox boundary writes the dedicated return slot. Save errors abort entry.
export function protectSwitch(
  w: World,
  next: World,
  save: (slot: string) => boolean,
) {
  if (!save("切換前")) return false;
  if (next.expedition?.mode === "沙盒" && w.expedition?.mode !== "沙盒")
    return save("沙盒前");
  return true;
}
