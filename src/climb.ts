import { z as gridZ, shiftTile as gridMove } from "./board.ts";
import {
  canClimb,
  wearCanopy,
  platformHeight,
  postOffset,
} from "./climbingFrame.ts";
import { bridgesFrom, wearBridge, bridgeY } from "./treetop.ts";
import { isPrimate } from "./primates.ts";
import { route, type World, type Tile } from "./world.ts";
import { logEvent } from "./journal.ts";
import { extreme } from "./hazards.ts";

type Animal = World["animals"][number];
// down stores the turn-around tick. The descent retraces only the distance
// actually covered, even when interrupted before reaching the platform.
export type Climb = {
  site: number;
  cross?: { to: number; ticks: number };
  elapsed: number;
  down?: number;
  recall?: true;
};
const approach = 8,
  crest = 78,
  deck = 92,
  leave = deck + 36;
const actions = ["攀上樹架", "高臺觀望", "攀下樹架", "穿越樹冠"];
// Start from the settled platform, pause the vertical clock and reserve the
// far landing. One crossing per climb. Direction changes only on a platform.
const launch = deck + 16,
  pivot = 9;
function travel(c: Climb, to: number) {
  return Math.abs(gridZ(to)-gridZ(c.site)) * 24;
}
export function bridgeProgress(c: Climb, dt = 0) {
  if (!c.cross) return 0;
  return clamp((c.cross.ticks + dt - pivot) / travel(c, c.cross.to));
}
export function canopyCell(a: Animal) {
  const c = a.climb;
  return c?.cross
    ? gridMove(c.site,0,Math.round((gridZ(c.cross.to)-gridZ(c.site))*bridgeProgress(c)))
    : a.p;
}
export function crossingTurn(c: Climb, dt = 0) {
  if (!c.cross) return 0;
  const t = c.cross.ticks + dt;
  return (
    ((Math.sign(c.site - c.cross.to) * Math.PI) / 2) *
    ease(Math.min(t, 2 * pivot + travel(c, c.cross.to) - t) / pivot)
  );
}
function label(c: Climb) {
  if (c.cross) return actions[3];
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
export function advanceClimb(
  w: World,
  a: Animal,
  occupied: Map<number, number>,
) {
  const c = a.climb!;
  if (c.cross) {
    const { to } = c.cross;
    if (unsafe(w, a) || a.hunger >= 64 || a.thirst >= 60) c.recall = true;
    a.energy = Math.max(0, a.energy - 0.045);
    if (++c.cross.ticks < 2 * pivot + travel(c, to)) return;
    wearBridge(w, c.site, to);
    wearCanopy(w, c.site);
    c.site = a.p = to;
    delete a.arrivalFrom;
    delete c.cross;
    logEvent(a, w.time, "跨架抵達", to);
    a.action = label(c);
    return;
  }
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
  if (
    c.elapsed === launch &&
    c.down === undefined &&
    a.energy >= 26 &&
    a.hunger < 50 &&
    a.thirst < 46
  ) {
    const options = bridgesFrom(w, c.site).filter(
      (p) =>
        canClimb(w, p) &&
        !occupied.has(p) &&
        !w.animals.some(
          (b) =>
            b !== a &&
            (b.p === p || b.path[0] === p || b.climb?.cross?.to === p),
        ),
    );
    if (options.length) {
      const to = options[(a.id + Math.floor(w.time / 600)) % options.length];
      c.cross = { to, ticks: 0 };
      occupied.set(to, a.id);
      a.action = label(c);
      return;
    }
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
    if (c.cross !== undefined) {
      if (!c.cross || c.down !== undefined || c.elapsed !== launch)
        return false;
      const { to, ticks } = c.cross;
      if (
        !Number.isSafeInteger(to) ||
        typeof to !== "number" ||
        to === a.p ||
        !bridgesFrom(w, a.p).includes(to) ||
        !canClimb(w, to) ||
        claimed.has(to) ||
        !Number.isSafeInteger(ticks) ||
        ticks < 0 ||
        ticks >= 2 * pivot + travel(c, to) ||
        c.elapsed + ticks >= w.time - (a.landed ?? 0)
      )
        return false;
      claimed.add(to);
    }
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
  if (c.cross) {
    const u = bridgeProgress(c, dt);
    return {
      x: -0.83,
      y: bridgeY(c.site, c.cross.to, u),
      z: (gridZ(c.cross.to)-gridZ(c.site)) * 3 * u,
      climbing: false,
      frame: 0,
      walking: u > 0 && u < 1,
    };
  }
  const t = c.elapsed + dt;
  const forward =
    c.down === undefined ? t : Math.min(deck, c.down) - (t - c.down);
  const grip = ease(clamp(forward / approach));
  const h = platformHeight * clamp((forward - approach) / (crest - approach));
  const step = ease(clamp((forward - crest) / (deck - crest)));
  // The trunk faces +X. Transfer weight across the rim before resting.
  return {
    walking: false,
    z: 0,
    x: grip * (postOffset - 0.14 - 0.32 * size) * (1 - step) - step * 0.83,
    y: h + Math.sin(step * Math.PI) * 0.14 * size,
    frame: 250 + 48 * ((h / (0.51 * size)) % 1),
    climbing: forward >= approach && forward < crest + 5,
  };
}
