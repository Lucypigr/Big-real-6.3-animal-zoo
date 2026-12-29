import source from "./dromaeosaurs.json" with { type: "json" };
export const dromaeosaurModels = source.species;
export type Dromaeosaur = keyof typeof dromaeosaurModels;
export const dromaeosaurs = Object.keys(dromaeosaurModels) as Dromaeosaur[];
export const isDromaeosaur = (species: unknown): species is Dromaeosaur =>
  typeof species === "string" && Object.hasOwn(dromaeosaurModels, species);
type Life = {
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
export const talon: Record<Dromaeosaur, Life> = {
  迅猛龍: {
    grass: [167, 152, 78, 0.14, 0.31],
    bank: ["#897345", "#bd844e", 0.76, 0.47],
    soil: ["205,179,113", "150,144,81"],
    coats: ["棕背黑羽", "栗紅黑羽", "砂灰黑羽"],
    care: [
      "肉食 · 史前獵食方式推定",
      "保留食臺和同高岸線，風險管理下飢餓個體可能追逐獵物。",
    ],
    space: { area: 7, line: 0, pool: 0, social: false },
    incubation: 42,
    nursery: {
      minutes: 18,
      size: 0.546,
      head: 0.127,
      tail: -0.184,
      appetite: 0.151,
    },
  },
  恐爪龍: {
    grass: [123, 158, 78, 0.25, 0.47],
    bank: ["#60814f", "#8a7052", 0.85, 0.55],
    soil: ["134,153,97", "112,138,71"],
    coats: ["炭灰褐頰", "赤灰褐頰", "青灰褐頰"],
    care: [
      "肉食 · 史前獵食方式推定",
      "長尾需要寬闊地面，避免讓其他動物阻斷取食路線。",
    ],
    space: { area: 8, line: 0, pool: 0, social: false },
    incubation: 51,
    nursery: {
      minutes: 21,
      size: 0.514,
      head: 0.12,
      tail: -0.158,
      appetite: 0.14,
    },
  },
  振元龍: {
    grass: [126, 166, 93, 0.24, 0.4],
    bank: ["#728947", "#936140", 0.84, 0.53],
    soil: ["157,181,102", "108,147,79"],
    coats: ["褐背赤頰", "茶褐赤頰", "灰背赤頰"],
    care: [
      "肉食 · 史前獵食方式推定",
      "程式採陸行復原。保留能穿過植被抵達水岸的路徑。",
    ],
    space: { area: 6, line: 0, pool: 0, social: false },
    incubation: 40,
    nursery: {
      minutes: 17,
      size: 0.556,
      head: 0.138,
      tail: -0.225,
      appetite: 0.145,
    },
  },
};
export function talonMap<T>(f: (p: Life, s: Dromaeosaur) => T) {
  return Object.fromEntries(
    dromaeosaurs.map((n) => [n, f(talon[n], n)]),
  ) as Record<Dromaeosaur, T>;
}
