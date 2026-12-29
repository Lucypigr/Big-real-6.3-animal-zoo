import type { World } from "./world.ts";

// Cash checks still apply to finite parks. The sandbox temporarily advances
// working capital so ordinary transactions can run unmodified, then matches
// each actual expense. Income, inventory, credit and debt remain independent.
export type Backing = { float: number; paid: number };
export function cashSupport(w: World) {
  const b = w.expedition?.backing;
  return b ? b.float + b.paid : 0;
}
export function underwrite(w: World, amount: number) {
  const b = w.expedition?.backing;
  if (!b?.float) return;
  w.cash += amount;
  b.paid += amount;
}
export function validBacking(w: World) {
  const e = w.expedition,
    b = e?.backing;
  if (!e) return true;
  const on = e.rules.includes("無限資金");
  if (b === undefined) return !on;
  return (
    !!b &&
    !!w.finance &&
    e.mode === "沙盒" &&
    Number.isSafeInteger(b.paid) &&
    b.paid >= 0 &&
    b.paid <= w.spent &&
    Number.isSafeInteger(b.float) &&
    (on ? b.float >= 1000000 && b.float <= 1000000 + w.spent : b.float === 0)
  );
}
