import crocodiles from "./crocodilians.json" with { type: "json" };
import { terrapinModels, isTerrapin } from "./terrapins.ts";

// In-game age identifiers, using the existing carapace and dorsal relief.
export const scuteModels = {
  ...terrapinModels,
  ...crocodiles,
  灣鱷: { asset: "river" },
};
type Species = keyof typeof scuteModels;
const profiles: Record<Species, [number, number, string]> = {
  巴西龜: [0.65, 0.43, "背甲盾片出現淺褐環紋"],
  錦龜: [0.52, 0.34, "背甲中央的環帶泛金"],
  鑽紋龜: [0.74, 0.47, "背甲盾片外圈轉為淺灰"],
  北美地圖龜: [0.48, 0.39, "盾片中段泛出淡金環線"],
  佛羅里達紅腹龜: [0.68, 0.41, "背部盾片外圈泛琥珀色"],
  灣鱷: [0.18, 0.38, "肩背隆起的甲片泛灰"],
  密西西比短吻鱷: [-0.27, 0.35, "背部骨板出現灰色斑列"],
  澳洲淡水鱷: [0.06, 0.46, "脊背出現淡褐短斑"],
  古巴鱷: [-0.12, 0.43, "背甲脊線出現淺金斑"],
  馬來長吻鱷: [-0.37, 0.39, "腰背骨板上緣泛灰"],
};
export function hasScutes(s: string): s is Species {
  return Object.hasOwn(profiles, s);
}
export function scuteCue(s: Species) {
  return profiles[s][2];
}
export function elderScutes(
  name: Species,
  x: number,
  y: number,
  z: number,
  u: number,
  v: number,
  rgb: number[],
) {
  const [center, tone] = profiles[name];
  const gold =
    name === "錦龜" ||
    name === "古巴鱷" ||
    name === "佛羅里達紅腹龜" ||
    name === "北美地圖龜";
  let light: number;
  if (isTerrapin(name)) {
    // Each plate owns a full patch. Leave the sutures, bare skin and underside untouched.
    if (u < 0.02 || u > 0.486 || v < 0.007 || v > 0.948) return;
    const a = (u - 0.253) / 0.233,
      b = (v - 0.4775) / 0.4705;
    const ring = Math.hypot(a, b);
    light =
      0.49 *
      Math.max(0, 1 - ((ring - center) / 0.245) ** 2) *
      (0.78 + 0.22 * Math.sin(15 * a + 4 * b));
  } else {
    // The five rigs share the four-metre reference frame before runtime scaling.
    if (x < -0.92 || x > 0.68 || y < 0.43 || Math.abs(z) > 0.25) return;
    const crest =
      Math.min(1, (y - 0.43) * 9) * Math.max(0, 1 - ((x - center) / 0.79) ** 2);
    light =
      crest *
      (0.2 +
        0.32 * Math.max(0, Math.sin(33 * x + 13 * Math.abs(z) + center * 8)));
  }
  rgb[0] += light * (tone - rgb[0]);
  rgb[1] += light * (tone * (gold ? 0.79 : 0.97) - rgb[1]);
  rgb[2] += light * (tone * (gold ? 0.39 : 0.82) - rgb[2]);
}
