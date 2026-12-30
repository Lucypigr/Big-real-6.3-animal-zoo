import { width as sideOf, tileAt } from "./board.ts";
import { progress } from "./boat.ts";
import { travelTicks } from "./transport.ts";
import {near, N, x, z, publicWay, type World } from "./world.ts";
import { allocate, openLedger } from "./finance.ts";
export type QuietPlan = {
  version: 1;
  zones: number[];
  traffic?: boolean;
  recent?: [number, number[]][];
};
export const signPrice = 45;
const distance = (a: number, b: number) =>
  Math.abs(x(a) - x(b)) + Math.abs(z(a) - z(b));
export function switchStudy(w: World) {
  if (w.quiet) {
    if (w.quiet.zones.length) return "請先撤下安靜區告示";
    delete w.quiet;
    for (const a of w.animals) delete a.tension;
  } else w.quiet = { version: 1, zones: [] };
  return "";
}
export function sign(w: World, p: number, install: boolean) {
  const plan = w.quiet;
  if (!plan) return "請先啟用噪音模擬";
  if (!Number.isInteger(p) || !w.land[p] || !publicWay(w.land[p].type))
    return "請選公共動線";
  if (plan.zones.includes(p) === install) return "告示狀態已變動";
  if (!install) {
    plan.zones = plan.zones.filter((q) => q !== p);
    return "";
  }
  if (w.cash < signPrice) return "告示需要 $" + signPrice;
  openLedger(w);
  w.cash -= signPrice;
  w.spent += signPrice;
  allocate(w, "construction", signPrice);
  plan.zones.push(p);
  return "";
}
// Dimensionless game index. Aggregate walkers once per tile and spread each
// occupied source within four tiles. Exclude passengers whose p is a station.
export function walkers(w: World) {
  const aboard = new Set([
    ...(w.transport?.line?.onboard ?? []),
    ...(w.cable?.line?.riders.flat() ?? []),
    ...(w.boat?.line?.riders ?? []),
    ...(w.balloon?.line?.riders ?? []),
  ]);
  const count = new Map<number, number>();
  for (const g of w.guests)
    if (!aboard.has(g.id)) {
      const p = g.t >= 0.5 ? (g.path[0] ?? g.p) : g.p;
      count.set(p, (count.get(p) ?? 0) + 1);
    }
  return count;
}
// Relative game volumes per source, not measured decibels. Cable drives
// are stationary. Road and river motors move with the actual vehicles.
export function motors(w: World) {
  const active = new Map<number, { name: string; volume: number }>();
  if (!w.quiet?.traffic) return active;
  const car = w.transport?.line,
    boat = w.boat?.line,
    rope = w.cable?.line;
  if (car?.mode === "行駛")
    active.set(car.track[Math.round(car.at / travelTicks)], {
      name: "接駁車",
      volume: 1.9,
    });
  if (boat?.elapsed) {
    const at = progress(boat, boat.elapsed);
    if (at > 0 && at < boat.path.length - 1)
      active.set(boat.path[Math.round(at)], { name: "觀光船", volume: 2.2 });
  }
  if (rope?.mode === "運行" || rope?.mode === "折返")
    for (const p of rope.stops) {
      const other = active.get(p);
      active.set(p, {
        name: other ? other.name + "、纜車" : "纜車",
        volume: (other?.volume ?? 0) + 1.3,
      });
    }
  return active;
}
export function sound(w: World) {
  const people = walkers(w);
  const N=sideOf(w);const power = new Float64Array(N * N),
    peak = new Float64Array(N * N),
    source = new Int16Array(N * N).fill(-1);
  const hushed = new Set<number>();
  for (const q of w.quiet?.zones ?? [])
    for (const d of [q,...near(q,w)])
      if (w.land[d] && distance(d, q) <= 1) hushed.add(d);
  const traffic = motors(w);
  const dominant = new Uint8Array(N * N);
  function spread(p: number, volume: number, motor: boolean) {
    for (let j = Math.max(0, z(p) - 4); j <= Math.min(N - 1, z(p) + 4); j++)
      for (let i = Math.max(0, x(p) - 4); i <= Math.min(N - 1, x(p) + 4); i++) {
        const d = tileAt(i,j),
          span = distance(p, d);
        if (span > 4) continue;
        let n = volume * [26, 18, 11, 6, 2][span];
        // Intervening trees and high terrain screen sound, not animals at the endpoint.
        const steps = Math.max(Math.abs(i - x(p)), Math.abs(j - z(p)));
        for (let k = 1; k < steps; k++) {
          const t =
            w.land[
              tileAt(Math.round(x(p)+((i-x(p))*k)/steps),Math.round(z(p)+((j-z(p))*k)/steps))
            ];
          if (t.type === "林木" || t.h > Math.max(w.land[p].h, w.land[d].h))
            n *= 0.45;
          // Low cover is weaker than trees. Do not double-count a wooded tile.
          else if (t.bush) n *= t.bush === "山蕨" ? .88 : .72;
        }
        power[d] += n;
        if (n > peak[d]) {
          peak[d] = n;
          source[d] = p;
          dominant[d] = Number(motor);
        }
      }
  }
  for (const [p, count] of people)
    spread(p, count * (hushed.has(p) ? 0.25 : 1), false);
  for (const [p, m] of traffic) spread(p, m.volume, true);
  const index = power.map((v) => Math.min(100, Math.round(v)));
  return { people, index, source, hushed, traffic, dominant };
}
export function hear(w: World) {
  if (!w.quiet) return;
  const { index, source, dominant } = sound(w);
  const loud = new Set<number>();
  for (const a of w.animals) {
    const pressure = index[a.p];
    if (pressure >= 22 && !dominant[a.p]) loud.add(source[a.p]);
    const next = Math.min(
      100,
      (a.tension ?? 0) +
        (pressure >= 22
          ? Math.min(12, Math.floor(pressure / 5))
          : pressure >= 14
            ? -1
            : -6),
    );
    if (next > 0) a.tension = next;
    else delete a.tension;
  }
  const recent = (w.quiet.recent ??= []);
  while (recent.length && recent[0][0] <= w.time - 600) recent.shift();
  if (loud.size) recent.push([w.time, [...loud]]);
}
export function hotspots(w: World) {
  const tally = new Map<number, number>();
  for (const [, sites] of w.quiet?.recent ?? [])
    for (const p of sites)
      if (publicWay(w.land[p].type)) tally.set(p, (tally.get(p) ?? 0) + 1);
  return [...tally].sort(([a, n], [b, m]) => m - n || a - b);
}
export function suggestion(w: World) {
  return hotspots(w).find(
    ([p]) => !w.quiet!.zones.some((q) => distance(p, q) <= 1),
  );
}
function validRecent(w: World, entries: QuietPlan["recent"]) {
  if (entries === undefined) return true;
  if (!Array.isArray(entries) || entries.length > 60) return false;
  let previous = Math.max(w.time - 600, 0);
  for (const row of entries) {
    if (!Array.isArray(row) || row.length !== 2) return false;
    const [at, sites] = row;
    if (
      !Number.isInteger(at) ||
      at % 10 ||
      at <= previous ||
      at > w.time ||
      !Array.isArray(sites) ||
      !sites.length ||
      sites.length > w.land.length ||
      new Set(sites).size !== sites.length ||
      !sites.every((p) => Number.isInteger(p) && !!w.land[p])
    )
      return false;
    previous = at;
  }
  return true;
}
export function retreat(index: Float64Array, p: number, options: number[]) {
  const best = Math.min(...options.map((q) => index[q]));
  return best + 3 <= index[p]
    ? options.filter((q) => index[q] === best)
    : options;
}
export function validSound(w: World) {
  const q = w.quiet;
  return (
    (q === undefined ||
      (!!q &&
        q.version === 1 &&
        (q.traffic === undefined || typeof q.traffic === "boolean") &&
        validRecent(w, q.recent) &&
        Array.isArray(q.zones) &&
        q.zones.length <= w.land.length &&
        new Set(q.zones).size === q.zones.length &&
        q.zones.every(
          (p) =>
            Number.isInteger(p) && !!w.land[p] && publicWay(w.land[p].type),
        ))) &&
    w.animals.every(
      (a) =>
        a.tension === undefined ||
        (!!q &&
          Number.isInteger(a.tension) &&
          a.tension > 0 &&
          a.tension <= 100),
    )
  );
}
