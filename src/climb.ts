import {
  canClimb,
  wearCanopy,
  platformHeight,
  postOffset,
} from "./climbingFrame.ts";
import { isPrimate } from "./primates.ts";
import { route, type World, type Tile } from "./world.ts";
import { logEvent } from "./journal.ts";
import { extreme } from "./hazards.ts";

type Animal = World["animals"][number];
// down stores the turn-around tick. The descent retraces only the distance
// actually covered, even when interrupted before reaching the platform.
export type Climb = {
  site: number;
  elapsed: number;
  down?: number;
  recall?: true;
};
const approach = 8,
  crest = 78,
  deck = 92,
  leave = deck + 36;
const actions = ["攀上樹架", "高臺觀望", "攀下樹架"];
function label(c: Climb) {
  return actions[c.down !== undefined ? 2 : c.elapsed >= deck ? 1 : 0];
}
function unsafe(w: World, a: Animal) {
  return !!(
    w.rainUntil ||
    extreme(w) ||
    w.watch?.incident ||
    w.vet?.target === a.id ||
    w.vet?.cases[a.id] ||
    w.vet?.ward?.ids.includes(a.id) ||
    a.health < 90
  );
}
export function seekFrame(
  w: World,
  a: Animal,
  occupied: Map<number, number>,
  allowed: (t: Tile, p: number) => boolean,
) {
  if (
    !isPrimate(a.species) ||
    a.hunger >= 38 ||
    a.thirst >= 30 ||
    a.energy < 36 ||
    a.path.length ||
    a.timer ||
    a.t ||
    a.contact ||
    unsafe(w, a)
  )
    return false;
  const interval =
    a.species === "獅尾獼猴" ? 540 : a.species === "日本獼猴" ? 960 : 720;
  if (a.landed !== undefined && w.time - a.landed < interval) return false;
  const path = route(
    w,
    a.p,
    true,
    (p) => canClimb(w, p),
    (t, p) => allowed(t, p) && !occupied.has(p),
  );
  if (!path || path.length > 6) return false;
  if (path.length) {
    a.action = "前往樹架";
    a.path = [path[0]];
  } else {
    a.climb = { site: a.p, elapsed: 0 };
    a.action = actions[0];
  }
  return true;
}
export function recallClimber(a: Animal) {
  if (!a.climb || a.climb.down !== undefined || a.climb.recall) return false;
  a.climb.recall = true;
  return true;
}
export function advanceClimb(w: World, a: Animal) {
  const c = a.climb!;
  c.elapsed++;
  if (
    c.down === undefined &&
    (c.elapsed === leave ||
      c.recall ||
      unsafe(w, a) ||
      a.hunger >= 64 ||
      a.thirst >= 60)
  ) {
    c.down = c.elapsed;
    delete c.recall;
  }
  if (c.down !== undefined && c.elapsed >= c.down + Math.min(c.down, deck)) {
    if (c.down > approach) wearCanopy(w, c.site);
    a.landed = w.time;
    delete a.climb;
    a.action = "巡遊";
    return;
  }
  a.action = label(c);
  if (c.elapsed === deck && c.down === undefined) {
    logEvent(a, w.time, "登上樹架", a.p);
    if ((a.tension ?? 0) > 15) a.tension! -= 15;
    else delete a.tension;
  }
  if (c.elapsed > deck && c.down === undefined)
    a.energy = Math.min(100, a.energy + 0.32);
  else if (c.elapsed > approach) a.energy = Math.max(0, a.energy - 0.04);
}
export function validClimbs(w: World) {
  const claimed = new Set<number>();
  return w.animals.every((a) => {
    const c = a.climb;
    if (
      a.landed !== undefined &&
      (!isPrimate(a.species) ||
        !Number.isSafeInteger(a.landed) ||
        a.landed < 2 ||
        a.landed > w.time)
    )
      return false;
    if (c === undefined) return !actions.includes(a.action);
    if (
      !c ||
      !isPrimate(a.species) ||
      (c.recall !== undefined && (c.recall !== true || c.down !== undefined)) ||
      c.site !== a.p ||
      !canClimb(w, a.p) ||
      claimed.has(a.p) ||
      a.timer ||
      a.contact ||
      a.path.length ||
      a.t ||
      a.passage ||
      a.brood ||
      a.action !== label(c) ||
      !Number.isSafeInteger(c.elapsed) ||
      c.elapsed < 0 ||
      c.elapsed >= w.time - (a.landed ?? 0)
    )
      return false;
    claimed.add(a.p);
    return c.down === undefined
      ? c.elapsed < leave
      : Number.isSafeInteger(c.down) &&
          c.down >= 1 &&
          c.down <= leave &&
          c.elapsed >= c.down &&
          c.elapsed < c.down + Math.min(c.down, deck);
  });
}
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => x * x * (3 - 2 * x);
export function climbPose(c: Climb, dt: number, size: number) {
  const t = c.elapsed + dt;
  const forward =
    c.down === undefined ? t : Math.min(deck, c.down) - (t - c.down);
  const grip = ease(clamp(forward / approach));
  const h = platformHeight * clamp((forward - approach) / (crest - approach));
  const step = ease(clamp((forward - crest) / (deck - crest)));
  // The trunk faces +X. Transfer weight across the rim before resting.
  return {
    x: grip * (postOffset - 0.14 - 0.32 * size) * (1 - step) - step * 0.83,
    y: h + Math.sin(step * Math.PI) * 0.14 * size,
    frame: 250 + 48 * ((h / (0.51 * size)) % 1),
    climbing: forward >= approach && forward < crest + 5,
  };
}
