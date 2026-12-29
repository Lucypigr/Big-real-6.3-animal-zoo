import { gate, guestSpeed, links, route, type World } from "./world.ts";
import { travelTicks, trackCost, type RideLine } from "./transport.ts";
import { travelTime } from "./drive.ts";

type Guest = World["guests"][number];
export const stopFee = 42,
  maxStops = 6,
  maxCells = 36;
export const stopName = (i: number, n: number) =>
  i === 0 ? "A" : i === n - 1 ? "B" : String(i);
export const stopsOf = (l: RideLine) =>
  l.stops ?? [l.track[0], l.track.at(-1)!];
export const onPlatform = (l: RideLine) =>
  stopsOf(l).indexOf(l.track[l.at / travelTicks]);
export function stationAt(l: RideLine) {
  const list = stopsOf(l);
  const i = onPlatform(l);
  if (l.mode !== "行駛") return i < 0 ? "" : stopName(i, list.length);
  const next = list.map((p) => l.track.indexOf(p) * travelTicks);
  const target =
    l.direction === 1
      ? next.findIndex((n) => n > l.at)
      : next.map((n) => n < l.at).lastIndexOf(true);
  return target < 0 ? "" : "→" + stopName(target, list.length);
}
export function planLine(w: World, stops: number[]) {
  if (stops.length > maxStops) return { error: "最多六站" } as const;
  if (
    !stops.length ||
    stops.some((p) => !Number.isInteger(p) || w.land[p]?.type !== "步道")
  )
    return { error: "請點選步道" } as const;
  if(stops.some(p=>w.shelters?.sites[p]))return {error:"站位須避開避難處"} as const;
  if (new Set(stops).size !== stops.length)
    return { error: "站位不可重複" } as const;
  const start = stops[0];
  if (!route(w, gate, false, (p) => p === start))
    return { error: "起站須連回入口" } as const;
  const track = [start];
  for (const [i, stop] of stops.entries()) {
    if (!i) continue;
    const segment = route(
      w,
      stops[i - 1],
      true,
      (p) => p === stop,
      (t, p) =>
        t === "步道" && !w.shelters?.sites[p] && w.land[p].h === w.land[start].h && !track.includes(p),
    );
    if (!segment)
      return { error: "請以同高步道連接，避免重走既有路段" } as const;
    if (segment.length < 2) return { error: "兩站間至少留一格步道" } as const;
    track.push(...segment);
    if (track.length > maxCells) return { error: "路線至多 36 格" } as const;
  }
  return {
    track,
    cost: trackCost(track.length) + Math.max(0, stops.length - 2) * stopFee,
  } as const;
}
export function validRoute(w: World, l: RideLine) {
  const s = l.stops!;
  if (
    !Array.isArray(s) ||
    s.length < 3 ||
    s.length > maxStops ||
    s[0] !== l.track[0] ||
    s.at(-1) !== l.track.at(-1)
  )
    return false;
  if (s.some((p, i) => i && l.track.indexOf(p) - l.track.indexOf(s[i - 1]) < 2))
    return false;
  return (
    new Set(l.track).size === l.track.length &&
    !!route(w, gate, false, (p) => p === s[0]) &&
    l.track.every(
      (p, i) =>
        w.land[p].type === "步道" &&
        w.land[p].h === w.land[s[0]].h &&
        (!i || links(w, l.track[i - 1]).includes(p)),
    )
  );
}
// The rider's existing walking itinerary is authoritative even after a save.
// The last station on its continuous shared prefix is the fare destination.
export function journey(l: RideLine, g: Guest) {
  const start = l.track.indexOf(g.p);
  if (start < 0 || !g.path.length) return;
  const d =
    l.track[start + 1] === g.path[0]
      ? 1
      : l.track[start - 1] === g.path[0]
        ? -1
        : 0;
  if (!d) return;
  let cells = 0,
    count = 0;
  for (let k = 1; k <= g.path.length; k++) {
    if (g.path[k - 1] !== l.track[start + k * d]) break;
    if (l.stops!.includes(g.path[k - 1])) {
      cells = k;
      count++;
    }
  }
  if (cells) return { d, cells, count };
}
export function beatsWalk(l: RideLine, g: Guest) {
  const j = journey(l, g);
  if (!j) return false;
  const start = l.track.indexOf(g.p) * travelTicks;
  const pickup = Math.abs(start - l.at);
  if (l.mode === "行駛" || l.onboard.length) {
    if ((start - l.at) * l.direction < 0 || j.d !== l.direction) return false;
  }
  const between = l.stops!.filter(
    (p) =>
      (l.track.indexOf(p) * travelTicks - l.at) *
        (l.track.indexOf(p) * travelTicks - start) <
      0,
  ).length;
  const eta =
    travelTime(l, pickup) +
    (pickup ? l.wait + l.dwell * (1 + between) : l.wait || l.dwell);
  return (
    eta < 90 &&
    eta +
      travelTime(l, j.cells * travelTicks) +
      (j.count - 1) * l.dwell +
      l.fare * (1.5 + (g.id % 4)) <
      j.cells / guestSpeed
  );
}
export function boardingDirection(
  l: RideLine,
  guests: Map<number, Guest>,
): 1 | -1 {
  if (l.onboard.length) return l.direction;
  const first = l.queue[onPlatform(l)][0];
  if (first) return journey(l, guests.get(first.id)!)!.d === 1 ? 1 : -1;
  let oldest = Infinity,
    d = l.direction;
  for (const [i, q] of l.queue.entries())
    if (q.length && q[0].since < oldest) {
      oldest = q[0].since;
      d = l.track.indexOf(l.stops![i]) * travelTicks > l.at ? 1 : -1;
    }
  return d;
}
