import { talonMap, isDromaeosaur } from "./dromaeosaurs.ts";
import { scrubMap, isBeakedGrazer } from "./ceratopsians.ts";
import { shoalsMap, isTerrapin } from "./terrapins.ts";
import { cliffMap, isPterosaur } from "./pterosaurs.ts";
import { pelagicMap, isAirBreather } from "./ichthyosaurs.ts";
import { reefMap, isBenthos } from "./catsharks.ts";
import { den, burrows, isDenMammal } from "./foxes.ts";
import { fossils, fern, isPermian } from "./permian.ts";
import { isPercid, percidMap } from "./school.ts";
import { isGrazer, grazers, pasture } from "./equids.ts";
import { stock, isSalmonid } from "./school.ts";
import type { World, Species } from "./world.ts";
type Animal = World["animals"][number];
export type Pattern = 0 | 1 | 2;
// A two-allele game trait, independent of simulation RNG. Parents always
// precede offspring by ID, including in saves from before coat inheritance.
export function pattern(w: World, a: Animal): Pattern {
  const alleles = new Map<number, number>();
  function pair(b: Animal): number {
    if (!b.parents) return [0, 1, 3][(b.passport?.number ?? b.id) % 3];
    const known = alleles.get(b.id);
    if (known !== undefined) return known;
    const { dam, sire } = b.parents;
    const bits =
      Math.imul(b.passport?.number ?? b.id, 0x9e3779b1) ^ Math.imul(b.passport?.born ?? b.rearedSince!, 0x85ebca6b);
    const from = (id: number, shift: number) =>
      (pair((w.animals.find((x) => x.id === id) ?? w.life?.records.find(r=>r.animal.id===id)?.animal)!) >>> ((bits >>> shift) & 1)) &
      1;
    const genes = from(dam, 16) * 2 + from(sire, 24);
    alleles.set(b.id, genes);
    return genes;
  }
  const value = pair(a);
  return value === 3 ? 1 : value === 0 ? 2 : 0;
}
const palettes: Record<Species, string[]> = {
  歐鯽: ["古銅","琥珀","灰金"],
  草魚: ["橄欖銀","青銅","青灰"],
  錦鯉: ["紅白", "墨斑紅白", "烏鞍紅白"],
  ...fossils((n) => fern[n].coats),
  ...stock("coats"),
  ...percidMap((p) => p.coats),
  ...reefMap((p) => p.coats),
  ...cliffMap((p) => p.coats),
  ...shoalsMap((p) => p.coats),
  ...scrubMap((p) => p.coats),
  ...talonMap((p) => p.coats),
  ...pelagicMap((p) => p.coats),
  密西西比短吻鱷: ["炭灰", "暖灰橫斑", "深青橫斑"],
  古巴鱷: ["黃橄欖", "金棕碎斑", "墨綠碎斑"],
  馬來長吻鱷: ["赤褐", "暖棕寬帶", "深褐寬帶"],
  澳洲淡水鱷: ["沙褐", "赭黃橫斑", "褐黑橫斑"],
  灣鱷: ["橄欖", "黃褐橫斑", "墨綠橫斑"],
  ...grazers((n) => pasture[n].coats),
  ...den((n) => burrows[n].coats),
  異齒龍: ["棕褐", "赭紅帆", "灰褐帆"],
  黑鳶: ["褐羽", "栗羽", "暗褐羽"],
  白腹海鵰: ["灰翼", "淺灰翼", "深灰翼"],
  哈斯特鷹: ["褐羽", "赤褐羽", "煙褐羽"],
};
export function pigmentLabel(w: World, a: Animal) {
  return palettes[a.species][pattern(w, a)];
}
const clamp = (x: number) => Math.min(1, Math.max(0, x));
// Coordinates in the GLB rest pose. Fade the masks at anatomical boundaries
// so adjoining feather rows, scutes and scales follow the same markings.
export function tint(
  species: Species,
  variant: Pattern,
  x: number,
  y: number,
  z: number,
  r: number,
  g: number,
  b: number,
) {
  const warm = variant === 1;
  const scale = (k: number, red: number, green: number, blue: number) => [
    r * (1 + k * (red - 1)),
    g * (1 + k * (green - 1)),
    b * (1 + k * (blue - 1)),
  ];
  if (!variant) return [r, g, b];
  if (isDromaeosaur(species)) return warm ? scale(.81,1.19,.82,.68) : scale(.87,.81,.97,1.36);
  if (isBeakedGrazer(species)) return warm ? scale(.78,1.31,.85,.8) : scale(.71,.73,.96,1.23);
  if (isTerrapin(species)) return warm ? scale(.67,1.28,1.16,.77) : scale(.79,.79,.93,1.07);
  if (isPterosaur(species))
    return warm ? scale(.75,1.23,.894,.773) : scale(.78,.79,.93,1.28);
  if (species === "歐鯽" || species === "草魚" || isPercid(species) || isBenthos(species) || isAirBreather(species))
    return warm ? scale(0.8, 1.09, 0.91, 0.73) : scale(0.8, 0.86, 1.01, 1.16);
  if (isSalmonid(species)) {
    const body = clamp((0.235 - x) * 24) * clamp((x + 0.3) * 29);
    const belly = clamp((0.03 - y) * 18);
    if (warm)
      return species === "北極紅點鮭"
        ? scale(body * belly, 1.58, 0.51, 0.23)
        : scale(body, 1.42, 0.82, 0.56);
    return scale(body * (1 - 0.76 * belly), 0.45, 0.84, 1.22);
  }
  if (isGrazer(species) && species !== "普氏野馬")
    return scale(
      clamp((y - 0.32) * 3),
      warm ? 1.03 : 0.93,
      warm ? 0.94 : 0.98,
      warm ? 0.83 : 1.04,
    );
  if (isDenMammal(species))
    return warm ? scale(0.76, 1, 0.86, 0.77) : scale(0.76, 0.59, 0.72, 0.87);
  if (isPermian(species))
    return warm
      ? scale(clamp((y - 0.1) * 3), 1.34, 0.85, 0.75)
      : scale(clamp((y - 0.1) * 3), 0.66, 0.95, 1.29);
  switch (species) {
    case "普氏野馬":
      return scale(
        clamp((y - 0.49) * 3) * clamp((1.23 - x) * 6),
        warm ? 0.79 : 1.1,
        warm ? 0.68 : 1.18,
        warm ? 0.57 : 1.31,
      );
    case "錦鯉": {
      const flank = clamp((0.236 - x) * 32) * clamp((x + 0.3) * 35);
      const wave =
        Math.sin(x * 48 + z * 18 + Math.sin(y * 40 + x * 22) + (warm ? 1 : 4)) +
        0.24 * Math.sin(93 * x + 62 * z - 58 * y);
      const mask =
        flank *
        clamp((wave - (warm ? 0.59 : 0.28)) * 5) *
        clamp((y + 0.027 + 0.013 * Math.cos(x * 64 + z * 45)) * 46);
      return scale(mask, 0.021, 0.027, 0.046);
    }

    case "密西西比短吻鱷":
    case "古巴鱷":
    case "馬來長吻鱷":
    case "澳洲淡水鱷":
    case "灣鱷":
    case "異齒龍": {
      const body = clamp((0.98 - x) * 5) * clamp((y - 0.086) * 9);
      const stripe = clamp(
        0.46 +
          0.64 *
            Math.sin(16 * x + 1.6 * Math.sin(11 * y) + 4 * z + (warm ? 1 : 3)),
      );
      if (species === "異齒龍") {
        const sail = clamp((y - 0.58) * 5);
        return warm
          ? scale(
              body,
              1.24 + 0.61 * sail,
              0.85 - 0.47 * sail,
              0.65 - 0.39 * sail,
            )
          : scale(body, 0.66 - 0.28 * stripe, 0.86 - 0.17 * stripe, 1.12);
      }
      const k = 1 - 0.61 * stripe;
      return warm
        ? scale(body, 1.94 * k, 1.44 * k, 0.78 * k)
        : scale(body, 0.58 * k, 0.87 * k, 0.85 * k);
    }
    default: {
      const light = (r + g + b) / 3;
      if (light < 0.014 || y < 0.18 || z < -0.59 || (r > g * 1.9 && g > b * 3))
        return [r, g, b];
      const feathers = clamp((z + 0.59) * 5) * clamp((y - 0.18) * 10);
      const bars = 0.83 + 0.17 * Math.sin(32 * z + 7 * Math.abs(x) + 3 * y);
      if (species === "白腹海鵰") {
        const wing = feathers * clamp((0.44 - light) * 5);
        return warm
          ? scale(wing, 1.78 * bars, 1.89 * bars, 2.04 * bars)
          : scale(wing, 0.36, 0.49, 0.69);
      }
      return warm
        ? scale(feathers, 1.82 * bars, 1.09 * bars, 0.67 * bars)
        : scale(feathers, 0.48 * bars, 0.64 * bars, 0.83 * bars);
    }
  }
}
