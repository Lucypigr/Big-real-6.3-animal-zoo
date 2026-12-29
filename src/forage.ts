import { shelfLife } from "./sharing.ts";
import { links, route, accessRules, catalog, type World } from "./world.ts";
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
  const choices: {
    kind: string;
    path: number[];
    slack: number;
    match: (p: number) => boolean;
    travel: number;
  }[] = [];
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
    let path = clear && clear.length <= direct.length + 1 ? clear : direct;
    // A fledgling prefers the family tray only when equally close, free,
    // and still stocked on arrival. Never delay a more urgent water stop.
    if (kind === "覓食" && a.parents && catalog[a.species].domain === "飛行") {
      const reserved = w.land.findIndex((c) => c.share?.child === a.id);
      if (reserved >= 0 && path.at(-1) !== reserved) {
        const option = route(
          w,
          a.p,
          true,
          (p) => p === reserved,
          (t, p) => allowed(t, p) && !occupied.has(p),
        );
        if (
          option?.length &&
          option.length === path.length &&
          w.time + step * option.length < w.land[reserved].share!.at + shelfLife
        )
          path = option;
      }
    }
    const travel = step * path.length;
    if (need + travel * rate < due) continue;
    const slack = (90 - need) / rate - travel;
    choices.push({ kind, path, slack, match, travel });
  }
  choices.sort((a, b) => a.slack - b.slack);
  // At simultaneous deadlines compare the full trip, including handling
  // time and the return from the first site to the second one.
  if (choices.length === 2 && a.hunger >= 45 && a.thirst >= 40) {
    const margin = (
      first: (typeof choices)[number],
      second: (typeof choices)[number],
    ) => {
      const end = first.path.at(-1)!;
      const onward =
        route(
          w,
          end,
          true,
          second.match,
          (t, p) => allowed(t, p) && (p === a.p || !occupied.has(p)),
        ) ?? route(w, end, true, second.match, allowed);
      const cost =
        first.travel +
        (first.kind === "覓食" ? 35 : 30) +
        step * (onward?.length ?? Infinity);
      return Math.min(first.slack, second.slack + second.travel - cost);
    };
    const here = margin(choices[0], choices[1]);
    if (here < 2 * step && margin(choices[1], choices[0]) > here)
      return choices[1];
  }
  return choices[0];
}

// Compare the extra walking time against a bounded activity plus the
// step needed to leave. Recheck on every tick without reserving the cell.
export function waitForLane(
  w: World,
  a: Animal,
  blocker: Animal,
  occupied: Map<number, number>,
  alternate: number[] | null,
) {
  const extra = alternate ? alternate.length - a.path.length : Infinity;
  // Chasing the same alternate as a yielding animal causes an
  // endless exchange of neighbouring drinking spots.
  if (
    extra > 0 &&
    blocker.action === "避讓" &&
    blocker.path.length &&
    blocker.path[0] !== a.p &&
    (blocker.t > 0 || !occupied.has(blocker.path[0]))
  )
    return true;
  if (extra <= 1) return false;
  // A short detour is preferable to queuing with no urgent needs.
  if (extra === 2 && a.hunger < 60 && a.thirst < 60 && a.energy >= 20)
    return false;
  const step = Math.ceil(10 / catalog[a.species].speed);
  if (blocker.timer > 0) return blocker.timer + step < extra * step;
  if (blocker.path[0] === a.p) {
    // Let a nonessential trip yield first in a head-on encounter.
    if (blocker.action !== "社交" && blocker.action !== "巡遊") return false;
  } else {
    if (blocker.t > 0) return true;
    if (blocker.path.length) return !occupied.has(blocker.path[0]);
  }
  // The neighbour just landed or finished an activity. Give it a
  // decision tick only when an unoccupied exit actually exists.
  if (blocker.action === "受困") return false;
  const { allowed } = accessRules(w, blocker);
  return links(w, blocker.p).some(
    (q) => !occupied.has(q) && allowed(w.land[q].type, q),
  );
}
