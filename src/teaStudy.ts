import { tick, type World } from "./world.ts";
import { dayTicks } from "./finance.ts";
import {
  setTeaPrice,
  teaPrice,
  teaRevenue,
  totalCups,
  type TeaPrice,
  type TeaAudit,
} from "./tea.ts";

export function projectTea(source: World, site: number, price: TeaPrice) {
  const w = structuredClone(source);
  const error = setTeaPrice(w, site, price);
  if (error) throw Error(error);
  const audit: TeaAudit = new Map();
  const shops = w.land.flatMap((c, p) => {
    if (c.type !== "茶屋") return [];
    audit.set(p, new Set());
    return [{ p, price: teaPrice(c), empty: 0, peak: c.queue.length }];
  });
  let low = w.cash;
  for (let n = 0; n < dayTicks; n++) {
    tick(w, audit);
    low = Math.min(low, w.cash);
    for (const s of shops) {
      const c = w.land[s.p];
      if (!c.stock) s.empty++;
      s.peak = Math.max(s.peak, c.queue.length);
    }
  }
  const details = shops.map((s) => {
    const c = w.land[s.p],
      before = source.land[s.p];
    return {
      ...s,
      cups: (c.cups ?? 0) - (before.cups ?? 0),
      revenue: teaRevenue(c) - teaRevenue(before),
      refused: audit.get(s.p)!.size,
      stock: c.stock,
    };
  });
  const cups = totalCups(w) - totalCups(source),
    revenue = w.sales - source.sales;
  if (
    details.reduce((n, s) => n + s.cups, 0) !== cups ||
    details.reduce((n, s) => n + s.revenue, 0) !== revenue
  )
    throw Error("分店與全園茶飲帳不符");
  return { site, price, details, cups, revenue, low, end: w.cash };
}
export type TeaTrial = ReturnType<typeof projectTea>;
