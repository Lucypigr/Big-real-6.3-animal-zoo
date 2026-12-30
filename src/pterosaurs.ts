import source from "./pterosaurs.json" with { type: "json" };
export const pterosaurModels = source.species;
export type Pterosaur = keyof typeof pterosaurModels;
export const pterosaurs = Object.keys(pterosaurModels) as Pterosaur[];
export const isPterosaur = (species: unknown): species is Pterosaur =>
  typeof species === "string" && Object.hasOwn(pterosaurModels, species);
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
    wing: number;
  };
};
export const cliff: Record<Pterosaur, Life> = {
  喙嘴翼龍: {
    grass: [177, 164, 115, 0.19, 0.36],
    bank: ["#768456", "#bf9c65", 0.56, 0.64],
    soil: ["186,183,124", "207,177,119"],
    coats: ["赭棕翼膜", "焦糖翼膜", "灰栗翼膜"],
    care: [
      "肉食 · 小型魚類，史前食性推定",
      "長尾末端有尾葉。食臺前保留同高草地，讓牠展開翼膜。",
    ],
    space: { area: 5, line: 4, pool: 0, social: false },
    incubation: 36,
    nursery: {
      minutes: 13,
      size: 0.67,
      head: 0.116,
      tail: -0.225,
      appetite: 0.155,
      wing: -0.057,
    },
  },
  矛頜翼龍: {
    grass: [137, 163, 117, 0.27, 0.31],
    bank: ["#56817a", "#958061", 0.44, 0.7],
    soil: ["143,179,158", "199,167,120"],
    coats: ["石青翼膜", "青褐翼膜", "海藍翼膜"],
    care: [
      "肉食 · 魚類，史前食性推定",
      "前端長齒交錯。食臺和飲水處間需留平坦的起降帶。",
    ],
    space: { area: 5, line: 4, pool: 0, social: false },
    incubation: 34,
    nursery: {
      minutes: 12,
      size: 0.674,
      head: 0.129,
      tail: -0.182,
      appetite: 0.162,
      wing: -0.066,
    },
  },
  真雙型齒翼龍: {
    grass: [158, 156, 76, 0.22, 0.43],
    bank: ["#7b8751", "#a58b64", 0.46, 0.66],
    soil: ["164,172,105", "181,167,106"],
    coats: ["赭黃橫帶", "暖褐橫帶", "灰橄欖橫帶"],
    care: [
      "肉食 · 小魚與無脊椎動物，史前食性推定",
      "頜後有多尖齒。保留同高水岸，避免道路切斷取食路線。",
    ],
    space: { area: 4, line: 3, pool: 0, social: false },
    incubation: 28,
    nursery: {
      minutes: 10,
      size: 0.694,
      head: 0.15,
      tail: -0.191,
      appetite: 0.128,
      wing: -0.055,
    },
  },
  掘頜龍: {
    grass: [166, 157, 99, 0.24, 0.38],
    bank: ["#86664d", "#b08b5f", 0.46, 0.65],
    soil: ["176,150,115", "195,172,127"],
    coats: ["琥珀翼膜", "赤陶翼膜", "栗褐翼膜"],
    care: [
      "肉食 · 小型獵物，史前食性推定",
      "短而高的吻部配上粗齒。寬翼起落時，食臺兩側需留展翼空間。",
    ],
    space: { area: 6, line: 4, pool: 0, social: false },
    incubation: 32,
    nursery: { minutes: 11, size: 0.683, head: 0.142, tail: -0.208, appetite: 0.145, wing: -0.062 },
  },
  曲頜形翼龍: {
    grass: [131, 156, 99, 0.23, 0.42],
    bank: ["#637049", "#ae9366", 0.55, 0.74],
    soil: ["149,157,117", "191,164,126"],
    coats: ["橄欖翼膜", "苔綠翼膜", "灰綠翼膜"],
    care: [
      "肉食 · 小型脊椎動物，史前食性推定",
      "狹長的翼指支撐翼膜。在飲水岸與食臺之間保留筆直平坦的飛行通道。",
    ],
    space: { area: 7, line: 4, pool: 0, social: false },
    incubation: 39,
    nursery: { minutes: 14, size: 0.658, head: 0.121, tail: -0.211, appetite: 0.169, wing: -0.072 },
  },
};
export function cliffMap<T>(f: (p: Life, s: Pterosaur) => T) {
  return Object.fromEntries(
    pterosaurs.map((n) => [n, f(cliff[n], n)]),
  ) as Record<Pterosaur, T>;
}
