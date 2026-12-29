import data from "./skates.json" with { type: "json" };
import type { Life } from "./catsharks.ts";
export const skateModels = data.species;
export type Skate = keyof typeof skateModels;
export const skates = Object.keys(skateModels) as Skate[];
export const isSkate = (name: string): name is Skate =>
  Object.hasOwn(skateModels, name);
export const sandflats: Record<Skate, Life> = {
  棘背鰩: {
    body: [0.1, 0.06, 0.087],
    nursery: {
      minutes: 16,
      size: 0.33,
      head: 0.12,
      tail: -0.09,
      appetite: 0.144,
      fin: 0.068,
    },
    care: [
      "底棲肉食 · 甲殼類和底層魚類",
      "卵生，鰭盤沿沙底波動。預留連續水道與兩側轉彎空間，沿直岸分散投餌。",
    ],
    bank: ["#5a8585", "#97845e", 0.21, 0.7],
    soil: ["129,179,180", "199,179,148"],
    incubation: 39,
    space: { area: 4, line: 3, pool: 0, social: false },
    grass: [118, 157, 106, 0.2, 0.2],
    coats: ["沙褐原色", "古銅背", "霧灰背"],
    depth: 0.68,
    lip: -0.0223,
    forward: 0.345,
  },
  波紋鰩: {
    body: [0.1, 0.07, 0.087],
    nursery: {
      minutes: 17,
      size: 0.34,
      head: 0.121,
      tail: -0.091,
      appetite: 0.144,
      fin: 0.068,
    },
    care: [
      "底棲肉食 · 沙底的蝦蟹和小魚",
      "卵生，鰭盤沿沙底波動。預留連續水道與兩側轉彎空間，沿直岸分散投餌。",
    ],
    bank: ["#5a8585", "#97845e", 0.21, 0.71],
    soil: ["129,179,180", "199,179,148"],
    incubation: 41,
    space: { area: 4, line: 4, pool: 0, social: false },
    grass: [118, 157, 106, 0.2, 0.21],
    coats: ["金褐原色", "古銅背", "霧灰背"],
    depth: 0.67,
    lip: -0.0235,
    forward: 0.324,
  },
  斑點鰩: {
    body: [0.1, 0.08, 0.087],
    nursery: {
      minutes: 18,
      size: 0.35,
      head: 0.122,
      tail: -0.092,
      appetite: 0.144,
      fin: 0.068,
    },
    care: [
      "底棲肉食 · 蝦蟹與小型底棲動物",
      "卵生，鰭盤沿沙底波動。預留連續水道與兩側轉彎空間，沿直岸分散投餌。",
    ],
    bank: ["#5a8585", "#97845e", 0.21, 0.72],
    soil: ["129,179,180", "199,179,148"],
    incubation: 43,
    space: { area: 4, line: 3, pool: 0, social: false },
    grass: [118, 157, 106, 0.2, 0.22],
    coats: ["米黃原色", "古銅背", "霧灰背"],
    depth: 0.66,
    lip: -0.0187,
    forward: 0.336,
  },
};
