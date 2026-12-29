import { gatePlan, detourPlan, blockedSites } from "./accessPlan.ts";
import { setCircuit, tick, type World } from "./world.ts";

export function supplyOptions(w: World) {
  const plans = [
    { name: "維持現況", draft: w, doors: [] as number[], rent: false, cost: 0 },
  ];
  if (!w.staff || !w.keeper || w.keeper.cart?.returning || w.watch?.incident)
    return plans;
  const direct = gatePlan(w);
  if (direct.changes.length)
    plans.push({
      name: "加裝工作門",
      draft: direct.draft,
      doors: direct.changes.map((c) => c.tile),
      rent: false,
      cost: direct.cost,
    });
  const cart = structuredClone(w);
  const rent = !cart.keeper!.cart;
  if (rent) {
    if (setCircuit(cart, true)) return plans;
    plans.push({
      name: "只租巡迴車",
      draft: cart,
      doors: [],
      rent: true,
      cost: w.cash - cart.cash,
    });
  }
  const first = gatePlan(cart),
    second = detourPlan(first.draft);
  const doors = [...first.changes, ...second.changes].map((c) => c.tile);
  if (doors.length && (rent || second.changes.length))
    plans.push({
      name: rent ? "租車加開門" : "加開卸貨通道",
      draft: second.draft,
      doors,
      rent,
      cost: w.cash - second.draft.cash,
    });
  return plans;
}

export const supplyHorizon = 3000;
export type SupplyOption = ReturnType<typeof supplyOptions>[number];
export function projectSupply(plan: SupplyOption) {
  // Never advance the draft used for construction, even for the unchanged park.
  const w = structuredClone(plan.draft);
  const blocked = blockedSites(w);
  const food = w.land.flatMap((c, p) => (c.type === "食臺" ? [p] : []));
  const empty = new Map<number, number>();
  const initial = w.keeper?.delivered ?? 0;
  let first: number | undefined,
    low = w.cash,
    health = Infinity,
    subject = "";
  for (let i = 0; i <= supplyHorizon; i++) {
    if (i) tick(w);
    low = Math.min(low, w.cash);
    for (const a of w.animals)
      if (a.health < health) {
        health = a.health;
        subject = a.species + " #" + a.id;
      }
    for (const p of food)
      if (!w.land[p].stock) {
        first ??= i;
        empty.set(p, (empty.get(p) ?? 0) + (i ? 1 : 0));
      }
  }
  return {
    name: plan.name,
    cost: plan.cost,
    doors: plan.doors,
    rent: plan.rent,
    blocked,
    first,
    empty: [...empty].sort((a, b) => b[1] - a[1]),
    health: subject ? health : null,
    subject,
    low,
    cash: w.cash,
    drops: (w.keeper?.delivered ?? initial) - initial,
  };
}
export type Projection = ReturnType<typeof projectSupply>;
