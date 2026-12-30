import { edit, near, price, type World } from "./world.ts";
import { naturalTree } from "./woodland.ts";

// Test the usual construction locks without billing for a temporary fence.
export function waitingLotError(w: World, p: number, q: number) {
  const c = w.land[q];
  if (
    !near(p, w).includes(q) ||
    c?.type !== "草地" ||
    c.h !== w.land[p].h ||
    c.wingOf !== undefined ||
    c.bush ||
    c.surface ||
    w.enrichment?.[q]
  )
    return "請選站旁一格同高空地";
  if (naturalTree(w, q)) return "請保留樹木或先確認砍伐";
  const probe = structuredClone(w);
  probe.cash = Math.max(probe.cash, price.圍欄);
  return edit(probe, q, "圍欄") || "";
}
