import { route, accessRules, catalog, type World } from "./world.ts";
import { nursery, youth } from "./growth.ts";
type Animal = World["animals"][number];

// Leave in time to reach a resource as it becomes due. The actual intake
// thresholds and the travelling, drinking and eating durations are unchanged.
export function provisionTrip(
  w: World,
  a: Animal,
  occupied: Map<number, number>,
) {
  const step = Math.ceil(10 / catalog[a.species].speed);
  const { allowed, food, drink } = accessRules(w, a);
  const hungerRate =
    0.09 * (1 + nursery[a.species].appetite * youth(a, w.time));
  const choices = [];
  for (const [kind, need, due, rate, match] of [
    ["覓食", a.hunger, 45, hungerRate, (p: number) => food(p) !== undefined],
    ["找水", a.thirst, 40, 0.12, drink],
  ] as const) {
    const direct = route(w, a.p, true, match, allowed);
    if (!direct?.length) continue;
    const clear = route(
      w,
      a.p,
      true,
      match,
      (t, p) => allowed(t, p) && !occupied.has(p),
    );
    const path = clear && clear.length <= direct.length + 1 ? clear : direct;
    const travel = step * path.length;
    if (need + travel * rate < due) continue;
    const slack = (90 - need) / rate - travel;
    choices.push({ kind, path, slack });
  }
  return choices.sort((a, b) => a.slack - b.slack)[0];
}
