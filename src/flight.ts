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
