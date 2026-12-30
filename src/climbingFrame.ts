import {nativeOak} from "./woodland.ts";
import {underBridge,linked,crossing} from "./treetop.ts";
import type { World } from "./world.ts";
import { safetyLock } from "./safety.ts";
import { inUse as servicing } from "./personnel.ts";
import { inUse } from "./flight.ts";
import { construction } from "./journal.ts";
import { allocate, openLedger } from "./finance.ts";
export const platformHeight = 2.4,
  postOffset = 0.45,
  canopyLife = 12;
export const canopyPrices = { 搭建: 120, 維護: 25, 拆除: 10, 啟用: 0, 停用: 0 };
export type CanopyWork = keyof typeof canopyPrices;
export type Frame = { open: boolean; uses: number; serviced: number };
export type Canopy = {
  version: 1;
  sites: Record<number, Frame>;
  builds: number;
  repairs: number;
};
export function canopyAt(w: World, p: number): Frame | undefined {
  return w.canopy?.sites[p];
}
export const remaining = (s: Frame) => canopyLife - s.uses + s.serviced;
export function canClimb(w: World, p: number) {
  const s = canopyAt(w, p);
  return !!s?.open && remaining(s) > 0 && w.land[p]?.type === "草地";
}
export function wearCanopy(w: World, p: number) {
  const s = canopyAt(w, p);
  if (s && canClimb(w, p)) s.uses++;
}
export function buildCanopy(w: World, p: number) {
  return changeCanopy(w, p, "搭建");
}
export function changeCanopy(w: World, p: number, op: CanopyWork) {
  if (
    !Object.hasOwn(canopyPrices, op) ||
    !Number.isInteger(p) ||
    w.land[p]?.type !== "草地"
  )
    return "請選園內草地";
  if(w.treetop&&underBridge(w,p))return "請避開樹冠棧道";
  if(w.treetop&&crossing(w,p))return "動物正在使用攀爬架或樹冠棧道";
  if(w.treetop&&op==="拆除"&&linked(w,p))return "請先拆除連接此處的樹冠棧道";
  const s = canopyAt(w, p),
    building = op === "搭建",
    physical = building || op === "維護" || op === "拆除";
  if (building) {
    if (s || w.enrichment?.[p]) return "此處已有富化設施";
  } else {
    if (!s) return "此處沒有攀爬架";
    if (op === "維護" && s.serviced === s.uses) return "目前無需維護";
    if (op === "啟用" && !remaining(s)) return "請先維護攀爬架";
    if ((op === "啟用" && s.open) || (op === "停用" && !s.open))
      return "狀態未變更";
  }
  if (w.watch && safetyLock(w, p)) return "請先完成現場救援";
  if (w.animals.some((a) => a.climb?.site === p))
    return "動物正在攀爬，請等牠落地";
  if (
    physical &&
    (w.animals.some((a) => inUse(a, p)) ||
      w.keeper?.p === p ||
      w.keeper?.path[0] === p ||
      w.vet?.staff.p === p ||
      w.vet?.staff.path.includes(p) ||
      (w.personnel && servicing(w, p)))
  )
    return "動物或員工使用中，請稍候";
  const cost = canopyPrices[op];
  if (cost && w.cash < cost) return "資金不足";
  if (physical) {
    openLedger(w);
    const h = (w.canopy ??= { version: 1, sites: {}, builds: 0, repairs: 0 });
    if (building) {
      if(nativeOak(p))w.land[p].clearedOak=true;
      h.builds++;
      h.sites[p] = { open: true, uses: 0, serviced: 0 };
    } else if (op === "維護") {
      h.repairs++;
      s!.serviced = s!.uses;
    } else delete h.sites[p];
    construction(w, p);
    w.cash -= cost;
    w.spent += cost;
    allocate(w, op === "維護" ? "maintenance" : "construction", cost);
  } else s!.open = op === "啟用";
  return "";
}
export function validCanopy(w: World) {
  const h = w.canopy;
  if (h === undefined) return w.animals.every((a) => a.climb === undefined);
  const nat = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    !h ||
    h.version !== 1 ||
    !nat(h.builds) ||
    !h.builds ||
    !nat(h.repairs) ||
    !h.sites ||
    typeof h.sites !== "object" ||
    Array.isArray(h.sites)
  )
    return false;
  const keys = Object.keys(h.sites);
  if (
    keys.length > h.builds ||
    h.builds * canopyPrices.搭建 +
      (h.builds - keys.length) * canopyPrices.拆除 >
      (w.finance?.totals.construction ?? 0) ||
    h.repairs * canopyPrices.維護 > (w.finance?.totals.maintenance ?? 0)
  )
    return false;
  let repairs = 0;
  for (const k of keys) {
    const p = Number(k),
      s = h.sites[p];
    if (
      !nat(p) ||
      String(p) !== k ||
      w.land[p]?.type !== "草地" ||
      w.enrichment?.[p] ||
      !s ||
      typeof s.open !== "boolean" ||
      !nat(s.uses) ||
      s.uses > w.time ||
      !nat(s.serviced) ||
      s.serviced > s.uses ||
      remaining(s) < 0
    )
      return false;
    repairs += Math.ceil(s.serviced / canopyLife);
  }
  return repairs <= h.repairs;
}
