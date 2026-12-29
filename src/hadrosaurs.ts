import data from "./hadrosaurs.json" with { type: "json" };
import type { Life } from "./ceratopsians.ts";
export const hadrosaurModels = data.species;
export type Hadrosaur = keyof typeof hadrosaurModels;
export const hadrosaurs = Object.keys(hadrosaurModels) as Hadrosaur[];
export const isHadrosaur = (s: unknown): s is Hadrosaur =>
  typeof s === "string" && Object.hasOwn(hadrosaurModels, s);
export const sedge: Record<Hadrosaur, Life> = {
  副櫛龍: {
    grass: [129, 149, 90, 0.21, 0.3],
    bank: ["#678749", "#906d49", 0.72, 0.6],
    soil: ["169,149,101", "137,149,86"],
    coats: ["銅綠朱冠", "赤土紋背", "煙灰紋背"],
    care: [
      "草食 · 史前低位啃食推定",
      "向後延伸的長管狀頭冠需要淨空，分散食臺讓同伴一起覓食。",
    ],
    space: { area: 8, line: 0, pool: 0, social: true },
    incubation: 62,
    nursery: {
      minutes: 22,
      size: 0.43,
      head: 0.175,
      tail: -0.128,
      appetite: 0.127,
    },
  },
  冠龍: {
    grass: [140, 149, 90, 0.21, 0.31],
    bank: ["#678749", "#906d49", 0.72, 0.61],
    soil: ["169,149,101", "137,149,86"],
    coats: ["橘褐金冠", "赤土紋背", "煙灰紋背"],
    care: [
      "草食 · 史前低位啃食推定",
      "留寬闊的草地供群體移動。提供同高飲水岸和低食臺。",
    ],
    space: { area: 8, line: 0, pool: 0, social: true },
    incubation: 60,
    nursery: {
      minutes: 21,
      size: 0.44,
      head: 0.175,
      tail: -0.128,
      appetite: 0.13,
    },
  },
  埃德蒙頓龍: {
    grass: [151, 149, 90, 0.21, 0.32],
    bank: ["#678749", "#906d49", 0.72, 0.62],
    soil: ["169,149,101", "137,149,86"],
    coats: ["褐灰赤冠", "赤土紋背", "煙灰紋背"],
    care: [
      "草食 · 史前低位啃食推定",
      "寬喙適合採集低矮植物。分設多個飲水岸，預留長尾迴轉空間。",
    ],
    space: { area: 8, line: 0, pool: 0, social: true },
    incubation: 58,
    nursery: {
      minutes: 20,
      size: 0.45,
      head: 0.175,
      tail: -0.128,
      appetite: 0.135,
    },
  },
};

// Offset the last path endpoint by less than one cell so arrival never
// reverses heading. The full anatomical reach is applied by biteStance.
export function billApproach(reach: number, pitch: number) {
  return Math.min(reach, pitch * .92);
}
