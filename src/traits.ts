import type { World } from "./world.ts";
type Animal = World["animals"][number];
const names = ["mass", "fertility", "resilience", "adaptation"] as const;
export type Traits = Record<(typeof names)[number], number>;

// Independent of the park random stream. Looking at a pedigree must not
// change future visitor decisions or the next birth.
function sample(a: Animal, salt: number, range: number) {
  let n = Math.imul(a.passport?.number ?? a.id, 0x5bd1e995) ^ salt;
  for (const ch of a.species) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) % range;
}
function map(fn: (key: (typeof names)[number], i: number) => number): Traits {
  return Object.fromEntries(
    names.map((key, i) => [key, fn(key, i + 1)]),
  ) as Traits;
}
// Earlier animals supply a stable estimate to offspring, while retaining
// their original needs, health and incubation schedule.
export function profile(a: Animal): Traits {
  return a.parents?.traits ?? map((_, i) => 30 + sample(a, i * 977, 41));
}
export function midpoint(a: Animal, b: Animal) {
  const x = profile(a),
    y = profile(b);
  return map((key) => Math.round((x[key] + y[key]) / 2));
}
const mutation = 6;
export function offspring(dam: Animal, sire: Animal, born: number) {
  const avg = midpoint(dam, sire);
  return map((key, i) =>
    Math.max(
      0,
      Math.min(
        100,
        avg[key] +
          sample(
            dam,
            Math.imul(born, 131) ^ Math.imul(sire.passport?.number ?? sire.id, 73) ^ (i * 977),
            2 * mutation + 1,
          ) -
          mutation,
      ),
    ),
  );
}
export function matches(value: Traits, expected: Traits) {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === names.length &&
    names.every((key) => value[key] === expected[key])
  );
}
export function broodTime(base: number, a: Animal, b: Animal) {
  const score =
    ((a.parents?.traits?.fertility ?? 50) +
      (b.parents?.traits?.fertility ?? 50)) /
    2;
  return Math.round(base * (1 + (50 - score) / 250));
}
export function climateLoad(a: Animal) {
  return 1 + (50 - (a.parents?.traits?.adaptation ?? 50)) / 125;
}
export function illnessCost(a: Animal) {
  return 1 + (50 - (a.parents?.traits?.resilience ?? 50)) / 125;
}
function massRatio(mass: number) {
  return 1 + (mass - 50) / 250;
}
export function appetite(a: Animal) {
  return massRatio(a.parents?.traits?.mass ?? 50);
}
// Game approximation at constant density. The score is not a weight in kg.
export function stature(mass = 50) {
  return Math.cbrt(massRatio(mass));
}
export function statureRange(a: Animal, b: Animal) {
  const mid = midpoint(a,b).mass;
  return [stature(Math.max(0, mid-mutation)), stature(Math.min(100, mid+mutation))];
}
export function describeTraits(t: Traits) {
  return (
    "體重 " +
    t.mass +
    " · 生育 " +
    t.fertility +
    " · 抗病 " +
    t.resilience +
    " · 適應 " +
    t.adaptation
  );
}

// Stable after transfer. Evaluating a profile never advances the simulation RNG.
export function disposition(a: Animal) {
  return [
    {name:"慢熟",chance:0.18},
    {name:"隨和",chance:0.3},
    {name:"親群",chance:0.46},
  ][sample(a, 7103, 3)];
}
