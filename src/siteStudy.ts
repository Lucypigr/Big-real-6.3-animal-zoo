import { edit, gate, route, tick, type World } from "./world.ts";
import { issue as giftIssue, repairGift, damage, receipts } from "./gift.ts";
import { issue as roomIssue, residents, bill, repairRoom } from "./inn.ts";
import { outsource, limit } from "./personnel.ts";
import { closing, siteWages, toggleReserve } from "./shifts.ts";

export type ShopRole = "售貨員" | "房務員";
export const horizon = 1200;
export type Choice = "現況" | "替班" | "整備" | "替班與整備";
export function sites(w: World, role: ShopRole) {
  return role === "售貨員"
    ? (w.retail?.sites ?? [])
    : Object.keys(w.inns?.sites ?? {}).map(Number);
}
function open(w: World, role: ShopRole, p: number) {
  return role === "售貨員" ? w.land[p].gift!.open : w.inns!.sites[p].open;
}
export function prepareSites(source: World, role: ShopRole, choice: Choice) {
  const w = structuredClone(source);
  const steps: { p?: number; text: string }[] = [];
  let error = "";
  if (choice.includes("替班")) {
    const e = w.shifts?.[role];
    const text = !e?.reserve
      ? "增聘替班"
      : e.reserve.enabled
        ? "暫停替班"
        : "恢復替班";
    error = toggleReserve(w, role);
    if (!error) steps.push({ text });
  }
  if (choice.includes("整備") && !error) {
    for (const p of sites(w, role)) {
      if (!open(w, role, p)) continue;
      const inn = role === "房務員";
      if (inn ? w.inns!.sites[p].wear >= 8 : damage(w, p) >= limit) {
        error = inn
          ? repairRoom(w, p)
          : w.personnel
            ? outsource(w, p)
            : repairGift(w, p);
        if (error) break;
        steps.push({ p, text: inn ? "整修" : "外包檢修" });
      }
      if (w.land[p].stock <= 10) {
        error = edit(w, p, "補料");
        if (error) break;
        steps.push({ p, text: inn ? "寢具 +10" : "庫存 +10" });
      }
    }
    if (!error && !steps.some((s) => s.p !== undefined))
      error = "沒有需要補貨或故障的營業門店";
  }
  if (error) return { error } as const;
  return { draft: w, steps, cost: source.cash - w.cash } as const;
}
function block(w: World, r: ShopRole, p: number, linked: boolean) {
  if (!open(w, r, p)) return "未開店";
  if (!linked) return "步道不通";
  const reason = r === "售貨員" ? giftIssue(w, p) : roomIssue(w, p);
  if (reason) return reason;
  if (closing(w, r)) return "交班停接";
  if (r === "房務員") {
    const list = residents(w, p);
    if (list.length >= 2) return "滿房";
    if (w.inns!.sites[p].wear + list.length >= 8) return "整修前保留";
    if (
      w.land[p].stock <=
      list.filter((g) => g.outing!.room!.arrived === undefined).length
    )
      return "缺寢具";
  }
  return "";
}
export function studySites(source: World, role: ShopRole, choice: Choice) {
  const plan = prepareSites(source, role, choice);
  if (!plan.draft) return { choice, error: plan.error };
  const w = plan.draft;
  const income = (p: number) =>
    role === "售貨員" ? receipts(w.land[p].gift!) : bill(w.inns!.sites[p]);
  const rows = sites(w, role).map((p) => ({
    p,
    start: income(p),
    linked: !!route(w, gate, false, (q) => q === p),
    blocked: {} as Record<string, number>,
  }));
  let low = w.cash;
  const pay = siteWages(w, role);
  for (let i = 0; i < horizon; i++) {
    tick(w);
    low = Math.min(low, w.cash);
    for (const row of rows) {
      const why = block(w, role, row.p, row.linked);
      if (why) row.blocked[why] = (row.blocked[why] ?? 0) + 1;
    }
  }
  const details = rows.map(({ p, start, blocked }) => ({
    p,
    blocked,
    earned: income(p) - start,
    stock: w.land[p].stock,
  }));
  return {
    choice,
    steps: plan.steps,
    cost: plan.cost,
    low,
    cash: w.cash,
    wages: siteWages(w, role) - pay,
    revenue: details.reduce((s, r) => s + r.earned, 0),
    details,
  };
}
export type SiteReport = ReturnType<typeof studySites>;
