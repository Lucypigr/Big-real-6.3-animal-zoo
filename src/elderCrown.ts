import { isCeratopsian, type Ceratopsian } from "./ceratopsians.ts";
import {
  isDromaeosaur,
  dromaeosaurModels,
  type Dromaeosaur,
} from "./dromaeosaurs.ts";

type Crown = Ceratopsian | Dromaeosaur;
// Speculative art direction. These markings are not paleontological claims.
const colours: Record<Crown, [number, number, number]> = {
  祖尼角龍: [0.8, 0.57, 0.29],
  原角龍: [0.72, 0.58, 0.42],
  纖角龍: [0.55, 0.56, 0.44],
  迅猛龍: [0.59, 0.55, 0.49],
  恐爪龍: [0.68, 0.5, 0.32],
  振元龍: [0.52, 0.57, 0.63],
};
export const hasCrown = (name: string): name is Crown =>
  isCeratopsian(name) || isDromaeosaur(name);
function ramp(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function elderCrown(
  name: Crown,
  x: number,
  y: number,
  z: number,
  u: number,
  v: number,
  rgb: number[],
) {
  let amount: number;
  if (isCeratopsian(name)) {
    // Only the isolated frill island. GLB V is flipped relative to Blender.
    if (u < 0.805) return;
    const arc = (u - 0.807) / 0.186,
      edge = (0.953 - v) / 0.943;
    const wave = Math.cos(32 * arc + Math.sin(13 * arc) + 3 * edge);
    const wear = ramp(0.54 + 0.13 * wave, 0.98, edge);
    amount = wear * (0.48 + 0.26 * wave * wave) * ramp(1, 0.78, arc);
  } else {
    const length = dromaeosaurModels[name].length;
    const front = x / length,
      side = Math.abs(z) / length,
      h = y / length;
    if (front < 0.1 || front > 0.355 || h < 0.3 || side > 0.05) return;
    const crest =
      ramp(0.1, 0.24, front) *
      ramp(0.355, 0.3, front) *
      ramp(0.3, 0.38, h) *
      ramp(0.05, 0.028, side);
    // Feather UV runs from root to tip. Keep the darker roots and eye mask.
    const tip = u > 0.5 ? ramp(0.24, 0.92, 1 - v) : 0.58 * ramp(0.344, 0.38, h);
    amount =
      crest * tip * (0.69 + 0.21 * Math.sin(164 * front + 93 * side - 41 * h));
  }
  const tone = colours[name];
  for (let i = 0; i < 3; i++) rgb[i] += Math.max(0, tone[i] - rgb[i]) * amount;
}
