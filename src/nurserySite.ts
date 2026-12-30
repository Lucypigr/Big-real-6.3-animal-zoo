import { accessRules, links, near, type World } from "./world.ts";
import { care } from "./care.ts";
import { inUse } from "./flight.ts";
type Animal = World["animals"][number];
function distances(w: World, area: Set<number>, match: (p: number) => boolean) {
  const result = new Map<number, number>();
  for (const p of area) if (match(p)) result.set(p, 0);
  for (const [p, n] of result)
    for (const q of links(w, p))
      if (area.has(q) && !result.has(q)) result.set(q, n + 1);
  return result;
}
// Multi-source paths from every usable feeding spot to its habitat.
export function feedingArea(
  w: World,
  cells: Set<number>,
  fish: boolean,
  extra?: number,
) {
  const trays = new Set<number>(),
    lanes = new Set<number>();
  for (const p of cells)
    for (const q of fish ? near(p, w) : [p]) {
      if (
        (w.land[q].type === "食臺" || q === extra) &&
        w.land[q].h === w.land[p].h
      ) {
        trays.add(q);
        if (q === extra || w.land[q].stock > 0) lanes.add(p);
      }
    }
  const costs = distances(w, cells, (p) => lanes.has(p));
  const longest = Math.max(0, ...costs.values());
  const route: number[] = [];
  for (const [p, cost] of costs)
    if (cost === longest) {
      route.push(p);
      break;
    }
  for (let n = longest; n > 0; n--) {
    const next = links(w, route.at(-1)!).find((q) => costs.get(q) === n - 1)!;
    route.push(next);
  }
  let total = 0;
  for (const cost of costs.values()) total += cost;
  return { trays, longest, route, total, lanes };
}
// Two reverse flood fills identify the shortest paths along the actual
// habitat graph. A blocked route is a fallback only, never a spawn site.
export function nurserySite(w: World, dam: Animal) {
  const { cells } = care(w, dam);
  const { food, drink, fish } = accessRules(w, dam);
  const alarm = w.watch?.incident;
  const reserved = alarm ? w.animals.find(a=>a.id===alarm.id)?.path : undefined;
  const free = new Set(
    [...cells].filter(
      (p) =>
        alarm?.inside !== p && !reserved?.includes(p) &&
        !(w.vet && (w.vet.staff.p===p || w.vet.staff.path[0]===p)) &&
        !(w.keeper && (w.keeper.p === p || w.keeper.path[0] === p)) &&
        !w.animals.some((b) => inUse(b, p)),
    ),
  );
  const feeding = (p: number) => food(p) !== undefined;
  const meals = distances(w, free, feeding),
    water = distances(w, free, drink);
  const allMeals = distances(w, cells, feeding),
    allWater = distances(w, cells, drink);
  let best = Infinity,
    selected: number | undefined;
  for (const p of free) {
    if (w.land[p].type !== (fish ? "池塘" : "草地")) continue;
    const meal = meals.get(p) ?? (allMeals.get(p) ?? Infinity) + 2;
    const sip = fish ? 0 : (water.get(p) ?? (allWater.get(p) ?? Infinity) + 2);
    // Stay close to the parent if the first approach is short and clear.
    if (meal <= 2 && sip <= 2) return p;
    const score = meal * 2 + sip;
    if (score < best) {
      selected = p;
      best = score;
    }
  }
  return selected;
}
