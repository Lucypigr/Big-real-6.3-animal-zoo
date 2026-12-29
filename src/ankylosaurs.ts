import data from "./ankylosaurs.json" with { type: "json" };
import type { Life } from "./ceratopsians.ts";
export const ankylosaurModels = data.species;
export type Ankylosaur = keyof typeof ankylosaurModels;
export const ankylosaurs = Object.keys(ankylosaurModels) as Ankylosaur[];
export const isAnkylosaur = (s: unknown): s is Ankylosaur =>
  typeof s === "string" && Object.hasOwn(ankylosaurModels, s);
export const lowBrowse: Record<Ankylosaur, Life> = {
  甲龍: {
    grass: [129, 149, 90, 0.21, 0.3],
    bank: ["#678749", "#906d49", 0.72, 0.6],
    soil: ["169,149,101", "137,149,86"],
    coats: ["鐵褐金甲", "赤土紋背", "煙灰紋背"],
    care: [
      "草食 · 史前低位啃食推定",
      "寬軀需要平整通路，分散供應低矮枝葉，留出尾槌迴轉空間。",
    ],
    space: { area: 8, line: 0, pool: 0, social: false },
    incubation: 62,
    nursery: {
      minutes: 22,
      size: 0.43,
      head: 0.132,
      tail: -0.215,
      appetite: 0.127,
    },
  },
  包頭龍: {
    grass: [140, 149, 90, 0.21, 0.31],
    bank: ["#678749", "#906d49", 0.72, 0.61],
    soil: ["169,149,101", "137,149,86"],
    coats: ["橄欖淡甲", "赤土紋背", "煙灰紋背"],
    care: [
      "草食 · 史前低位啃食推定",
      "身體低矮，靠近平坦岸邊分設低食臺，避免與同伴爭用。",
    ],
    space: { area: 8, line: 0, pool: 0, social: false },
    incubation: 60,
    nursery: {
      minutes: 21,
      size: 0.44,
      head: 0.132,
      tail: -0.215,
      appetite: 0.1271,
    },
  },
  祖魯龍: {
    grass: [151, 149, 90, 0.21, 0.32],
    bank: ["#678749", "#906d49", 0.72, 0.62],
    soil: ["169,149,101", "137,149,86"],
    coats: ["栗紅黃棘", "赤土紋背", "煙灰紋背"],
    care: [
      "草食 · 史前低位啃食推定",
      "兩側外伸的骨甲需要寬路，避開狹窄死角，維持飲水岸平緩。",
    ],
    space: { area: 8, line: 0, pool: 0, social: false },
    incubation: 58,
    nursery: {
      minutes: 20,
      size: 0.45,
      head: 0.132,
      tail: -0.215,
      appetite: 0.1272,
    },
  },
};
