import { postSite } from "./register.ts";
import { onShift, closing, sitePayDue, siteWages, creditFieldTask } from "./shifts.ts";
import { discard } from "./cleaning.ts";
import { allocate, openLedger } from "./finance.ts";
import { limit, usedFacility } from "./personnel.ts";
import { gate, route, serviceRules, type World } from "./world.ts";
import { supplied } from "./utilities.ts";
import { finalStop } from "./outing.ts";

export const goods = ["棲地明信片", "動物木雕"] as const;
export type Product = (typeof goods)[number];
export const prices = { 棲地明信片: 15, 動物木雕: 25 };
export type Sales = { cards: number; carvings: number };
export type Gift = Sales & {
  product: Product;
  hired: boolean;
  open: boolean;
  wear: number;
};
export type Retail = Sales & {
  hours: number;
  income: number;
  wages: number;
  hires: number;
  sites: number[];
  redirects: number;
  retired?: Sales & { hires: number };
};
type Guest = World["guests"][number];
export const units = (r: Sales) => r.cards + r.carvings;
export const receipts = (r: Sales) =>
  r.cards * prices.棲地明信片 + r.carvings * prices.動物木雕;
export function openShop(w: World, p: number) {
  openLedger(w);
  const r = (w.retail ??= {
    sites: [],
    hours: 0,
    wages: 0,
    income: 0,
    cards: 0,
    carvings: 0,
    redirects: 0,
    hires: 0,
  });
  r.sites.push(p);
  w.land[p].gift = {
    hired: false,
    open: false,
    wear: 0,
    cards: 0,
    carvings: 0,
    product: "棲地明信片",
  };
}
export function closeShop(w: World, p: number) {
  const r = w.retail!;
  r.sites = r.sites.filter((q) => q !== p);
  const s = w.land[p].gift!;
  const retired = (r.retired ??= { cards: 0, carvings: 0, hires: 0 });
  retired.cards += s.cards;
  retired.carvings += s.carvings;
  retired.hires += Number(s.hired);
  delete w.land[p].gift;
}
function charge(w: World, n: number, kind: "maintenance" | "wages") {
  w.cash -= n;
  w.spent += n;
  allocate(w, kind, n);
}
export function toggleClerk(w: World, p: number) {
  const gift = w.land[p]?.gift;
  if (!gift) return "找不到禮品店";
  if (!gift.hired) {
    if (w.cash < 55) return "招募需要 $55";
    charge(w, 55, "wages");
    postSite(w,"hiring",p,55);
    gift.hired = true;
    w.retail!.hires++;
  }
  gift.open = !gift.open;
  return "";
}
export function changeProduct(w: World, p: number, product: Product) {
  const s = w.land[p]?.gift;
  if (!s || !goods.includes(product)) return "請選既有店舖及合法品項";
  if (w.guests.some((g) => g.phase === 1 && g.goal === p))
    return "仍有顧客，請暫停營業並等候離店";
  s.product = product;
  return "";
}
export const damage = (w: World, p: number) =>
  w.personnel?.wear[p] ?? w.land[p]?.gift?.wear ?? 0;
