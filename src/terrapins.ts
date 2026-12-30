import source from "./terrapins.json" with { type: "json" };
export const terrapinModels = source.species;
export type Terrapin = keyof typeof terrapinModels;
export const terrapins = Object.keys(terrapinModels) as Terrapin[];
export const isTerrapin = (species: unknown): species is Terrapin =>
  typeof species === "string" && Object.hasOwn(terrapinModels, species);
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
export const shoals: Record<Terrapin, Life> = {
  巴西龜: {
    grass: [125, 156, 72, 0.24, 0.12],
    bank: ["#438245", "#785537", 0.85, 0.52],
    soil: ["141,178,97", "108,144,88"],
    coats: ["橄欖環紋", "黃綠環紋", "深綠環紋"],
    care: ["雜食 · 水草、小魚和無脊椎動物", "池邊保留乾地，讓牠上岸曬背。"],
    space: { area: 5, line: 0, pool: 3, social: false },
    incubation: 35,
    nursery: {
      minutes: 16,
      size: 0.52,
      head: 0.15,
      tail: -0.12,
      appetite: 0.14,
    },
  },
  錦龜: {
    grass: [145, 158, 91, 0.22, 0.1],
    bank: ["#527c47", "#755246", 0.79, 0.55],
    soil: ["147,177,96", "122,141,81"],
    coats: ["墨綠紅緣", "苔綠紅緣", "黑褐紅緣"],
    care: [
      "雜食 · 水草與水生小動物",
      "食臺和池岸間要留出通路，讓牠能上岸休息。",
    ],
    space: { area: 4, line: 0, pool: 2, social: false },
    incubation: 31,
    nursery: {
      minutes: 14,
      size: 0.55,
      head: 0.135,
      tail: -0.17,
      appetite: 0.15,
    },
  },
  北美地圖龜: {
    grass: [137, 163, 82, 0.26, 0.15],
    bank: ["#585d36", "#948452", 0.77, 0.49],
    soil: ["158,169,101", "169,146,111"],
    coats: ["橄欖等高線", "青褐等高線", "墨綠等高線"],
    care: ["雜食 · 螺貝、水生昆蟲和水草", "較大的雌龜有強健的顎。池邊留斜坡供曬背。"],
    space: { area: 5, line: 0, pool: 4, social: false },
    incubation: 39,
    nursery: { minutes: 15, size: 0.53, head: 0.143, tail: -0.14, appetite: 0.134 },
  },
  佛羅里達紅腹龜: {
    grass: [160, 168, 87, 0.21, 0.11],
    bank: ["#43583e", "#996342", 0.68, 0.51],
    soil: ["146,152,84", "180,155,105"],
    coats: ["褐甲朱紋", "烏甲橙紋", "深棕緋紋"],
    care: ["以植物為主 · 水草與嫩葉", "保留連通池面與日照岸地，方便大型成龜轉身。"],
    space: { area: 6, line: 0, pool: 3, social: false },
    incubation: 43,
    nursery: { minutes: 19, size: 0.49, head: 0.125, tail: -0.155, appetite: 0.148 },
  },
  鑽紋龜: {
    grass: [171, 153, 94, 0.18, 0.12],
    bank: ["#88834a", "#b58b62", 0.64, 0.57],
    soil: ["174,183,134", "157,154,92"],
    coats: ["胡桃同心紋", "沙褐同心紋", "灰褐同心紋"],
    care: [
      "肉食 · 螺貝與甲殼類",
      "原棲地為半鹹水潮沼。園內以池塘模擬水域，另留乾地產卵。",
    ],
    space: { area: 5, line: 0, pool: 4, social: false },
    incubation: 42,
    nursery: {
      minutes: 18,
      size: 0.54,
      head: 0.12,
      tail: -0.13,
      appetite: 0.142,
    },
  },
};
export function shoalsMap<T>(f: (p: Life, s: Terrapin) => T) {
  return Object.fromEntries(
    terrapins.map((n) => [n, f(shoals[n], n)]),
  ) as Record<Terrapin, T>;
}
