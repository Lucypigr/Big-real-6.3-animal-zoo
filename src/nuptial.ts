import salmonids from "./salmonids.json" with { type: "json" };
import { isSalmonid } from "./school.ts";
import type { World } from "./world.ts";

type Fish = keyof typeof salmonids;
export type Display = 0 | 1 | 2;
export const signals: Record<Fish, string> = {
  虹鱒: "體側紅帶加深",
  北極紅點鮭: "腹部和下鰭轉橙紅",
  北極茴魚: "背鰭顯色，雄魚展鰭",
};
// A visual cue for the breeding plan, including incubation. No extra save state.
export function displays(w: World) {
  const pairs = new Map<number, Display>();
  for (const a of w.animals)
    if (a.brood && isSalmonid(a.species)) {
      pairs.set(a.id, 1);
      pairs.set(a.brood.sire, 2);
    }
  return pairs;
}
const clamp = (n: number) => Math.min(1, Math.max(0, n));
// Apply on top of inherited colour in the original koi.py station coordinates.
export function spawning(
  species: Fish,
  x: number,
  y: number,
  rgb: number[],
  role: Display,
) {
  const scale = salmonids[species].length / 0.789;
  x /= scale;
  y /= scale;
  const strength =
    clamp((0.22 - x) * 28) * clamp((x + 0.27) * 22) * (role === 2 ? 1 : 0.4);
  if (!strength) return;
  if (species === "北極茴魚") {
    const fin = strength * clamp((y - 0.063) * 25);
    rgb[0] *= 1 - 0.34 * fin;
    rgb[1] *= 1 - 0.18 * fin;
    rgb[2] *= 1 + 1.12 * fin;
  } else if (species === "虹鱒") {
    const stripe = strength * Math.exp(-((y / 0.022) ** 2));
    rgb[1] *= 1 - 0.68 * stripe;
    rgb[2] *= 1 - 0.5 * stripe;
  } else if (species === "北極紅點鮭") {
    // Preserve the cream leading edges. Body uses white vertex colour over scales.
    if (rgb[0] > rgb[2] * 1.15 && rgb[2] > 0.39) return;
    const belly = strength * clamp((0.003 - y) * 22);
    rgb[1] *= 1 - 0.77 * belly;
    rgb[2] *= 1 - 0.9 * belly;
  }
}