export function repairGift(w: World, p: number) {
  const g = w.land[p]?.gift;
  if (!g || !g.wear || w.personnel) return "請確認耗損或至員工管理派工";
  if (w.cash < 40) return "外包需要 $40";
  charge(w, 40, "maintenance");
  postSite(w,"repairs",p,40);
  g.wear = 0;
  return "";
}
export function payroll(w: World) {
  if (!onShift(w,"售貨員")) return;
  const r = w.retail!;
  for (const p of r.sites)
    if (w.land[p].gift!.open && sitePayDue(w,"售貨員",++r.hours)) {
      r.wages += 8;
      charge(w, 8, "wages");
    }
}
export function issue(w: World, p: number) {
  const c = w.land[p],
    s = c?.gift;
  if (!s?.hired) return "待招募";
  if (!s.open) return "休店";
  if (!onShift(w,"售貨員")) return "換班休店";
  if (damage(w, p) >= limit) return "故障";
  if (!supplied(w, p)) return "水電中斷";
  if (!c.stock) return "缺貨";
  return "";
}
export function affordable(g: Guest, s: Gift) {
  if (!g.visit?.views || g.visit.gift || g.budget < prices[s.product])
    return false;
  return (
    s.product === "棲地明信片" ||
    g.visit.favorite ||
    g.visit.learned ||
    g.outing?.kind === "家庭"
  );
}
export function shopRoute(w: World, g: Guest) {
  if (closing(w,"售貨員")) return;
  let best: number[] | undefined,
    score = Infinity;
  for (const p of w.retail!.sites) {
    const c = w.land[p],
      s = c.gift!;
    if (g.p === p || issue(w, p) || !affordable(g, s)) continue;
    const load = w.guests.filter((a) => a.phase === 1 && a.goal === p).length;
    if (load >= Math.min(c.stock, serviceRules.禮品店.limit)) continue;
    const path = route(w, g.p, false, (n) => n === p);
    if (!path?.length) continue;
    const value =
      path.length * 16 +
      load * serviceRules.禮品店.ticks -
      (s.product === "動物木雕" ? 50 : 0);
    if (value < score) {
      score = value;
      best = path;
    }
  }
  return best;
}
// Receipts are only issued after the head of the physical queue has spent
// the required time at the till. A guest may try one alternative shop.
export function checkout(w: World, g: Guest) {
  const c = w.land[g.p],
    s = c.gift!,
    r = w.retail!,
    rule = serviceRules.禮品店;
  const waiting = c.queue.includes(g.id);
  const failed =
    !!issue(w, g.p) ||
    !affordable(g, s) ||
    (!waiting && c.queue.length >= rule.limit) ||
    g.wait >= 140;
  if (!failed) {
    if (!waiting) c.queue.push(g.id);
    g.wait++;
    if (c.queue[0] !== g.id) {
      g.visit!.giftWait = (g.visit!.giftWait ?? 0) + 1;
      return;
    }
    if (++c.service < rule.ticks) return;
    const price = prices[s.product];
    c.stock--;
    g.budget -= price;
    r.income += price;
    postSite(w,"gifts",g.p,price);
    w.cash += price;
    const item = s.product === "棲地明信片" ? "cards" : "carvings";
    r[item]++;
    creditFieldTask(w,"售貨員");
    s[item]++;
    if (w.cleaning) discard(w,g.p);
    g.visit!.gift = s.product;
    if (w.personnel) usedFacility(w, g.p);
    else s.wear++;
  }
  if (c.queue[0] === g.id) c.service = 0;
  c.queue = c.queue.filter((id) => id !== g.id);
  g.wait = 0;
  if (failed && !g.redirected) {
    const next = shopRoute(w, g);
    if (next) {
      g.redirected = true;
      r.redirects++;
      g.path = next;
      g.goal = next.at(-1)!;
      return;
    }
  }
  delete g.redirected;
  g.phase = 2;
  g.goal = gate;
  g.path = route(w, g.p, false, (n) => n === gate) ?? [];
  if (g.outing) finalStop(w, g);
}
const nat = (x: number) => Number.isSafeInteger(x) && x >= 0;
export function validRetail(w: World) {
  const r = w.retail;
  const shops = w.land.flatMap((c, p) => (c.type === "禮品店" ? [p] : []));
  if (w.land.some((c) => c.type !== "禮品店" && c.gift !== undefined))
    return false;
  if (r === undefined)
    return (
      !shops.length &&
      !w.reviews.some((v) => v.gift || v.giftWait) &&
      !w.guests.some((g) => g.visit?.gift || g.visit?.giftWait)
    );
  if (
    !r ||
    !w.finance ||
    !Array.isArray(r.sites) ||
    r.sites.length !== shops.length ||
    !shops.every((p) => r.sites.includes(p)) ||
    ![
      r.hours,
      r.wages,
      r.cards,
      r.carvings,
      r.hires,
      r.income,
      r.redirects,
    ].every(nat) ||
    r.income !== receipts(r) ||
    r.hours > w.time * r.hires ||
    r.wages !== siteWages(w,"售貨員") ||
    r.wages + 55 * r.hires > w.finance.totals.wages
  )
    return false;
  if (
    r.retired !== undefined &&
    (!r.retired ||
      ![r.retired.cards, r.retired.carvings, r.retired.hires].every(nat))
  )
    return false;
  let cards = r.retired?.cards ?? 0,
    carvings = r.retired?.carvings ?? 0,
    hires = r.retired?.hires ?? 0;
  for (const p of shops) {
    const c = w.land[p],
      s = c.gift!;
    if (
      !s ||
      !goods.includes(s.product) ||
      typeof s.open !== "boolean" ||
      typeof s.hired !== "boolean" ||
      (!s.hired && (s.open || units(s) || c.queue.length)) ||
      (c.stock + units(s)) % 10 !== 0 ||
      !nat(s.cards) ||
      !nat(s.carvings) ||
      !nat(s.wear) ||
      s.wear > Math.min(units(s), w.personnel ? 0 : limit) ||
      c.queue.length > serviceRules.禮品店.limit ||
      c.service >= serviceRules.禮品店.ticks ||
      (!c.queue.length && c.service) ||
      c.queue.some(
        (id) =>
          !w.guests.some(
            (g) =>
              g.id === id &&
              g.phase === 1 &&
              g.visit?.views &&
              !g.visit.gift &&
              g.wait > 0,
          ),
      )
    )
      return false;
    cards += s.cards;
    carvings += s.carvings;
    hires += Number(s.hired);
  }
  return (
    cards === r.cards &&
    carvings === r.carvings &&
    hires === r.hires &&
    units(r) * serviceRules.禮品店.ticks <= r.hours
  );
}
