import data from "./primates.json" with { type: "json" };
import type { Care } from "./equids.ts";
export const primateModels = data.species;
export type Primate = keyof typeof primateModels;
export const primates = Object.keys(primateModels) as Primate[];
export const isPrimate = (s: unknown): s is Primate =>
  typeof s === "string" && Object.hasOwn(primateModels, s);
export function primateMap<T>(fn: (s: Primate) => T) {
  return Object.fromEntries(primates.map((n) => [n, fn(n)])) as Record<
    Primate,
    T
  >;
}
export const troops: Record<Primate, Care> = {
  臺灣獼猴: {
    grass: [139, 151, 91, 0.235, 0.51],
    bank: ["#918969", "#8a7862", 0.72, 0.8],
    soil: ["183,142,103", "189,153,105"],
    coats: ["橄欖灰", "黃褐", "煙灰"],
    care: [
      "雜食 · 果實、嫩芽與昆蟲",
      "群居的臺灣獼猴會在地面和林冠活動。保留攀架周圍淨空與低平飲水岸。",
    ],
    area: 7,
    extraTray: true,
    gestation: 58,
    minutes: 17,
    size: 0.446,
    head: 0.182,
    tail: -0.27,
  },
  日本獼猴: {
    grass: [153, 143, 73, 0.191, 0.38],
    bank: ["#8c8075", "#8e8975", 0.64, 0.7],
    soil: ["166,153,113", "165,152,105"],
    coats: ["灰棕厚毛", "煙棕厚毛", "赭灰厚毛"],
    care: [
      "雜食 · 堅果、樹皮、昆蟲與果實",
      "讓猴群有多個取食位置，並在水岸旁留出地面活動空間。",
    ],
    area: 6,
    extraTray: true,
    gestation: 61,
    minutes: 18,
    size: 0.462,
    head: 0.184,
    tail: -0.2,
  },
  獅尾獼猴: {
    grass: [102, 143, 91, 0.279, 0.5],
    bank: ["#687c4e", "#7f8251", 0.71, 0.79],
    soil: ["148,116,80", "176,138,111"],
    coats: ["銀鬃黑毛", "灰鬃墨褐", "淺鬃深灰"],
    care: [
      "雜食 · 成熟果實、種子與小型無脊椎動物",
      "在林間設置攀架，降低枝葉層動物長時間停留地面的壓力。",
    ],
    area: 8,
    extraTray: true,
    gestation: 63,
    minutes: 19,
    size: 0.435,
    head: 0.166,
    tail: -0.24,
  },
};
