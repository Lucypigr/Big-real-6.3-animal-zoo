import { skyAt } from "./climate.ts";
import { isElephant, type Elephant } from "./elephants.ts";
import { extreme } from "./hazards.ts";
import type { World } from "./world.ts";
type Animal = World["animals"][number];

// Game balance, not measured physiology. Mammoth soft tissue is speculative.
// Peak fraction of the extra heat load offset and ticks per stroke.
const profile = {
  非洲草原象: [0.33, 15],
  亞洲象: [0.22, 17],
  長毛象: [0.07, 21],
} as const;
export function heatLevel(temperature: number, wave: boolean) {
  return wave
    ? 1
    : temperature < 30
      ? 0
      : Math.min(1, 0.5 + (temperature - 30) * 0.06);
}
export function heatAt(w: World) {
  return heatLevel(
    w.climate ? skyAt(w.climate, w.time).temp : 0,
    extreme(w) === "熱浪",
  );
}
export function fanRate(a: Animal, s: Elephant, level: number, now: number) {
  const identity = a.passport?.number ?? a.id;
  const seed = (Math.imul(identity, 2654435761) >>> 0) / 4294967296;
  const period = profile[s][1] + seed * 2;
  const cycle = now / period + seed * 5;
  // Short recovery after a bout. Keep phase continuous when weather changes.
  const t = cycle % 5;
  const weight = level * Math.min(1, t * 2, Math.max(0, (4.5 - t) * 2));
  return { phase: cycle % 1, weight, relief: weight * profile[s][0] };
}
export function coolingText(w: World, a: Animal) {
  if (!isElephant(a.species)) return "";
  const level = heatAt(w);
  if (!level) return "";
  const { relief } = fanRate(a, a.species, level, w.time);
  return (
    "\n" +
    (relief > 0
      ? "扇耳散熱 · 高溫額外口渴 −" + Math.round(relief * 100) + "%"
      : "扇耳間歇") +
    " · 需持續供水"
  );
}
