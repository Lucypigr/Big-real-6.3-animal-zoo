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
};
export function cliffMap<T>(f: (p: Life, s: Pterosaur) => T) {
  return Object.fromEntries(
    pterosaurs.map((n) => [n, f(cliff[n], n)]),
  ) as Record<Pterosaur, T>;
}
