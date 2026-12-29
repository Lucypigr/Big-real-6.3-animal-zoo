import {
  catalog,
  displaySpecies,
  fares,
  type World,
  type Species,
} from "./world.ts";
import { openLedger } from "./finance.ts";
import { inSession } from "./openDay.ts";
import { underwrite } from "./sandboxCash.ts";
import { stars } from "./reviews.ts";

export const adFee = 75;
type Response = {
  size: number;
  status: "休園" | "天候" | "無席" | "超價" | "購票";
  fee?: number;
  first?: number;
};
export type Campaign = {
  start: number;
  species: Species;
  discount: 0 | 10;
  cost: number;
  waves: Response[];
  left: number;
  stars: number;
  seen: number;
  cancelled?: number;
};
// All ten slots occur on odd ticks, between regular admissions. Each invitation
// competes for actual deck capacity before anyone can redeem the coupon.
function when(c: Campaign, index: number) {
  return c.start + 13 - (c.start % 2) + index * 52;
}
export function running(w: World) {
  const c = w.campaign;
  return !!c && c.cancelled === undefined && c.waves.length < 10;
}
export function results(c: Campaign) {
  let sales = 0,
    entered = 0,
    closed = 0,
    denied = 0,
    unavailable = 0;
  for (const a of c.waves) {
    if (a.status === "購票") {
      sales += a.size * a.fee!;
      entered += a.size;
    } else if (a.status === "超價") denied += a.size;
    else if (a.status === "無席") unavailable += a.size;
    else closed += a.size;
  }
  return {
    sales,
    entered,
    closed,
    denied,
    unavailable,
    pending: entered - c.left,
  };
}
export function promote(w: World, species: Species, discount: 0 | 10) {
  if (running(w)) return "已有主題活動";
  if (w.campaign && results(w.campaign).pending) return "請等上一批遊客離園";
  if (inSession(w)) return "請先結束開放日";
  if (!w.open) return "請先開園";
  if (discount !== 0 && discount !== 10) return "請選擇票券";
  if (!displaySpecies(w).has(species))
    return "需有可達且看得到主題動物的觀景臺";
  if (w.cash < adFee) return "宣傳費不足";
  openLedger(w);
  w.cash -= adFee;
  w.spent += adFee;
  underwrite(w, adFee);
  w.campaign = {
    start: w.time,
    species,
    discount,
    cost: (w.campaign?.cost ?? 0) + adFee,
    waves: [],
    left: 0,
    seen: 0,
    stars: 0,
  };
  return "";
}
export function stopAds(w: World) {
  if (!running(w)) return "已停止發券";
  w.campaign!.cancelled = w.time;
  return "";
}
export function invitation(w: World) {
  const c = w.campaign;
  if (!c || !running(w) || when(c, c.waves.length) !== w.time) return;
  return c;
}
export function campaignExit(w: World, g: World["guests"][number]) {
  const c = w.campaign!;
  if (
    !c.waves.some(
      (r) =>
        r.first !== undefined && g.id >= r.first && g.id < r.first + r.size,
    )
  )
    return;
  c.left++;
  c.stars += stars(g.visit!);
  if (g.visit!.favorite) c.seen++;
}
const nat = (v: number) => Number.isSafeInteger(v) && v >= 0;
export function validCampaign(w: World) {
  const c = w.campaign;
  if (c === undefined) return true;
  if (
    !c ||
    !w.finance ||
    !Object.hasOwn(catalog, c.species) ||
    !Array.isArray(c.waves) ||
    c.waves.length > 10 ||
    ![c.start, c.cost, c.left, c.stars, c.seen].every(nat) ||
    !c.cost ||
    c.cost % adFee ||
    c.cost > w.spent ||
    c.start < w.finance.opened ||
    c.start > w.time ||
    ![0, 10].includes(c.discount) ||
    c.stars < c.left ||
    c.stars > 5 * c.left ||
    c.seen > c.left ||
    (c.cancelled !== undefined &&
      (!nat(c.cancelled) ||
        c.cancelled < c.start ||
        c.cancelled > w.time ||
        c.waves.length === 10)) ||
    (inSession(w) && running(w))
  )
    return false;
  const end = c.cancelled ?? w.time;
  let last = -1,
    present = 0;
  for (let i = 0; i < 10; i++) {
    const r = c.waves[i],
      t = when(c, i);
    if (t > end) return i === c.waves.length && balanced();
    if (!r || ![1, 2, 3].includes(r.size)) return false;
    if (r.status !== "購票") {
      if (
        !["休園", "天候", "無席", "超價"].includes(r.status) ||
        r.first !== undefined ||
        r.fee !== undefined
      )
        return false;
      continue;
    }
    const id = r.first;
    if (
      id === undefined ||
      !nat(id) ||
      id <= last ||
      id + r.size > w.next ||
      !fares.some((f) => f - c.discount === r.fee)
    )
      return false;
    last = id + r.size - 1;
    for (const g of w.guests) {
      if (g.id < id || g.id > last) continue;
      if (
        g.visit?.entered !== t ||
        g.interest !== c.species ||
        g.budget > 70 - r.fee!
      )
        return false;
      present++;
    }
  }
  return balanced();
  function balanced() {
    const r = results(c!);
    return (
      r.sales <= w.tickets &&
      r.denied <= w.pricing.declined &&
      r.pending === present
    );
  }
}
