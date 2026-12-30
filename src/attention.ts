import { x as col, z as row } from "./board.ts";
import { isSauropod, sauropodModels } from "./sauropods.ts";
import { isGrazer } from "./equids.ts";
import { subject } from "./observation.ts";
import { catalog, serviceRules, visibleAnimals, type World } from "./world.ts";
import { angleDelta, ease } from "./motion.ts";
import { initialWalk, teaSide } from "./crowd.ts";
import { step } from "./terrain.ts";

type Guest = World["guests"][number];
type Animal = World["animals"][number];

// Animal and visitor use the same subject. Query each occupied deck once,
// even when all six places are filled.
export function audience(w: World) {
  const decks = new Map<number, Animal[]>();
  const subjects = new Map<number, Animal>();
  const watchers = new Map<number, Guest>();
  for (const g of w.guests) {
    const c = w.land[g.p];
    if (c.type !== "觀景臺" || !c.queue.includes(g.id)) continue;
    let options = decks.get(g.p);
    if (!options) {
      options = visibleAnimals(w, g.p);
      decks.set(g.p, options);
    }
    const a = subject(options, g);
    if (!a) continue;
    subjects.set(g.id, a);
    if (c.queue[0] !== g.id || !c.service) continue;
    const other = watchers.get(a.id);
    // Finish the earlier visit before acknowledging a second platform.
    if (!other || c.service > w.land[other.p].service) watchers.set(a.id, g);
  }
  return { subjects, watchers };
}

// Presentation only. The service clock survives pause, reload and LOD changes.
export function notice(
  w: World,
  a: Animal,
  g: Guest,
  pos: { x: number; y: number; z: number },
  yaw: number,
  fraction: number,
  growthScale = 1,
) {
  if (a.contact || (a.action !== "巡遊" && a.action !== "適應")) return;
  const c = w.land[g.p];
  const t = c.service + fraction;
  const walk = g.walk ?? initialWalk(w, g);
  const dx = walk.px + (walk.x - walk.px) * fraction - pos.x;
  const dz = walk.pz + (walk.z - walk.pz) * fraction - pos.z;
  const angle = angleDelta(yaw, Math.atan2(-dz, dx) + Math.PI);
  const domain = catalog[a.species].domain;
  const bird = domain === "飛行",
    fish = domain === "水生";
  const delay = 3 + ((g.id + a.id) % 6);
  const envelope =
    ease((t - delay) / (bird ? 3 : 6)) *
    ease((serviceRules.觀景臺.ticks - 4 - t) / 8);
  // Fade behind the shoulder instead of snapping at the +/- pi seam.
  const weight =
    envelope * ease(((bird ? 2.68 : 2.08) - Math.abs(angle)) / 0.7);
  if (!weight) return;
  const cap = bird ? (a.path.length ? 0.36 : 0.88) : fish ? 0.115 : 0.32;
  // Eye landmark in the authored 11-unit bind frame, scaled like the actor.
  const eye = isSauropod(a.species)
    ? (2.404 + sauropodModels[a.species].neck) * catalog[a.species].length * growthScale / 11
    : bird ? 0.54 : fish ? 0 : 0.39;
  const height = c.h * step + 1.8 - pos.y - eye;
  const pitch = Math.atan2(height, Math.hypot(dx, dz));
  const limit = fish ? 0.068 : bird ? 0.22 : 0.128;
  return {
    turn: cap * Math.tanh(angle / cap) * weight,
    pitch: limit * Math.tanh(pitch / limit) * weight,
  };
}

// Base the exchange on the saved encounter clock, not on the frame at
// which a mesh loaded. A joining animal on patrol answers the social one.
// For two social animals the IDs break ties consistently in both views.
export function peerGaze(a: Animal, peer: Animal, delta: number, age: number) {
  const domain = catalog[a.species].domain;
  const bird = domain === "飛行",
    fish = domain === "水生";
  const first = a.action === peer.action ? a.id < peer.id : a.action === "社交";
  const time = age - (first ? 0 : fish ? 1.5 : 2.5);
  const settled = bird && !a.t && !a.path.length;
  const cap = settled
    ? 1.06
    : bird
      ? 0.36
      : fish
        ? 0.15
        : isGrazer(a.species)
          ? 0.58
          : 0.41;
  const rise = settled ? 0.21 : fish ? 0.054 : bird ? 0.083 : 0.132;
  const visible = ease((Math.PI - Math.abs(delta)) / (settled ? 0.56 : 0.94));
  const weight = ease(time / (fish ? 3 : 4.5)) * visible;
  // Look up once, then relax into a quieter sustained gaze.
  const lift = 1 - ease((time - 5) / 5);
  const settle = 0.7 + 0.3 * lift;
  return {
    turn: weight * settle * Math.max(-cap, Math.min(cap, delta)),
    pitch: weight * rise * (0.24 + 0.76 * lift),
  };
}

// Perched raptors can look sideways without pivoting their talons.
// The adult initiates the dip and the fledgling looks up a little later.
export function familyGaze(
  delta: number,
  age: number,
  guarding: boolean,
  young: number,
) {
  const t = age - (guarding ? 0 : 1.6);
  const weight = ease(t / 5) * ease((Math.PI - Math.abs(delta)) / 0.46);
  return {
    turn: weight * Math.max(-1.34, Math.min(1.34, delta)),
    pitch:
      weight *
      young *
      (guarding ? -0.28 : 0.21) *
      (0.76 + 0.24 * Math.sin(t * 0.62)),
  };
}

// A moving subject can leave the line of sight mid-visit. Limit that
// transition in simulation time, including jumps between adjacent decks.
export function followGaze() {
  let last = -Infinity,
    turn = 0,
    pitch = 0;
  return (now: number, desired: ReturnType<typeof notice>, free: boolean) => {
    const dt = now < last ? Infinity : now - last;
    last = now;
    if (!free) {
      turn = pitch = 0;
      return;
    }
    const approach = (v: number, goal: number, rate: number) =>
      v + Math.max(-dt * rate, Math.min(dt * rate, goal - v));
    turn = approach(turn, desired?.turn ?? 0, 0.24);
    pitch = approach(pitch, desired?.pitch ?? 0, 0.075);
    if (turn || pitch) return { turn, pitch };
  };
}

// The tea counter faces -Z. The cashier serves the outermost cup on
// the side of the queue head. Service, stock and payment stay in tick().
export function counterPose(
  w: World,
  g: Guest,
  index: number,
  fraction: number,
) {
  const c = w.land[g.p];
  if ((c.type !== "茶屋" && c.type !== "禮品店") || index < 0) return { yaw: 0, reach: 0 };
  const side = teaSide(w, g.p);
  const turn = c.front===undefined?(c.house?.turn ?? 0) * Math.PI / 2:Math.atan2(col(g.p)-col(c.front),row(g.p)-row(c.front));
  if (index > 0) {
    const heading = (index < 3 ? 1 : index === 3 ? 0 : -1) * side;
    return { yaw: turn + heading * 1.15, reach: 0 };
  }
  const t = (c.service + fraction) / serviceRules[c.type].ticks;
  return {
    yaw: turn,
    reach:
      c.stock && c.service
        ? side * ease((t - 0.4) / 0.28) * ease((1 - t) / 0.21)
        : 0,
  };
}
