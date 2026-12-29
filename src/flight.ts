import type { World } from "./world.ts";
type Animal = World["animals"][number];
export type Passage = { length: number; crossed: number };
export const maxRun = 4;
export function held(a: Animal) {
  return a.passage ? a.passage.length - a.passage.crossed : 1;
}
export function inUse(a: Animal, p: number) {
  return (
    a.p === p ||
    (a.passage ? a.path.slice(0, held(a)).includes(p) : a.path[0] === p)
  );
}
// Reserve a clear straight run before leaving the ground. Corners,
// height changes, occupied cells and feeding platforms end the run.
export function runway(w: World, a: Animal, occupied: Map<number, number>) {
  if (w.land[a.p].type !== "草地") return 0;
  let length = 0;
  const step = a.path[0] - a.p;
  for (const d of a.path) {
    if (
      length === maxRun ||
      d !== a.p + step * (length + 1) ||
      occupied.has(d) ||
      w.land[d].type !== "草地" ||
      w.land[d].h !== w.land[a.p].h
    )
      break;
    length++;
  }
  return length;
}
export function flightProgress(a: Animal, t: number) {
  return a.passage ? (a.passage.crossed + t) / a.passage.length : t;
}
export function pace(a: Animal, speed: number) {
  return a.passage ? speed * (1 + 0.55 * (a.passage.length - 1)) : speed;
}
// Source animation windows at 24 fps, sampled over a whole flight.
export function flightFrame(t: number) {
  const p = Math.max(0, Math.min(1, t));
  if (p < 0.32) return { label: "起飛", frame: 42 + p * 100 };
  if (p < 0.52) return { label: "振翅", frame: 76 + (13 * (p - 0.32)) / 0.2 };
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
