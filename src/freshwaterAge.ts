import salmonids from "./salmonids.json" with { type: "json" };
import cyprinids from "./cyprinids.json" with { type: "json" };
import { percidModels } from "./school.ts";

// Art direction for age recognition, not a diagnostic or biological claim.
// koi.py wraps from one flank over the back to the other, then the belly.
// In the exported GLB, V = .75 lies on the back and .25 on the belly.
export const freshwaterModels = {
  ...salmonids,
  ...cyprinids,
  ...percidModels,
  錦鯉: { asset: "koi" },
};
type Name = keyof typeof freshwaterModels;
export function pondFish(name: string): name is Name {
  return Object.hasOwn(freshwaterModels, name);
}
const profiles: Record<Name, [number, number, number, string]> = {
  虹鱒: [0.47, 9, 0.64, "背側浮現銀灰碎斑"],
  北極紅點鮭: [0.52, 12, 0.56, "背側細斑轉銀"],
  北極茴魚: [0.38, 8, 0.69, "背鰭下方出現灰白鱗片"],
  歐鯽: [0.48, 7, 0.73, "肩背鱗緣泛淡金"],
  草魚: [0.39, 11, 0.62, "背鱗浮現淡金短紋"],
  錦鯉: [0.56, 6, 0.52, "肩背紅斑間浮現淺金鱗"],
  河鱸: [0.43, 7, 0.63, "背側橫帶間浮現灰斑"],
  黃鱸: [0.52, 10, 0.56, "上側斑帶邊緣泛銀"],
  玻璃梭鱸: [0.4, 12, 0.55, "背側浮現霧銀細斑"],
};
export function freshwaterAge(name: Name) {
  const [center, count, tone, cue] = profiles[name];
  const warm = name === "錦鯉" || name === "草魚" || name === "歐鯽";
  return {
    cue,
    apply(u: number, v: number, rgb: number[]) {
      if (u < 0.16 || u > 0.7 || v < 0.515 || v > 0.985) return;
      const side = Math.abs(v - 0.75) * 4;
      const envelope =
        Math.max(0, 1 - ((u - center) / 0.32) ** 2) *
        Math.min(1, (0.94 - side) * 5);
      const row = side * 6;
      const fleck = Math.cos(
        2 * Math.PI * (u * count + 0.21 * Math.sin(row * 3.1) + center),
      );
      const light =
        envelope *
        (0.105 +
          0.29 * Math.max(0, fleck) * (0.65 + 0.35 * Math.cos(row * 6.28)));
      rgb[0] += light * (tone - rgb[0]);
      rgb[1] += light * (tone * (warm ? 0.83 : 1.04) - rgb[1]);
      rgb[2] += light * (tone * (warm ? 0.51 : 1.12) - rgb[2]);
    },
  };
}
