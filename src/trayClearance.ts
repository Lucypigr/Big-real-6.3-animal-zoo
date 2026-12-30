import { crocodilian, crocodileScale } from "./fauna.ts";
import { synapsid, fossilSize } from "./permian.ts";
import { type World, x, z, near, catalog } from "./world.ts";
import { ease } from "./motion.ts";
import { restTicks } from "./encounters.ts";
import { pace } from "./flight.ts";
import { visibleGrowth as growth } from "./growth.ts";
type Animal = World["animals"][number];

// Steer the long rear chain off the approach lane. The muzzle is the pivot
// during the post-meal turn, so neither a meal nor its inventory moves.
export function trayClearance(
  w: World,
  a: Animal,
  fraction: number,
  reserved: Set<number>,
) {
  const rear = a.arrivalFrom;
  if (
    rear === undefined ||
    w.land[a.p].type !== "食臺" ||
    (!crocodilian(a.species) && !synapsid(a.species)) ||
    a.action === "進食" ||
    !near(a.p, w).includes(rear)
  )
    return;
  const dx = x(a.p) - x(rear),
    dz = z(a.p) - z(rear);
  let pressure = 0,
    approaching = false;
  for (const b of w.animals) {
    if (b === a || b.species !== a.species) continue;
    const to = b.path[0] ?? b.p;
    if (b.p !== rear && to !== rear) continue;
    const t =
      b.t > 0
        ? Math.min(1, b.t + (fraction * pace(b, catalog[b.species].speed)) / 10)
        : 0;
    const distance = b.p === rear ? t : 1 - t;
    const reach =
      growth(a, w.time + fraction).scale + growth(b, w.time + fraction).scale;
    const need = ease((reach * fossilSize(a.species) * crocodileScale(a.species) - 1.05 - distance) / 0.68);
    if (need > pressure) {
      pressure = need;
      approaching = b.t > 0 && need < 1;
    }
  }
  if (!pressure) return;
  const side = near(a.p, w).find(
    (p) =>
      (x(p) - x(a.p)) * dx + (z(p) - z(a.p)) * dz === 0 &&
      w.land[p].h === w.land[a.p].h &&
      w.land[p].type === "草地" &&
      // The animal can leave through its own reserved side. Dropping
      // the pivot on the first step would move it back across the queue.
      (!reserved.has(p) || (a.t > 0 && a.path[0] === p)),
  );
  if (side === undefined) return;
  const sign = dx * (z(side) - z(a.p)) - dz * (x(side) - x(a.p));
  const rising =
    a.action === "休息" ? ease((restTicks - a.timer + fraction) / 10) : 1;
  return {
    angle: sign * pressure * rising * 1.34,
    stepping: approaching || rising < 1,
  };
}
