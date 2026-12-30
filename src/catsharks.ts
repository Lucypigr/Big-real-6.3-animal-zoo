import data from "./catsharks.json" with { type: "json" };
export const catsharkModels = data.species;
export type Catshark = keyof typeof catsharkModels;
export const catsharks = Object.keys(catsharkModels) as Catshark[];
export function isCatshark(name: string): name is Catshark {
  return Object.hasOwn(catsharkModels, name);
}
// Gameplay rates and space units. They are deliberately separate from the
// zoological descriptions and from production-only anatomy controls.
export type Life = {
  forward?:number;
  body: [number, number, number];
  nursery: {
    minutes: number;
    size: number;
    head: number;
    tail: number;
    appetite: number;
    fin: number;
  };
  care: [string, string];
  bank: [string, string, number, number];
  soil: [string, string];
  incubation: number;
  space: { area: number; line: number; pool: number; social: boolean };
  grass: [number, number, number, number, number];
  coats: [string, string, string];
  depth: number;
  lip: number;
  upperLip?:number;
};
import {skateModels,sandflats,type Skate} from "./skates.ts";
export const reefModels={...catsharkModels,...skateModels};
export type Benthos=Skate|Catshark;
export const isBenthos=(name:string):name is Benthos=>Object.hasOwn(reefModels,name);
export const benthic: Record<Benthos, Life> = {
  ...sandflats,
  大斑貓鯊: {
    body: [0.245, 0.183, 0.109],
    nursery: { minutes: 21, size: 0.29, head: 0.138, tail: -0.08, appetite: 0.169, fin: 0.112 },
    care: [
      "底棲肉食 · 螃蟹、軟體動物與魚類",
      "常在岩礁縫隙休息。保留較長的直線泳道與兩處投餌岸。",
    ],
    bank: ["#756951", "#b7a16a", 0.34, 0.83],
    soil: ["138,165,169", "185,154,112"],
    incubation: 46,
    space: { area: 4, line: 4, pool: 0, social: false },
    grass: [121, 148, 115, 0.23, 0.18],
    coats: ["灰褐大斑", "琥珀大斑", "煙灰大斑"],
    depth: 0.684,
    lip: -0.0324303, upperLip: -0.031477,
  },
  鏈紋貓鯊: {
    body: [0.172, 0.247, 0.077],
    nursery: { minutes: 14, size: 0.372, head: 0.158, tail: -0.094, appetite: 0.133, fin: 0.125 },
    care: [
      "底棲肉食 · 烏賊、小魚與甲殼類",
      "多在碎石海床附近活動。繁育時將三座食臺分散在不同池岸，減少排隊。",
    ],
    bank: ["#537786", "#a88854", 0.26, 0.85],
    soil: ["107,164,182", "197,162,113"],
    incubation: 31,
    space: { area: 4, line: 3, pool: 0, social: false },
    grass: [112, 155, 102, 0.24, 0.2],
    coats: ["黃褐鏈紋", "赤金鏈紋", "銀沙鏈紋"],
    depth: 0.82,
    lip: -0.0236668, upperLip: -0.0231391,
  },
  小斑貓鯊: {
    body: [0.18, 0.22, 0.085],
    nursery: {
      minutes: 15,
      size: 0.35,
      head: 0.129,
      tail: -0.09,
      appetite: 0.14,
      fin: 0.107,
    },
    care: [
      "底棲肉食 · 軟體動物、甲殼類與小魚",
      "夜間覓食，卵鞘以卷鬚附著。預留一段筆直水道，兩岸分開投餌。",
    ],
    bank: ["#5e8888", "#947766", 0.23, 0.74],
    soil: ["125,191,200", "192,172,143"],
    incubation: 33,
    space: { area: 4, line: 3, pool: 0, social: false },
    grass: [123, 154, 115, 0.2, 0.19],
    coats: ["沙褐細斑", "赭黃細斑", "冷灰細斑"],
    depth: 0.703,
    lip: -0.024718, upperLip:-.024140,
  },
  條紋貓鯊: {
    body: [0.22, 0.18, 0.093],
    nursery: {
      minutes: 18,
      size: 0.32,
      head: 0.117,
      tail: -0.074,
      appetite: 0.155,
      fin: 0.091,
    },
    care: [
      "底棲肉食 · 小魚、螃蟹與魷魚",
      "南非岩礁及海藻林的夜間獵手。留長水道，沿岸分開供餌。",
    ],
    bank: ["#416d60", "#927454", 0.42, 0.72],
    soil: ["121,173,155", "179,147,131"],
    incubation: 42,
    space: { area: 4, line: 4, pool: 0, social: false },
    grass: [106, 152, 101, 0.27, 0.21],
    coats: ["米灰縱紋", "金褐縱紋", "銀灰縱紋"],
    depth: 0.621,
    lip: -0.030327, upperLip:-.029476,
  },
  豹紋貓鯊: {
    body: [0.21, 0.235, 0.097],
    nursery: {
      minutes: 16,
      size: 0.33,
      head: 0.145,
      tail: -0.084,
      appetite: 0.148,
      fin: 0.14,
    },
    care: [
      "底棲肉食 · 底層魚類、甲殼類與魷魚",
      "常在礁旁沙底活動，夜間覓食。繁育前先擴大相連水域。",
    ],
    bank: ["#507376", "#a18760", 0.19, 0.99],
    soil: ["130,174,195", "189,164,127"],
    incubation: 37,
    space: { area: 4, line: 3, pool: 0, social: false },
    grass: [133, 161, 108, 0.26, 0.15],
    coats: ["褐底環斑", "金底環斑", "銀底環斑"],
    depth: 0.793,
    lip: -0.027219, upperLip:-.026519,
  },
};
export function reefMap<T>(fn: (p: Life, n: Benthos) => T) {
  return Object.fromEntries(
    (Object.keys(reefModels) as Benthos[]).map((n) => [n, fn(benthic[n], n)]),
  ) as Record<Benthos, T>;
}
