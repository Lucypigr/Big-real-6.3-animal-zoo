import data from "./stegosaurs.json" with { type: "json" };
import type { Life } from "./ceratopsians.ts";
export const stegosaurModels = data.species;
export type Stegosaur = keyof typeof stegosaurModels;
export const stegosaurs = Object.keys(stegosaurModels) as Stegosaur[];
export const isStegosaur = (s: unknown): s is Stegosaur =>
  typeof s === "string" && Object.hasOwn(stegosaurModels, s);
export const bracken: Record<Stegosaur, Life> = {
  釘狀龍: {
    grass: [129, 149, 90, 0.21, 0.3],
    bank: ["#678749", "#906d49", 0.72, 0.6],
    soil: ["169,149,101", "137,149,86"],
    coats: ["赭褐象牙刺", "赤土紋背", "煙灰紋背"],
    care: [
      "草食 · 史前低位啃食推定",
      "前半身背板較短，尾刺長。水源與植物食臺之間預留平整直道。",
    ],
    space: { area: 8, line: 0, pool: 0, social: false },
    incubation: 62,
    nursery: {
      minutes: 22,
      size: 0.43,
      head: 0.17,
      tail: -0.143,
      appetite: 0.13,
    },
  },
  華陽龍: {
    grass: [140, 149, 90, 0.21, 0.31],
    bank: ["#678749", "#906d49", 0.72, 0.61],
    soil: ["169,149,101", "137,149,86"],
    coats: ["青灰紅棘", "赤土紋背", "煙灰紋背"],
    care: [
      "草食 · 史前低位啃食推定",
      "背棘與尾刺需要迴轉空間，建議在兩處池岸附近分設低食臺。",
    ],
    space: { area: 8, line: 0, pool: 0, social: false },
    incubation: 60,
    nursery: {
      minutes: 21,
      size: 0.44,
      head: 0.17,
      tail: -0.143,
      appetite: 0.131,
    },
  },
  重慶龍: {
    grass: [151, 149, 90, 0.21, 0.32],
    bank: ["#678749", "#906d49", 0.72, 0.62],
    soil: ["169,149,101", "137,149,86"],
    coats: ["金赭暗紅板", "赤土紋背", "煙灰紋背"],
    care: [
      "草食 · 史前低位啃食推定",
      "尾端長刺向後伸展，提供開闊活動區並保留同高飲水岸。",
    ],
    space: { area: 8, line: 0, pool: 0, social: false },
    incubation: 58,
    nursery: {
      minutes: 20,
      size: 0.45,
      head: 0.17,
      tail: -0.143,
      appetite: 0.132,
    },
  },
  巨刺龍: {
    grass: [113, 143, 76, 0.24, 0.26],
    bank: ["#5a7345", "#87643e", 0.76, 0.58],
    soil: ["152,137,90", "113,136,74"],
    coats: ["橄欖金肩", "苔褐背紋", "灰綠刺甲"],
    care: [
      "草食 · 史前低位啃食推定",
      "肩刺向外後方伸展。將食臺設在開闊平地，讓個體分散進食。",
    ],
    space: { area: 9, line: 0, pool: 0, social: false },
    incubation: 65,
    nursery: {
      minutes: 24,
      size: 0.41,
      head: 0.18,
      tail: -0.15,
      appetite: 0.138,
    },
  },
  巴山龍: {
    grass: [151, 138, 72, 0.18, 0.36],
    bank: ["#787339", "#986745", 0.69, 0.54],
    soil: ["175,127,92", "143,134,71"],
    coats: ["栗褐厚脊", "赭紅斑背", "淡沙脊紋"],
    care: [
      "草食 · 史前低位啃食推定",
      "小型體態與背板排列屬推測。池岸保留平坦入口，方便幼體飲水。",
    ],
    space: { area: 7, line: 0, pool: 0, social: false },
    incubation: 56,
    nursery: {
      minutes: 19,
      size: 0.46,
      head: 0.16,
      tail: -0.126,
      appetite: 0.119,
    },
  },
};
