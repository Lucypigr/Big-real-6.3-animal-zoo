import { problem, services } from "./amenities.ts";
import { crewRoute } from "./staffRoad.ts";
import { guestSpeed, keeperSpeed, type World } from "./world.ts";

export function startCircuit(w: World) {
  const v = w.amenities?.vendor;
  if (!v) return "請先聘果攤員";
  if (v.circuit) return "已啟用自動巡攤";
  if (
    Object.values(w.amenities!.sites).filter((s) => s.kind === "鮮果攤")
      .length < 2
  )
    return "請先設置兩座鮮果攤";
  v.circuit = true;
  dispatchVendor(w);
  return "";
}

// Include incoming bookings before the queue forms. Estimate the final
// self-service checkout from the existing line, arrivals and walking times.
export function dispatchVendor(w: World) {
  const v = w.amenities?.vendor;
  if (!v?.circuit || w.watch?.incident) return;
  const k = v.staff;
  const arrivals = new Map<number, number[]>();
  for (const g of w.guests) {
    if (!g.outing?.detour || w.amenities!.sites[g.goal]?.kind !== "鮮果攤")
      continue;
    const times = arrivals.get(g.goal) ?? [];
    times.push(
      g.path.length
        ? Math.ceil((1 - g.t) / guestSpeed) +
            (g.path.length - 1) * Math.ceil(1 / guestSpeed)
        : 0,
    );
    arrivals.set(g.goal, times);
  }
  const current = v.site;
  const usable = current !== undefined && !problem(w, current);
  // Finish bookings at the assigned counter before switching. A closure
  // overrides the assignment but never changes the edge already in use.
  if (usable && arrivals.has(current)) return;
  let next = usable ? current : undefined;
  let best = 0,
    nearest = Infinity;
  const from = k.path[0] ?? k.p;
  for (const [key, s] of Object.entries(w.amenities!.sites)) {
    const p = Number(key);
    if (s.kind !== "鮮果攤" || p === current) continue;
    const times = arrivals.get(p);
    if (!times && usable) continue;
    if (problem(w, p)) continue;
    const path = crewRoute(w, from, (n) => n === p);
    if (!path) continue;
    const eta =
      path.length * Math.ceil(1 / keeperSpeed) +
      (k.path.length ? Math.ceil((1 - k.t) / keeperSpeed) : 0);
    let orders = 0;
    if (times) {
      times.sort((a, b) => a - b);
      let end = 0;
      for (const [index, t] of times.entries()) {
        end =
          Math.max(t, end) +
          services.鮮果攤.ticks -
          (index === 0 ? w.land[p].service : 0);
        if (eta < end) orders++;
      }
    }
    if (!orders && usable) continue;
    if (orders > best || (orders === best && eta < nearest)) {
      next = p;
      best = orders;
      nearest = eta;
    }
  }
  if (next === current) return;
  k.job = null;
  if (next === undefined) delete v.site;
  else v.site = next;
}
