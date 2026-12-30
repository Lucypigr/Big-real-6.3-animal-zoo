import { shiftTile as moveBy } from "./board.ts";
import {underBridge} from "./treetop.ts";
import {x,z,type World} from "./world.ts";
type Animal = World["animals"][number];
export type Passage = { length: number; crossed: number; crest?: number };
export const maxRun = 4;

// Walk the last level approach to a companion. Never switch gait during
// a reserved flight, including its last cell after crossing a ridge.
export function flightSegment(w: World, a: Animal) {
  const from = w.land[a.p], to = w.land[a.path[0]];
  return from.type === "草地" && to?.type === "草地" &&
    !(a.action === "社交" && !a.passage && a.path.length === 1 && from.h === to.h);
}
export function held(a: Animal) {
  return a.passage ? a.passage.length - a.passage.crossed : 1;
}
export function inUse(a: Animal, p: number) {
  return (
    a.p === p ||
    a.climb?.cross?.to === p ||
    (a.passage ? a.path.slice(0, held(a)).includes(p) : a.path[0] === p)
  );
}
// Reserve a clear straight run before leaving the ground. Corners,
// steep terrain, occupied cells and feeding platforms end the run.
export function runway(w: World, a: Animal, occupied: Map<number, number>) {
  if (w.land[a.p].type !== "草地" || w.canopy?.sites[a.p] || (w.treetop&&underBridge(w,a.p))) return 0;
  let length = 0;
  let low = w.land[a.p].h,
    high = low;
  const dx=x(a.path[0])-x(a.p),dz=z(a.path[0])-z(a.p);
  for (const d of a.path) {
    low = Math.min(low, w.land[d].h);
    high = Math.max(high, w.land[d].h);
    if (
      length === maxRun ||
      d !== moveBy(a.p,dx*(length+1),dz*(length+1)) ||
      occupied.has(d) ||
      (w.treetop&&underBridge(w,d)) ||
      w.canopy?.sites[d] ||
      w.land[d].type !== "草地" ||
      high - low > 1
    )
      break;
    length++;
  }
  return length;
}
// Remember only non-level runs. The player can landscape tiles already
// cleared by the bird, so the original crest cannot be inferred on reload.
export function passageFor(w: World, a: Animal, length: number): Passage {
  const heights = [a.p, ...a.path.slice(0, length)].map((p) => w.land[p].h);
  const crest = Math.max(...heights);
  return Math.min(...heights) === crest
    ? { length, crossed: 0 }
    : { length, crossed: 0, crest };
}
export function validCrest(w: World, a: Animal) {
  const f = a.passage!;
  const original = passageFor(w, a, held(a));
  if (f.crest === undefined || !f.crossed) return f.crest === original.crest;
  // A passed summit may now be completely behind the bird.
  return (
    Number.isInteger(f.crest) &&
    Math.abs(f.crest) <= 3 &&
    [a.p, ...a.path.slice(0, held(a))].every(
      (p) => w.land[p].h === f.crest || w.land[p].h === f.crest! - 1,
    )
  );
}
// Return a vertical displacement from the interpolated grid centres.
// At cruising height the shoulders of a ramp never restart the flight.
export function altitude(
  lift: number,
  length: number,
  base: number,
  peak: number,
) {
  return lift * (0.48 + 0.28 * (length - 1) + peak - base);
}
export function flightProgress(a: Animal, t: number) {
  return a.passage ? (a.passage.crossed + t) / a.passage.length : t;
}
// Relative effort for short approaches on the park grid, not wild top speeds.
const rush: Partial<Record<Animal["species"],number>>={虎:1.42,花豹:1.5,美洲獅:1.46,獵豹:1.86,雪豹:1.32};
export function effort(a:Animal){
 return a.action === "追逐" ? (rush[a.species] ?? 1) : 1;
}
export function pace(a: Animal, speed: number) {
  return a.passage ? speed * (1 + 0.55 * (a.passage.length - 1)) : speed * effort(a);
}
// Source animation windows at 24 fps, sampled over a whole flight.
export function flightFrame(t: number) {
  const p = Math.max(0, Math.min(1, t));
  if (p < 0.32) return { label: "起飛", frame: 42 + p * 100 };
  // Include the authored recovery keys 89–91 before the glide.
  if (p < 0.52) return { label: "振翅", frame: 76 + (15 * (p - 0.32)) / 0.2 };
  if (p < 0.68) return { label: "滑翔", frame: 91 + (13 * (p - 0.52)) / 0.16 };
  return { label: "降落", frame: 106 + (40 * (p - 0.68)) / 0.32 };
}

// The shared avian reel braces the feet through takeoff frame 50 and
// plants them again by landing frame 126. Keep that contact on the two
// endpoint cells, even when one flight spans several reserved cells.
export function flightArc(t: number, length = 1, crossed = 0) {
  const p = Math.max(0, Math.min(1, t));
  const scale = 1 + 0.35 * (length - 1);
  const push = 0.08 * scale,
    brake = 0.16 * scale;
  const first = crossed === 0,
    last = crossed === length - 1;
  const start = first ? push : 0,
    end = last ? 1 - brake : 1;
  const k = Math.max(0, Math.min(1, (p - start) / (end - start)));
  // Hermite interpolation. Preserve unit velocity at internal boundaries
  // while the grounded endpoints have zero velocity.
  const travel =
    k * k * (3 - 2 * k) +
    (end - start) * k * (1 - k) * ((first ? 0 : 1 - k) - (last ? 0 : k));
  const u = (crossed + p) / length;
  const depart = push / length,
    arrive = 1 - brake / length;
  // Retime only takeoff and touchdown. Leave the flap and glide keys intact.
  const phase =
    u < depart
      ? (0.08 * u) / depart
      : u < 0.32
        ? 0.08 + (0.24 * (u - depart)) / (0.32 - depart)
        : u < 0.68
          ? u
          : u < arrive
            ? 0.68 + (0.16 * (u - 0.68)) / (arrive - 0.68)
            : 0.84 + (0.16 * (u - arrive)) / (1 - arrive);
  const ramp = (x: number) => {
    const v = Math.max(0, Math.min(1, x));
    return v * v * (3 - 2 * v);
  };
  const lift = ramp((phase - 0.08) / 0.24) * ramp((0.84 - phase) / 0.16);
  return { travel, phase, lift };
}

// A partial recovery stroke within a long glide. Flight reservations, lift
// and the planted frames at both ends remain owned by flightArc.
export function practiceStroke(phase: number, length: number, young: number) {
  if (young <= 0 || length < 2 || phase <= .52 || phase >= .68) return;
  const t = (phase - .52) / .16;
  const edge = Math.min(1, t * 4, (1 - t) * 4);
  return {
    frame: 76 + 13 * t,
    strength: Math.min(1, young) * (length === 2 ? .46 : .68) * edge * edge * (3 - 2 * edge),
  };
}
