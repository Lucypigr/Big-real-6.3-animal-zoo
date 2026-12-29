import source from "./ceratopsians.json" with { type: "json" };
export const ceratopsianModels = source.species;
export type Ceratopsian = keyof typeof ceratopsianModels;
export const ceratopsians = Object.keys(ceratopsianModels) as Ceratopsian[];
export const isCeratopsian = (species: unknown): species is Ceratopsian =>
  typeof species === "string" && Object.hasOwn(ceratopsianModels, species);
export type Life = {
  grass: number[];
  bank: [string, string, number, number];
  soil: [string, string];
  coats: string[];
  care: [string, string];
  space: { area: number; line: number; pool: number; social: boolean };
  incubation: number;
  nursery: {
    minutes: number;
    size: number;
    head: number;
    tail: number;
    appetite: number;
  };
};
import {bracken,stegosaurModels,type Stegosaur} from "./stegosaurs.ts";
import {lowBrowse, ankylosaurModels, type Ankylosaur} from "./ankylosaurs.ts";
import {sedge, hadrosaurModels, type Hadrosaur} from "./hadrosaurs.ts";
type BeakedGrazer=Hadrosaur|Ankylosaur|Stegosaur|Ceratopsian;
export const grazerModels={...ceratopsianModels,...stegosaurModels,...ankylosaurModels,...hadrosaurModels};
export const isBeakedGrazer=(name:unknown):name is BeakedGrazer=>typeof name==="string" && Object.hasOwn(grazerModels,name);
export const scrub: Record<BeakedGrazer, Life> = {
  ...bracken,
  ...lowBrowse,
  ...sedge,
  祖尼角龍: {
    grass: [154, 152, 86, 0.16, 0.38],
    bank: ["#768355", "#a1744b", 0.73, 0.59],
    soil: ["189,161,106", "128,157,74"],
    coats: ["赭棕金緣", "棗紅金緣", "灰褐金緣"],
    care: [
      "草食 · 史前植物食性推定",
      "較長的眉角需要開闊取食面。池岸留同高草地。",
    ],
    space: { area: 8, line: 0, pool: 0, social: true },
    incubation: 55,
    nursery: {
      minutes: 22,
      size: 0.527,
      head: 0.114,
      tail: -0.158,
      appetite: 0.139,
    },
  },
  原角龍: {
    grass: [182, 163, 92, 0.13, 0.35],
    bank: ["#978651", "#ae7849", 0.66, 0.51],
    soil: ["211,174,112", "151,142,78"],
    coats: ["沙黃赤盾", "赤褐赤盾", "土灰赤盾"],
    care: [
      "草食 · 史前植物食性推定",
      "保留同伴活動的空地，讓牠能轉動寬大的頸盾。",
    ],
    space: { area: 7, line: 0, pool: 0, social: true },
    incubation: 48,
    nursery: {
      minutes: 18,
      size: 0.52,
      head: 0.121,
      tail: -0.18,
      appetite: 0.139,
    },
  },
  纖角龍: {
    grass: [119, 155, 78, 0.27, 0.43],
    bank: ["#52774c", "#886638", 0.96, 0.54],
    soil: ["151,176,98", "108,146,68"],
    coats: ["苔綠黃緣", "暖褐黃緣", "灰綠黃緣"],
    care: ["草食 · 史前植物食性推定", "設置低食臺，食臺與水岸間保留直達路線。"],
    space: { area: 6, line: 0, pool: 0, social: false },
    incubation: 45,
    nursery: {
      minutes: 17,
      size: 0.56,
      head: 0.137,
      tail: -0.15,
      appetite: 0.136,
    },
  },
};
export function scrubMap<T>(f: (p: Life, s: BeakedGrazer) => T) {
  return Object.fromEntries(
    (Object.keys(grazerModels) as BeakedGrazer[]).map((n) => [n, f(scrub[n], n)]),
  ) as Record<BeakedGrazer, T>;
}
