import { catalog, near, route, type World } from "./world.ts";
import { logEvent } from "./journal.ts";
type Animal = World["animals"][number];
export const showerTicks = 900;
export function sheltered(w: World, p: number) {
  return near(p, w).some(
    (n) => w.land[n].type === "林木" && w.land[p].h === w.land[n].h,
  );
}
export function rainCost(w: World, path: number[]) {
  if (!w.rainUntil) return 0;
  let exposed = 0;
  for (const p of path)
    if (w.land[p].type !== "茶屋" && w.land[p].type !== "禮品店" && !sheltered(w, p)) exposed++;
  return 10 * exposed;
}
function refuge(w: World, a: Animal, p: number) {
  // Do not camp on the first water cell beside the feeder. A second
  // animal may need this short drinking route as soon as it finishes eating.
  if (
    catalog[a.species].domain === "兩棲" &&
    near(p, w).some((n) => w.land[n].type === "食臺")
  )
    return false;
  return catalog[a.species].domain === "兩棲"
    ? w.land[p].type === "池塘"
    : w.land[p].type === "草地" && sheltered(w, p);
}
const waiting = (a: Animal) =>
  a.action === "林緣避雨" || a.action === "雨中潛伏";
export function stopRain(w: World) {
  delete w.rainUntil;
  for (const a of w.animals)
    if (waiting(a) || a.action === "尋找林蔭" || a.action === "雨中入水") {
      // Finish an occupied crossing before resuming ordinary decisions.
      if (!a.t && !a.passage) a.path = [];
      a.timer = 0;
      a.action = "巡遊";
    }
}
export function rainTick(w: World) {
  if (w.rainUntil === undefined) return;
  if (w.time >= w.rainUntil) return stopRain(w);
  for (const a of w.animals)
    if (waiting(a) && !refuge(w, a, a.p)) {
      a.timer = 0;
      a.action = "巡遊";
    }
}
// Replan at each cell. Food queues, drinking, rest and family trips take priority.
export function seekCover(w: World, a: Animal, occupied: Map<number, number>) {
  const domain = catalog[a.species].domain;
  if (
    !w.rainUntil ||
    domain === "水生" ||
    a.hunger >= 40 ||
    a.thirst >= 35 ||
    a.energy < 24
  )
    return false;
  const wet = domain === "兩棲";
  if (refuge(w, a, a.p)) {
    const kind = wet ? "雨中潛伏" : "林緣避雨";
    if (a.action !== kind) logEvent(a, w.time, kind, a.p);
    a.action = kind;
    a.timer = Math.min(50, w.rainUntil - w.time);
    return true;
  }
  const path = route(
    w,
    a.p,
    true,
    (p) => refuge(w, a, p),
    (t, p) => !occupied.has(p) && (t === "草地" || (wet && t === "池塘")),
  );
  if (!path?.length || path.length > 5) return false;
  a.path = [path[0]];
  a.action = wet ? "雨中入水" : "尋找林蔭";
  return true;
}
