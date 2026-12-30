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

export function projectTea(
  source: World,
  site: number,
  price: TeaPrice,
  days: 1 | 3 = 1,
) {
  if (days !== 1 && days !== 3) throw Error("試算期間限一或三園日");
  const w = structuredClone(source);
  const error = setTeaPrice(w, site, price);
  if (error) throw Error(error);
  const audit: TeaAudit = new Map();
  const shops = w.land.flatMap((c, p) => {
    if (c.type !== "茶屋") return [];
    audit.set(p, new Set());
    return [{ p, price: teaPrice(c), empty: 0, peak: c.queue.length }];
  });
  const daily: {
    cups: number;
    revenue: number;
    own: number;
    empty: number;
    end: number;
  }[] = [];
  const target = shops.find((s) => s.p === site)!;
  let low = w.cash,
    lastSales = w.sales,
    lastOwn = teaRevenue(w.land[site]),
    lastCups = totalCups(w),
    lastEmpty = 0;
  for (let n = 0; n < days * dayTicks; n++) {
    tick(w, audit);
    low = Math.min(low, w.cash);
    for (const s of shops) {
      const c = w.land[s.p];
      if (!c.stock) s.empty++;
      s.peak = Math.max(s.peak, c.queue.length);
    }
    if ((n + 1) % dayTicks === 0) {
      const cups = totalCups(w),
        own = teaRevenue(w.land[site]);
      daily.push({
        cups: cups - lastCups,
        revenue: w.sales - lastSales,
        own: own - lastOwn,
        empty: target.empty - lastEmpty,
        end: w.cash,
      });
      lastSales = w.sales;
      lastCups = cups;
      lastOwn = own;
      lastEmpty = target.empty;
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
  return { site, price, daily, details, cups, revenue, low, end: w.cash };
}
export type TeaTrial = ReturnType<typeof projectTea>;
