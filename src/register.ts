import type { World } from "./world.ts";

// Supplementary location detail, never a second cash account. Historical
// transactions without a site stay in the park total.
export type Register = {
  start: number;
  upkeep: number;
  gifts: Record<number, number>;
  rooms: Record<number, number>;
  amenities: Record<number, number>;
  hiring: Record<number, number>;
  repairs: Record<number, number>;
};
type Detail = Exclude<keyof Register, "start" | "upkeep">;
export const emptyRegister = (start: number): Register => ({
  start,
  upkeep: 0,
  gifts: {},
  rooms: {},
  amenities: {},
  hiring: {},
  repairs: {},
});
export function postSite(w: World, kind: Detail, p: number, amount: number) {
  const f = w.finance;
  if (!f) return;
  const m = (f.register ??= emptyRegister(w.time))[kind];
  m[p] = (m[p] ?? 0) + amount;
}
export function fixedCosts(w: World, amount: number) {
  const f = w.finance;
  if (f) (f.register ??= emptyRegister(w.time)).upkeep += amount;
}
export type Page = {
  tick: number;
  register?: Register;
  maintenance: number;
  wages: number;
  gifts?: number;
  rooms?: number;
  amenities?: number;
};
const kinds = ["gifts", "rooms", "amenities", "hiring", "repairs"] as const;
const nat = (x: number) => Number.isSafeInteger(x) && x >= 0;
const sum = (m?: Record<number, number>) =>
  Object.values(m ?? {}).reduce((a, b) => a + b, 0);
export function registerPage(
  r: Register | undefined,
  at: number,
  opened: number,
  size: number,
) {
  if (r === undefined) return true;
  if (!r || !nat(r.start) || r.start > at || r.start < opened || !nat(r.upkeep))
    return false;
  return kinds.every((k) => {
    const m = r[k];
    if (!m || typeof m !== "object" || Array.isArray(m)) return false;
    return Object.entries(m).every(
      ([p, n]) => String(+p) === p && nat(+p) && +p < size && nat(n) && n > 0,
    );
  });
}
// The four types are subsets of already posted income and expenses.
// No detailed period can exceed the matching cash movement.
export function consistent(from: Page, to: Page) {
  const a = from.register,
    b = to.register;
  if (!b) return !a;
  if (
    a &&
    (a.start !== b.start ||
      a.upkeep > b.upkeep ||
      kinds.some((k) =>
        Object.entries(a[k]).some(([p, n]) => n > (b[k][+p] ?? 0)),
      ))
  )
    return false;
  const d = (k: Detail) => sum(b[k]) - sum(a?.[k]);
  return (
    (["gifts", "rooms", "amenities"] as const).every((k) => {
      const income = (to[k] ?? 0) - (from[k] ?? 0);
      return a ? d(k) === income : d(k) <= income;
    }) &&
    d("hiring") <= to.wages - from.wages &&
    b.upkeep - (a?.upkeep ?? 0) + d("repairs") <=
      to.maintenance - from.maintenance
  );
}
type Site = { p: number; sales: number; supplies: number };
export function registerRows(from: Page, to: Page, sites: Site[]) {
  const a = from.register,
    b = to.register;
  const delta = (k: Detail, p: number) => (b?.[k][p] ?? 0) - (a?.[k][p] ?? 0);
  const keys = new Set(sites.map((s) => s.p));
  for (const k of kinds)
    for (const p of Object.keys(b?.[k] ?? {})) keys.add(+p);
  const byCell = new Map(sites.map((s) => [s.p, s]));
  const rows = [...keys]
    .map((p) => {
      const s = byCell.get(p);
      const gifts = delta("gifts", p),
        rooms = delta("rooms", p),
        amenities = delta("amenities", p),
        sales = s?.sales ?? 0;
      const hiring = delta("hiring", p),
        repairs = delta("repairs", p),
        supplies = s?.supplies ?? 0;
      const gross = sales + gifts + rooms + amenities,
        cost = hiring + repairs + supplies;
      return {
        p,
        gifts,
        rooms,
        amenities,
        sales,
        hiring,
        repairs,
        supplies,
        gross,
        cost,
        balance: gross - cost,
      };
    })
    .filter((r) => r.gross || r.cost)
    .sort((a, b) => a.balance - b.balance || a.p - b.p);
  return { rows, upkeep: (b?.upkeep ?? 0) - (a?.upkeep ?? 0), partial: !a };
}
